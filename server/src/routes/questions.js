const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middlewares/auth');
const { generateReviewQuestions } = require('../services/questionService');

/**
 * POST /api/questions/generate
 * [회고 시작하기] 버튼 클릭 시 호출되어 AI 회고 질문을 생성합니다.
 */
router.post('/generate', authenticateToken, async (req, res, next) => {
  try {
    const { meeting_id } = req.body;
    const userId = req.user.id;

    if (!meeting_id) {
      return res.status(400).json({ error: 'meeting_id가 필요합니다.' });
    }

    // 🚩 권한 검증: 현재 로그인한 유저가 해당 모임의 owner_id(방장)가 맞는지 확인
    const [meetingRows] = await db.query(
      'SELECT owner_id FROM meetings WHERE id = ?',
      [meeting_id]
    );
    if (meetingRows.length === 0) {
      return res.status(404).json({ error: '존재하지 않는 모임이에요.' });
    }
    if (meetingRows[0].owner_id !== userId) {
      return res.status(403).json({ error: '모임장만 회고 질문을 생성할 수 있어요.' });
    }

    // 0. 현재 모임의 사이클 회차 계산 (reports 테이블 기준)
    const [countRows] = await db.query(
      'SELECT COUNT(*) as cnt FROM reports WHERE meeting_id = ?', 
      [meeting_id]
    );
    const currentCycle = countRows[0].cnt + 1;

    const query = `
      SELECT 
        u.name AS nickname,
        r.comment_text,
        r.passage,
        b.title AS book_title,
        r.book_id
      FROM records r
      JOIN user u ON r.user_id = u.id
      LEFT JOIN books b ON r.book_id = b.id
      WHERE r.meeting_id = ? AND r.cycle_number = ?
    `;

    console.log(`[QuestionsRoute] Fetching records for meeting_id: ${meeting_id}, cycle: ${currentCycle}`);
    const [records] = await db.query(query, [meeting_id, currentCycle]);

    if (!records || records.length === 0) {
      console.log(`[QuestionsRoute] No records found for meeting_id: ${meeting_id}`);
      return res.status(404).json({ 
        error: '해당 모임에 등록된 멤버들의 기록이 존재하지 않아 질문을 생성할 수 없습니다.' 
      });
    }

    // 모임 상태를 'PREPARING'으로 업데이트
    await db.query(
      "UPDATE meetings SET status = 'PREPARING' WHERE id = ?",
      [meeting_id]
    );

    // 2. QuestionService를 호출하여 AI 질문 생성
    console.log(`[QuestionsRoute] Generating questions for meeting_id: ${meeting_id}, records found: ${records.length}`);
    const aiResult = await generateReviewQuestions(records, currentCycle);

    // 3. 생성된 질문 리스트 반환 (DB에 저장하지 않고 프론트에 반환)
    res.json(aiResult);

  } catch (error) {
    console.error('[QuestionsRoute] Error during question generation:', error);
    try {
      // AI 질문 생성 실패 시 모임을 다시 기록 가능 상태('RECORDING')로 되돌려 락을 풉니다.
      const { meeting_id } = req.body;
      if (meeting_id) {
        await db.query(
          "UPDATE meetings SET status = 'RECORDING' WHERE id = ?",
          [meeting_id]
        );
        console.log(`[QuestionsRoute] Rollback meeting_id: ${meeting_id} status to 'RECORDING' successfully.`);
      }
    } catch (rollbackError) {
      console.error('[QuestionsRoute] Failed to rollback meeting status:', rollbackError);
    }
    next(error);
  }
});

/**
 * POST /api/questions/save
 * 유저가 최종적으로 선택한 질문들을 DB에 저장합니다.
 */
