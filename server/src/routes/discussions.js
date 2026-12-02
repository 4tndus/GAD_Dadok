const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const qs = require('qs');
const db = require('../config/db');
const authenticateToken = require('../middlewares/auth');
const { encrypt, decrypt } = require('../utils/crypto');

// 제미니 AI 서비스 연동 함수 가져오기
const { generateFullReviewReport } = require('../services/geminiService');

const path = require('path');

const processingMeetings = new Set(); // 🚩 중복 회고록 생성 API 요청 차단용 전역 Set 추가

// Multer 설정 및 필터링
const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.webm', '.mp3', '.wav', '.m4a', '.ogg', '.aac', '.flac'];
  const ext = path.extname(file.originalname || '').toLowerCase();
  
  if ((file.originalname && allowedExtensions.includes(ext)) || file.mimetype.startsWith('audio/')) {
    cb(null, true);
  } else {
    cb(new Error('올바른 오디오 파일만 업로드 가능합니다.'), false);
  }
};

const upload = multer({ 
  dest: 'uploads/',
  fileFilter: fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 } // 최대 50MB 제한
});

// VITO API 토큰 가져오기
async function getVitoToken() {
  console.log('Attempting VITO authentication...');
  
  const client_id = process.env.VITO_CLIENT_ID;
  const client_secret = process.env.VITO_CLIENT_SECRET;

  if (!client_id || !client_secret) {
    console.error('VITO Credentials missing in environment variables');
    throw new Error('VITO Credentials missing');
  }
  
  try {
    const response = await axios.post('https://openapi.vito.ai/v1/authenticate', 
      qs.stringify({
        client_id: client_id,
        client_secret: client_secret
      }), 
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );
    console.log('VITO Authentication successful');
    return response.data.access_token;
  } catch (error) {
    console.error('Vito Auth Error Details:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });
    throw new Error('Vito API authentication failed');
  }
}

// GET /api/discussions/:meetingId
// 특정 모임의 회고 내역 조회
router.get('/:meetingId', authenticateToken, async (req, res, next) => {
  try {
    const { meetingId } = req.params;
    const userId = req.user.id;

    // 🚩 권한 검증: 요청자가 모임의 멤버인지 확인
    const [membership] = await db.query(
      'SELECT 1 FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
      [meetingId, userId]
    );

    if (membership.length === 0) {
      return res.status(403).json({ message: '해당 모임의 멤버만 회고 내역을 조회할 수 있어요.' });
    }
    const [rows] = await db.query(
      'SELECT * FROM discussions WHERE meeting_id = ? ORDER BY created_at DESC',
      [meetingId]
    );

    const updatedRows = await Promise.all(rows.map(async (row) => {
      if ((row.status === 'processing' || row.status === 'failed_stt') && row.transcribe_id) {
        console.log(`Polling VITO for transcribe_id: ${row.transcribe_id}`);
        try {
          const token = await getVitoToken();
          const response = await axios.get(`https://openapi.vito.ai/v1/transcribe/${row.transcribe_id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });

          console.log(`VITO Status for ${row.transcribe_id}: ${response.data.status}`);

          if (response.data.status === 'completed') {
            const utterances = response.data.results.utterances;
            const fullContent = utterances.map(u => u.msg).join(' ');
            
            console.log(`Updating DB for id ${row.id} with content length: ${fullContent.length}`);
            
            const encryptedContent = encrypt(fullContent);
            await db.query(
              'UPDATE discussions SET content = ?, status = ? WHERE id = ?',
              [encryptedContent, 'completed', row.id]
            );
            
            const isOwner = row.user_id === userId;
            return { ...row, content: isOwner ? fullContent : null, status: 'completed' };
          }
        } catch (err) {
          console.error(`Error polling VITO for id ${row.transcribe_id}:`, err.response?.data || err.message);
        }
      }

      const decryptedContent = decrypt(row.content);
      const isOwner = row.user_id === userId;
      return { ...row, content: isOwner ? decryptedContent : null };
    }));

    res.json(updatedRows);
  } catch (error) {
    next(error);
  }
});

// POST /api/discussions/record
// 회고 녹음 파일 업로드 및 STT 요청
router.post('/record', authenticateToken, upload.single('audio'), async (req, res, next) => {
  try {
    const { meetingId, userId, questionText } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: '녹음 파일이 없습니다.' });
    }

    if (!meetingId || !userId) {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      return res.status(400).json({ error: 'meetingId 또는 userId가 누락되었습니다.' });
    }

    // 🚩 권한 검증: 본인 계정으로만 녹음 파일을 등록할 수 있게 검증
    if (parseInt(userId) !== req.user.id) {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      return res.status(403).json({ message: '타인의 계정으로 회고를 등록할 수 없어요.' });
    }

    // 🚩 권한 검증: 요청자가 모임의 멤버인지 확인
    const [membership] = await db.query(
      'SELECT 1 FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
      [meetingId, userId]
    );

    if (membership.length === 0) {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      return res.status(403).json({ message: '가입하지 않은 모임에는 회고를 등록할 수 없어요.' });
    }

    let transcribeId = null;
    let status = 'failed_stt';

    try {
      const token = await getVitoToken();
      
      const formData = new FormData();
      formData.append('file', fs.createReadStream(file.path), {
        filename: file.originalname || 'recording.webm',
        contentType: file.mimetype || 'audio/webm'
      });
      formData.append('config', JSON.stringify({
        use_itn: true
      }));

      console.log('Sending request to VITO transcribe API...');
      const vitoResponse = await axios.post('https://openapi.vito.ai/v1/transcribe', formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          ...formData.getHeaders()
        }
      });

      transcribeId = vitoResponse.data.id;
      status = 'processing';
    } catch (vitoError) {
      console.error('Vito API Error:', vitoError.response?.data || vitoError.message);
    }

    // 💡 [사이클 결정 로직 개선] 
    // 1. 현재 리포트가 없는 가장 최신 discussions의 회차를 확인합니다.
    const [latestDiscussion] = await db.query(
      'SELECT MAX(cycle_number) as max_cycle FROM discussions WHERE meeting_id = ?',
      [meetingId]
    );
    
    let currentCycle = latestDiscussion[0].max_cycle || 1;
    
    // 2. 해당 회차에 이미 리포트가 생성되었는지 확인합니다.
    const [existingReport] = await db.query(
      'SELECT id FROM reports WHERE meeting_id = ? AND cycle_number = ?',
      [meetingId, currentCycle]
    );

    // 3. 이미 리포트가 있다면 다음 회차로 넘어가고, 없다면 현재 회차를 유지하여 데이터를 묶습니다.
    if (existingReport.length > 0) {
      currentCycle += 1;
    }

    const [result] = await db.query(
      'INSERT INTO discussions (meeting_id, cycle_number, user_id, question, transcribe_id, status) VALUES (?, ?, ?, ?, ?, ?)',
      [meetingId, currentCycle, userId, questionText || null, transcribeId, status]
    );

    if (fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }

    res.json({ 
      message: status === 'processing' ? '회고 녹음이 성공적으로 제출되었습니다.' : '녹음은 저장되었으나 STT 요청에 실패했습니다.', 
      discussionId: result.insertId,
      transcribeId,
      status
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Record route general error:', error);
    next(error);
  }
});

// 🏆 [수연 완성본 - 사이클 누적형 리포트 저장 및 화면 통합 출력]
// POST /api/discussions/:meetingId/report
router.post('/:meetingId/report', authenticateToken, async (req, res, next) => {
  const { meetingId } = req.params;
  
  // 💡 [중복 요청 난사 차단 가드] 현재 이미 이 모임의 회고록 요약이 돌고 있다면 429 Too Many Requests 반환
  if (processingMeetings.has(meetingId)) {
    return res.status(429).json({ error: '이미 회고록 생성이 진행 중입니다. 잠시만 기다려 주세요.' });
  }

  // 락 획득
  processingMeetings.add(meetingId);

  try {
    const userId = req.user.id;

    // 🚩 권한 검증: 현재 로그인한 유저가 해당 모임의 멤버가 맞는지 확인
    const [memberRows] = await db.query(
      'SELECT id FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
      [meetingId, userId]
    );
    if (memberRows.length === 0) {
      return res.status(403).json({ error: '이 모임의 회고록을 생성할 권한이 없어요.' });
    }

    const [cycleRows] = await db.query(
      'SELECT MAX(cycle_number) as max_cycle FROM discussions WHERE meeting_id = ?',
      [meetingId]
    );
    const currentCycle = cycleRows[0].max_cycle || 1;

    console.log(`[Report] Analyzing meeting: ${meetingId}, detected cycle: ${currentCycle}`);

    // 💡 [추가] 중복 분석 방지: 현재 회차에 이미 생성된 리포트가 있는지 확인
    const [existingReportRows] = await db.query(
      'SELECT id FROM reports WHERE meeting_id = ? AND cycle_number = ?',
      [meetingId, currentCycle]
    );

    if (existingReportRows.length > 0) {
      const existingReportId = existingReportRows[0].id;
      console.log(`[Report] Existing report found (ID: ${existingReportId}). Skipping AI analysis.`);
      
      // 기존 리포트 정보를 조회하여 반환 (상세 조회 로직 재활용)
      const [reportMain] = await db.query(
        'SELECT keywords, created_at FROM reports WHERE id = ?',
        [existingReportId]
      );
      
      const [sectionRows] = await db.query(
        `SELECT b.title as book_title, b.author, rs.question, rs.summary, b.cover_image, rs.book_id
         FROM report_sections rs
         LEFT JOIN books b ON rs.book_id = b.id
         WHERE rs.report_id = ?
         ORDER BY rs.id ASC`,
         [existingReportId]
      );

      const [cycleQuestions] = await db.query(
        `SELECT id, book_id, question as question_text FROM questions  
         WHERE meeting_id = ? AND cycle_number = ?
         ORDER BY id ASC`,
        [meetingId, currentCycle]
      );

      const detailBookCounter = {};
      const sectionData = sectionRows.map((rs) => {
        const finalBookTitle = rs.book_title || "지정 도서";
        if (detailBookCounter[rs.book_id] === undefined) detailBookCounter[rs.book_id] = 0;
        const matchedBookQuestions = cycleQuestions.filter(q => q.book_id === rs.book_id);
        const currentIdx = detailBookCounter[rs.book_id];
        const matchQ = matchedBookQuestions[currentIdx] || matchedBookQuestions[0] || { question_text: '독서 회고 질문' };
        detailBookCounter[rs.book_id]++; 

        return {
          book_title: finalBookTitle,
          book_author: rs.author || "작가 미상",
          author: rs.author || "작가 미상",
          question_id: rs.question,
          question_text: matchQ.question_text, 
          summary: rs.summary,
          cover_image: rs.cover_image || "/uploads/book-default.png"   
        };
      });

      const [meetingMeta] = await db.query('SELECT meeting_name FROM meetings WHERE id = ?', [meetingId]);
      const [membersMeta] = await db.query(
        `SELECT DISTINCT u.name, u.profile_image 
         FROM records r
         JOIN user u ON r.user_id = u.id
         WHERE r.meeting_id = ? AND r.cycle_number = ?`,
        [meetingId, currentCycle]
      );
      const [userRecords] = await db.query(
        `SELECT b.title as book_title, r.passage, r.comment_text, u.name as user_name, u.profile_image
         FROM records r
         JOIN books b ON r.book_id = b.id
         JOIN user u ON r.user_id = u.id
         WHERE r.meeting_id = ? AND r.cycle_number = ?`, [meetingId, currentCycle]
      );

      return res.json({
        reportId: existingReportId, // 프론트엔드 URL 업데이트용
        cycle: currentCycle,
        meta: {
          meeting_name: meetingMeta[0].meeting_name,
          meeting_date: reportMain[0].created_at,
          participants: membersMeta
        },
        report: {
          keywords: reportMain[0].keywords ? reportMain[0].keywords.split(',') : [],
          sections: sectionData
        },
        user_records: userRecords
      });
    }

    // 💡 [대기 로직 적용] VITO STT API가 processing 중인 오디오가 완전히 끝날 때까지 폴링하며 대기합니다 (최대 12초)
    let pollCount = 0;
    const maxPolls = 6;
    const pollInterval = 2000; // 2초 간격

    while (pollCount < maxPolls) {
      // 아직 processing 상태인 회고 내역이 있는지 조회
      const [processingRows] = await db.query(
        'SELECT id, transcribe_id FROM discussions WHERE meeting_id = ? AND cycle_number = ? AND status = "processing" AND transcribe_id IS NOT NULL',
        [meetingId, currentCycle]
      );

      if (processingRows.length === 0) {
        break; // 모두 완료 또는 실패했으므로 즉시 탈출
      }

      console.log(`[Report Sync] ${processingRows.length}개의 대화가 STT 처리 중입니다. (대기 시도 ${pollCount + 1}/${maxPolls})`);
      const token = await getVitoToken();

      for (const row of processingRows) {
        try {
          const response = await axios.get(`https://openapi.vito.ai/v1/transcribe/${row.transcribe_id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (response.data.status === 'completed') {
            const utterances = response.data.results.utterances;
            const fullContent = utterances.map(u => u.msg).join(' ');
            const encryptedContent = encrypt(fullContent);
            await db.query(
              'UPDATE discussions SET content = ?, status = ? WHERE id = ?',
              [encryptedContent, 'completed', row.id]
            );
            console.log(`[Report Sync] ID ${row.id} STT 변환 완료!`);
          } else if (response.data.status === 'failed') {
            await db.query(
              'UPDATE discussions SET status = ? WHERE id = ?',
              ['failed_stt', row.id]
            );
            console.log(`[Report Sync] ID ${row.id} STT 변환 실패 처리됨.`);
          }
        } catch (err) {
          console.error(`[Report Sync] ID ${row.id} 상태 폴링 실패:`, err.message);
        }
      }

      pollCount++;
      if (pollCount < maxPolls) {
        await new Promise(resolve => setTimeout(resolve, pollInterval));
      }
    }

    // 대기 완료 후 completed인 대화 내용 조회
    const [sttRows] = await db.query(
      `SELECT d.id as discussion_id, d.question, d.content as stt_text 
       FROM discussions d
       WHERE d.meeting_id = ? AND d.cycle_number = ? AND d.status = 'completed'
       ORDER BY d.id ASC`,
      [meetingId, currentCycle]
    );

    const [questionRows] = await db.query(
      `SELECT q.id as real_question_db_id, q.question as question_text, q.context, q.cycle_number, b.title as book_title, b.id as book_id
       FROM questions q
       LEFT JOIN books b ON q.book_id = b.id
       WHERE q.meeting_id = ? AND q.cycle_number = ?
       ORDER BY q.id ASC`,
      [meetingId, currentCycle]
    );

    // 💡 [글자 수 필터링 가드] 대화 내용(content)이 없거나 공백 제외 8글자 미만인 부실한 답변은 요약에서 스킵합니다.
    const sessionQuestions = [];
    sttRows.forEach((row, index) => {
      const matchQuestion = questionRows[index] || questionRows[0];
      const decryptedText = decrypt(row.stt_text);
      const cleanedText = (decryptedText || '').replace(/\s+/g, '').trim();

      if (cleanedText.length < 8) {
        console.log(`[Report Filter] 질문 ${index + 1} ("${row.question}")은 대화 내용이 부실하여 회고록 요약에서 제외합니다.`);
        return; // 요약 데이터 구성 목록에서 제외
      }

      sessionQuestions.push({
        questionId: `질문${sessionQuestions.length + 1}`, // 유동적으로 질문 ID 설정
        realQuestionDbId: matchQuestion ? matchQuestion.real_question_db_id : null, 
        bookId: matchQuestion ? matchQuestion.book_id : null,
        bookTitle: (matchQuestion ? matchQuestion.book_title : null) || '지정 도서',
        cycleNumber: matchQuestion ? matchQuestion.cycle_number : currentCycle, 
        contextText: matchQuestion ? matchQuestion.context : null,            
        questionText: row.question, 
        sttText: decryptedText
      });
    });

    if (sessionQuestions.length === 0) {
      return res.status(400).json({ error: '대화 내용이 너무 부실하거나 기록되지 않아 회고록을 생성할 수 없어요.' });
    }

    console.log('제미니 원격 엔진 호출 중... 잠시만 기다려주세요.');
    const finalReport = await generateFullReviewReport(sessionQuestions);

    const keywordsArray = finalReport?.keywords || finalReport?.hashTags || ['독서', '회고', '다독다독'];
    const keywordString = Array.isArray(keywordsArray) ? keywordsArray.join(',') : '독서,회고,다독다독';

    let newReportId;
    let isNewReport = false;

    // 🏆 [트랜잭션 도입] 리포트 생성 및 섹션 저장을 원자적으로 처리합니다.
    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      // 1. [2차 방어] 저장 직전에 그 사이 다른 요청이 리포트를 만들었는지 한 번 더 확인합니다.
      const [finalCheck] = await connection.query(
        'SELECT id FROM reports WHERE meeting_id = ? AND cycle_number = ?',
        [meetingId, currentCycle]
      );

      if (finalCheck.length > 0) {
        newReportId = finalCheck[0].id;
        console.log(`[Report] Conflict avoided. Report ${newReportId} already exists.`);
        await connection.rollback(); // 이미 존재하므로 롤백 (성공 응답은 아래에서 기존 데이터로 처리)
      } else {
        // 2. 리포트 메인 정보 삽입
        const [reportResult] = await connection.query(
          'INSERT INTO reports (meeting_id, cycle_number, keywords) VALUES (?, ?, ?)',
          [meetingId, currentCycle, keywordString]
        );
        newReportId = reportResult.insertId;
        isNewReport = true;

        // 3. 리포트 섹션(요약) 삽입
        const insertSectionQuery = `
          INSERT INTO report_sections (report_id, book_id, question, summary) 
          VALUES (?, ?, ?, ?)
        `;
        
        // 💡 [AI 응답 개수 가드] AI가 임의로 늘린 답변을 원래 질문 개수만큼만 잘라냅니다.
        // 또한 question_id를 기준으로 매칭하여 데이터의 정확도를 높입니다.
        const limitedSections = sessionQuestions.map((sq, idx) => {
          const aiSummary = finalReport.questions.find(q => q.question_id === sq.questionId) || 
                            finalReport.questions[idx] || 
                            { summary: '대화 내용을 요약하는 데 실패했습니다.' };
          return {
            bookId: sq.bookId,
            questionId: sq.realQuestionDbId,
            summary: aiSummary.summary
          };
        });

        for (const sec of limitedSections) {
          await connection.query(insertSectionQuery, [
            newReportId,
            sec.bookId,
            sec.questionId, 
            sec.summary
          ]);
        }

        // 4. [사이클 종료 처리] 책 선택 정보 초기화 및 모임 상태를 'FINISHED'로 변경
        await connection.query(
          'UPDATE meeting_members SET book_id = NULL WHERE meeting_id = ?',
          [meetingId]
        );
        await connection.query(
          "UPDATE meetings SET status = 'FINISHED' WHERE id = ?",
          [meetingId]
        );

        await connection.commit();
        console.log(`[Report] New report ${newReportId} successfully created with ${limitedSections.length} sections.`);
      }
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

    // =================================================================
    // 🎨 [4단계 기획 화면 조립 - OUTPUT] 조인 데이터 완전체 가공 레이어
    // =================================================================
    const [meetingMeta] = await db.query(
      'SELECT meeting_name, created_at as meeting_date FROM meetings WHERE id = ?', 
      [meetingId]
    );
    
    const [membersMeta] = await db.query(
      `SELECT DISTINCT u.name, u.profile_image 
       FROM records r
       JOIN user u ON r.user_id = u.id
       WHERE r.meeting_id = ? AND r.cycle_number = ?`, 
      [meetingId, currentCycle]
    );

    // 저장된 (또는 이미 존재하던) 리포트 섹션 정보 조회
    const [sectionRowsData] = await db.query(
      `SELECT b.title as book_title, b.author, rs.question, rs.summary, b.cover_image, rs.book_id
       FROM report_sections rs
       LEFT JOIN books b ON rs.book_id = b.id
       WHERE rs.report_id = ?
       ORDER BY rs.id ASC`,
      [newReportId]
    );

    const [cycleQuestionsData] = await db.query(
      `SELECT id, book_id, question as question_text FROM questions 
       WHERE meeting_id = ? AND cycle_number = ?
       ORDER BY id ASC`,
      [meetingId, currentCycle]
    );

    const postBookCounter = {};
    const sectionData = sectionRowsData.map((rs) => {
      const finalBookTitle = rs.book_title || "지정 도서";
      if (postBookCounter[rs.book_id] === undefined) postBookCounter[rs.book_id] = 0;

      const matchedBookQuestions = cycleQuestionsData.filter(q => q.book_id === rs.book_id);
      const currentIdx = postBookCounter[rs.book_id];
      const matchQ = matchedBookQuestions[currentIdx] || matchedBookQuestions[0] || { question_text: '독서 회고 질문' };
      
      postBookCounter[rs.book_id]++; 

      return {
        book_title: finalBookTitle,
        book_author: rs.author || "작가 미상",
        author: rs.author || "작가 미상",
        question_id: rs.question, 
        question_text: matchQ.question_text, 
        cover_image: rs.cover_image || "/uploads/book-default.png",
        summary: rs.summary
      };
    });

    const [userRecords] = await db.query(
      `SELECT b.title as book_title, r.passage, r.comment_text, u.name as user_name, u.profile_image
       FROM records r
       JOIN user u ON r.user_id = u.id
       LEFT JOIN books b ON r.book_id = b.id
       WHERE r.meeting_id = ? AND r.cycle_number = ?
       ORDER BY r.created_at DESC`, 
      [meetingId, currentCycle]
    );

    res.json({
      message: isNewReport ? `회고록 AI 분석 완료 및 데이터베이스 ${currentCycle}사이클 적재 성공!` : `이미 생성된 ${currentCycle}사이클 리포트를 불러왔습니다.`,
      reportId: newReportId,
      cycle: currentCycle,
      meta: {
        meeting_name: meetingMeta[0]?.meeting_name || '이름 없는 독서 모임',
        meeting_date: meetingMeta[0]?.meeting_date,
        participants: membersMeta
      },
      report: {
        keywords: keywordsArray,     
        sections: sectionData               
      },
      user_records: userRecords          
    });

  } catch (error) {
    console.error('리포트 생성 및 사이클 저장 중 치명적 에러:', error);
    next(error);
  } finally {
    // 락 해제
    processingMeetings.delete(meetingId);
  }
});

// 🔍 GET /api/discussions/:meetingId/reports-list
router.get('/:meetingId/reports-list', authenticateToken, async (req, res, next) => {
  try {
    const { meetingId } = req.params;
    const userId = req.user.id;

    // 🚩 권한 검증: 요청자가 모임의 멤버인지 확인
    const [membership] = await db.query(
      'SELECT 1 FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
      [meetingId, userId]
    );

    if (membership.length === 0) {
      return res.status(403).json({ message: '해당 모임의 멤버만 회고록 목록을 조회할 수 있어요.' });
    }

    const [reportRows] = await db.query(
      `SELECT id as report_id, cycle_number, keywords, created_at 
       FROM reports 
       WHERE meeting_id = ? 
       ORDER BY cycle_number DESC`,
      [meetingId]
    );

    const formattedReports = reportRows.map(row => ({
      report_id: row.report_id,
      cycle_number: row.cycle_number,
      created_at: row.created_at,
      keywords: row.keywords ? row.keywords.split(',') : [] 
    }));

    res.json(formattedReports);
  } catch (error) {
    console.error('회고록 목록 조회 중 에러 발생:', error);
    next(error);
  }
});

// 🔍 GET /api/discussions/report-detail/:reportId
router.get('/report-detail/:reportId', authenticateToken, async (req, res, next) => {
  try {
    const { reportId } = req.params;
    const userId = req.user.id;

    const [reportRows] = await db.query(
      'SELECT meeting_id, cycle_number, keywords, created_at FROM reports WHERE id = ?',
      [reportId]
    );
    if (reportRows.length === 0) {
      return res.status(404).json({ error: '존재하지 않는 회고록입니다.' });
    }
    const reportMain = reportRows[0];
    const meetingId = reportMain.meeting_id;
    const currentCycle = reportMain.cycle_number;

    // 🚩 권한 검증: 현재 로그인한 유저가 해당 모임의 멤버가 맞는지 확인
    const [memberRows] = await db.query(
      'SELECT id FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
      [meetingId, userId]
    );
    if (memberRows.length === 0) {
      return res.status(403).json({ error: '이 회고록을 볼 수 있는 권한이 없어요.' });
    }

    const [sectionRows] = await db.query(
      `SELECT b.title as book_title, b.author, rs.question, rs.summary, b.cover_image, rs.book_id
       FROM report_sections rs
       LEFT JOIN books b ON rs.book_id = b.id
       WHERE rs.report_id = ?
       ORDER BY rs.id ASC`,
       [reportId]
    );

    const [cycleQuestions] = await db.query(
      `SELECT id, book_id, question as question_text FROM questions 
       WHERE meeting_id = ? AND cycle_number = ?
       ORDER BY id ASC`,
      [meetingId, currentCycle]
    );

    const detailBookCounter = {};
    const sectionData = sectionRows.map((rs) => {
      const finalBookTitle = rs.book_title || "지정 도서";

      if (detailBookCounter[rs.book_id] === undefined) {
        detailBookCounter[rs.book_id] = 0;
      }

      const matchedBookQuestions = cycleQuestions.filter(q => q.book_id === rs.book_id);
      const currentIdx = detailBookCounter[rs.book_id];
      const matchQ = matchedBookQuestions[currentIdx] || matchedBookQuestions[0] || { question_text: '독서 회고 질문' };
      
      detailBookCounter[rs.book_id]++; 

      return {
        book_title: finalBookTitle,
        book_author: rs.author || "작가 미상",
        author: rs.author || "작가 미상",
        question_id: rs.question,
        question_text: matchQ.question_text, 
        summary: rs.summary,
        cover_image: rs.cover_image || "/uploads/book-default.png"
      };
    });

    const [meetingMeta] = await db.query(
      'SELECT meeting_name FROM meetings WHERE id = ?', 
      [meetingId]
    );
    
    const [membersMeta] = await db.query(
      `SELECT DISTINCT u.name, u.profile_image 
       FROM records r
       JOIN user u ON r.user_id = u.id
       WHERE r.meeting_id = ? AND r.cycle_number = ?`, 
      [meetingId, reportMain.cycle_number]
    );

    const [userRecords] = await db.query(
      `SELECT b.title as book_title, r.passage, r.comment_text, u.name as user_name, u.profile_image
       FROM records r
       JOIN user u ON r.user_id = u.id
       LEFT JOIN books b ON r.book_id = b.id
       WHERE r.meeting_id = ? AND r.cycle_number = ?
       ORDER BY r.created_at DESC`, 
      [meetingId, reportMain.cycle_number]
    );

    res.json({
      cycle: reportMain.cycle_number,
      meta: {
        meeting_id: meetingId,
        meeting_name: meetingMeta[0]?.meeting_name || '이름 없는 독서 모임',
        meeting_date: reportMain.created_at,
        participants: membersMeta
      },
      report: {
        keywords: reportMain.keywords ? reportMain.keywords.split(',') : [],
        sections: sectionData.map(sec => ({
          book_title: sec.book_title,
          book_author: sec.book_author, 
          author: sec.author,          
          question_text: sec.question_text, 
          summary: sec.summary,
          cover_image: sec.cover_image     
        }))
      },
      user_records: userRecords
    });

  } catch (error) {
    console.error('회고록 상세 조회 중 에러:', error);
    next(error);
  }
});

module.exports = router;