router.post('/save', authenticateToken, async (req, res, next) => {
  try {
    const { meeting_id, selectedQuestions } = req.body;
    const userId = req.user.id;

    if (!meeting_id || !selectedQuestions || !Array.isArray(selectedQuestions)) {
      return res.status(400).json({ error: 'meeting_id와 selectedQuestions(배열)가 필요합니다.' });
    }

    if (selectedQuestions.length === 0) {
      return res.status(400).json({ error: '저장할 선택된 질문이 없습니다.' });
    }

    // 🚩 권한 검증: 현재 로그인한 유저가 해당 모임의 owner_id(방장)가 맞는지 확인
    const [meetingRows] = await db.query(
      'SELECT owner_id FROM meetings WHERE id = ?',
      [meeting_id]
    );
    if (meetingRows.length === 0) {
      return res.status(404).json({ error: '존재하지 않는 모임이에요.' });
    }
    if (meetingRows[0].owner_id !== userId) {
      return res.status(403).json({ error: '모임장만 질문 목록을 최종 저장하고 회고를 시작할 수 있어요.' });
    }

    // 0. 현재 모임의 사이클 회차 계산 (reports 테이블 기준)
    const [countRows] = await db.query(
      'SELECT COUNT(*) as cnt FROM reports WHERE meeting_id = ?', 
      [meeting_id]
    );
    const currentCycle = countRows[0].cnt + 1;

    // 1. 선택된 질문 데이터들을 저장하기 위해 각 책 제목에 해당하는 book_id를 조회하며 처리
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      for (const q of selectedQuestions) {
        // 책 제목으로 해당 모임의 book_id 조회
        const [bookRows] = await connection.query(
          `SELECT b.id 
           FROM books b
           JOIN meeting_members mm ON b.id = mm.book_id
           WHERE mm.meeting_id = ? AND b.title = ?
           LIMIT 1`,
          [meeting_id, q.book_title]
        );

        const bookId = bookRows.length > 0 ? bookRows[0].id : null;

        const insertQuery = `
          INSERT INTO questions (meeting_id, cycle_number, book_id, question, context, passage, participants, is_checked)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        await connection.query(insertQuery, [
          meeting_id,
          currentCycle,
          bookId,
          q.question,
          q.context || '',
          q.passage || '',
          Array.isArray(q.participants) ? q.participants.join(',') : q.participants,
          true
        ]);
      }

      // 모임 상태를 'RETROSPECTIVE'로 업데이트
      await connection.query(
        "UPDATE meetings SET status = 'RETROSPECTIVE' WHERE id = ?",
        [meeting_id]
      );

      await connection.commit();
      console.log(`[QuestionsRoute] Successfully saved ${selectedQuestions.length} questions for meeting_id: ${meeting_id}`);

      res.json({
        message: '최종 회고 질문 저장 완료',
        insertedCount: selectedQuestions.length
      });

    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('[QuestionsRoute] Error during saving questions:', error);
    next(error);
  }
});

/**
 * POST /api/questions/rollback-status
 * 비정상적인 PREPARING 상태인 모임을 RECORDING으로 원복시킵니다.
 */
router.post('/rollback-status', authenticateToken, async (req, res, next) => {
  try {
    const { meeting_id } = req.body;
    const userId = req.user.id;

    if (!meeting_id) {
      return res.status(400).json({ error: 'meeting_id가 필요합니다.' });
    }

    // 🚩 권한 검증: 현재 로그인한 유저가 해당 모임의 멤버인지 확인
    const [membership] = await db.query(
      'SELECT 1 FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
      [meeting_id, userId]
    );
    if (membership.length === 0) {
      return res.status(403).json({ error: '이 모임의 권한이 없어요.' });
    }

    await db.query(
      "UPDATE meetings SET status = 'RECORDING' WHERE id = ? AND status = 'PREPARING'",
      [meeting_id]
    );

    res.json({ message: '모임 상태가 성공적으로 RECORDING으로 복구되었습니다.' });
  } catch (error) {
    console.error('[QuestionsRoute] Status rollback error:', error);
    next(error);
  }
});

module.exports = router;