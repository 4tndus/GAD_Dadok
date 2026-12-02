const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../config/db');
const authenticateToken = require('../middlewares/auth');
const { registerFile, deregisterFile } = require('../utils/imageRegistry');

// Multer 설정
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../../user_uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'meeting-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.jpg', '.jpeg', '.png'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('이미지 파일(jpg, jpeg, png)만 업로드 가능합니다.'), false);
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }
});

// 랜덤 5자리 초대 코드 생성 함수 (숫자 + 알파벳 대문자 혼합)
const generateInviteCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 5; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// GET /api/meetings
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [meetings] = await db.query('SELECT * FROM meetings');
    res.json(meetings);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '서버 에러가 발생했습니다.' });
  }
});

// GET /api/meetings/user/:userId
// 특정 유저가 가입한 모든 모임 목록 조회
router.get('/user/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const requestingUserId = req.user.id;

    // 🚩 권한 검증: 타인의 모임 가입 목록을 열람할 수 없게 검증
    if (parseInt(userId) !== requestingUserId) {
      return res.status(403).json({ message: '타인의 모임 목록을 조회할 권한이 없어요.' });
    }

    const [meetings] = await db.query(
      `SELECT m.* 
       FROM meetings m
       JOIN meeting_members mm ON m.id = mm.meeting_id
       WHERE mm.user_id = ?`,
      [userId]
    );
    res.json(meetings);
  } catch (error) {
    console.error('내 모임 목록 조회 에러:', error);
    res.status(500).json({ message: '서버 에러가 발생했습니다.' });
  }
});

// GET /api/meetings/invite/:inviteCode
// 초대 코드로 모임 정보 조회
router.get('/invite/:inviteCode', async (req, res) => {
  try {
    const { inviteCode } = req.params;
    const { userId } = req.query;

    const [meetings] = await db.query(
      `SELECT m.*, u.name as owner_name, u.profile_image as owner_profile,
       (SELECT COUNT(*) FROM meeting_members WHERE meeting_id = m.id) as current_participants
       FROM meetings m
       JOIN user u ON m.owner_id = u.id
       WHERE m.invite_code = ?`,
      [inviteCode]
    );

    if (meetings.length === 0) {
      return res.status(404).json({ message: '유효하지 않은 초대 코드입니다.' });
    }

    const meeting = meetings[0];

    // 만약 userId가 전달되었다면, 이미 가입된 멤버인지 확인 및 참여 모임 수 확인
    if (userId) {
      // 1. 이미 가입된 멤버인지 확인
      const [existing] = await db.query(
        'SELECT * FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
        [meeting.id, userId]
      );
      if (existing.length > 0) {
        return res.status(400).json({ 
          message: '이미 참여 중인 모임입니다.',
          meetingId: meeting.id,
          isAlreadyMember: true 
        });
      }

      // 2. 참여 중인 모임 개수 확인 (5개 제한)
      const [userMeetings] = await db.query(
        'SELECT COUNT(*) as count FROM meeting_members WHERE user_id = ?',
        [userId]
      );
      if (userMeetings[0].count >= 5) {
        return res.status(400).json({ 
          message: '참여 가능한 모임 개수(5개)를 초과했습니다.',
          isLimitExceeded: true
        });
      }
    }

    // 인원 제한 확인 (이미 가입된 멤버가 아닌 경우에만 체크)
    if (meeting.current_participants >= meeting.max_participants) {
      return res.status(400).json({ message: '모임 정원이 초과되었습니다.' });
    }

    res.json(meeting);
  } catch (error) {
    console.error('초대 코드 조회 에러:', error);
    res.status(500).json({ message: '서버 에러가 발생했습니다.' });
  }
});

// POST /api/meetings/join
// 모임 참여 (멤버 추가)
router.post('/join', authenticateToken, async (req, res) => {
  const { meeting_id, user_id } = req.body;
  const userId = req.user.id;

  if (!meeting_id || !user_id) {
    return res.status(400).json({ message: '모임 ID와 유저 ID가 필요합니다.' });
  }

  // 🚩 권한 검증: 다른 유저를 강제 참여시킬 수 없게 본인 매칭 검증
  if (parseInt(user_id) !== userId) {
    return res.status(403).json({ message: '타인의 계정으로 모임에 참여할 권한이 없어요.' });
  }

  try {
    // 이미 참여 중인지 확인
    const [existing] = await db.query(
      'SELECT * FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
      [meeting_id, user_id]
    );

    if (existing.length > 0) {
      return res.status(200).json({ message: '이미 참여 중인 모임입니다.', meetingId: meeting_id });
    }

    // 인원 제한 확인
    const [meeting] = await db.query('SELECT max_participants FROM meetings WHERE id = ?', [meeting_id]);
    const [currentMembers] = await db.query('SELECT COUNT(*) as count FROM meeting_members WHERE meeting_id = ?', [meeting_id]);

    if (currentMembers[0].count >= meeting[0].max_participants) {
      return res.status(400).json({ message: '모임 정원이 초과되었습니다.' });
    }

    await db.query(
      "INSERT INTO meeting_members (meeting_id, user_id, is_owner) VALUES (?, ?, 'F')",
      [meeting_id, user_id]
    );

    res.status(201).json({ message: '모임에 성공적으로 참여했습니다.', meetingId: meeting_id });
  } catch (error) {
    console.error('모임 참여 에러:', error);
    res.status(500).json({ message: '서버 에러가 발생했습니다.' });
  }
});

// POST /api/meetings/leave
// 모임 나가기 (탈퇴) 로직
router.post('/leave', authenticateToken, async (req, res) => {
  const { meeting_id, user_id } = req.body;
  const userId = req.user.id;

  if (!meeting_id || !user_id) {
    return res.status(400).json({ message: '모임 ID와 유저 ID가 필요합니다.' });
  }

  // 🚩 권한 검증: 타인의 계정을 강제로 모임에서 내보낼 수 없게 검증
  if (parseInt(user_id) !== userId) {
    return res.status(403).json({ message: '타인의 계정으로 모임을 탈퇴할 권한이 없어요.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // 1. 현재 멤버 정보 및 방장 여부 확인
    const [memberRows] = await connection.query(
      'SELECT is_owner FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
      [meeting_id, user_id]
    );

    if (memberRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: '해당 모임의 멤버가 아닙니다.' });
    }

    const isLeavingOwner = memberRows[0].is_owner === 'T';

    // 2. 모임 정보(현재 정원) 조회
    const [meetingRows] = await connection.query(
      'SELECT max_participants FROM meetings WHERE id = ?',
      [meeting_id]
    );
    const currentMax = meetingRows[0].max_participants;

    if (isLeavingOwner) {
      // 3. 방장이 나가는 경우 -> 승계 작업
      const [nextOwners] = await connection.query(
        'SELECT user_id FROM meeting_members WHERE meeting_id = ? AND user_id != ? ORDER BY joined_at ASC LIMIT 1',
        [meeting_id, user_id]
      );

      if (nextOwners.length > 0) {
        const newOwnerId = nextOwners[0].user_id;
        // (1) meetings 테이블의 owner_id 업데이트 (정원 보존)
        await connection.query(
          'UPDATE meetings SET owner_id = ? WHERE id = ?',
          [newOwnerId, meeting_id]
        );
        // (2) meeting_members 테이블의 is_owner 권한 위임
        await connection.query(
          "UPDATE meeting_members SET is_owner = 'T' WHERE meeting_id = ? AND user_id = ?",
          [meeting_id, newOwnerId]
        );
      } else {
        // 혼자인데 나가는 경우 -> 모임 삭제 전 모임 이미지 참조 해제
        const [meetingImgRows] = await connection.query('SELECT meeting_image FROM meetings WHERE id = ?', [meeting_id]);
        if (meetingImgRows.length > 0 && meetingImgRows[0].meeting_image) {
          await deregisterFile(connection, meetingImgRows[0].meeting_image);
        }
        await connection.query('DELETE FROM meetings WHERE id = ?', [meeting_id]);
        await connection.commit();
        return res.json({ message: '마지막 멤버가 나감에 따라 모임이 삭제되었습니다.' });
      }
    } else {
      // 4. 일반 멤버가 나가는 경우 (정원 축소 로직 삭제)
      console.log(`일반 멤버 탈퇴로 인해 유저 [ID:${user_id}]가 모임 [ID:${meeting_id}]에서 나갑니다.`);
    }

    // 5. 멤버 삭제
    await connection.query(
      'DELETE FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
      [meeting_id, user_id]
    );

    // 🚩 [추가] 나가는 멤버의 진행 중인(미완성) 독서 기록 및 회고 토론 삭제
    await connection.query(
      `DELETE r FROM records r
       LEFT JOIN reports rep ON r.meeting_id = rep.meeting_id AND r.cycle_number = rep.cycle_number
       WHERE r.user_id = ? AND r.meeting_id = ? AND rep.id IS NULL`,
      [user_id, meeting_id]
    );
    await connection.query(
      `DELETE d FROM discussions d
       LEFT JOIN reports rep ON d.meeting_id = rep.meeting_id AND d.cycle_number = rep.cycle_number
       WHERE d.user_id = ? AND d.meeting_id = ? AND rep.id IS NULL`,
      [user_id, meeting_id]
    );

    // 🚩 [추가] 탈퇴 후 해당 모임의 남은 인원을 체크하여 최종 1명 생존 시 모임 리셋 분기 처리
    const [memberCountRows] = await connection.query(
      'SELECT COUNT(*) as count FROM meeting_members WHERE meeting_id = ?',
      [meeting_id]
    );
    const remainingCount = memberCountRows[0].count;

    if (remainingCount === 1) {
      console.log(`모임 [ID:${meeting_id}]에 최종 1명만 남아 리셋을 진행합니다. (남은 유저의 책과 기록은 그대로 유지됩니다.)`);
    }

    await connection.commit();
    res.json({ message: '모임에서 성공적으로 나갔습니다.' });

  } catch (error) {
    await connection.rollback();
    console.error('모임 나가기 에러:', error);
    res.status(500).json({ message: '처리 중 서버 에러가 발생했습니다.' });
  } finally {
    connection.release();
  }
});

// GET /api/meetings/:meetingId
// 모임 상세 정보 및 멤버 목록 조회
router.get('/:meetingId', authenticateToken, async (req, res) => {
  try {
    const { meetingId } = req.params;
    const userId = req.user.id;

    // 🚩 권한 검증: 요청자가 모임의 멤버인지 확인
    const [membership] = await db.query(
      'SELECT 1 FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
      [meetingId, userId]
    );

    if (membership.length === 0) {
      return res.status(403).json({ message: '해당 모임의 멤버만 상세 정보를 조회할 수 있어요.' });
    }
    
    // 1. 모임 기본 정보 조회 (모임장 정보 포함 및 리포트 개수 확인)
    const [meetings] = await db.query(
      `SELECT m.*, u.name as owner_name, u.profile_image as owner_profile,
       (SELECT COUNT(*) FROM reports WHERE meeting_id = m.id) as report_count
       FROM meetings m
       JOIN user u ON m.owner_id = u.id
       WHERE m.id = ?`,
      [meetingId]
    );

    if (meetings.length === 0) {
      return res.status(404).json({ message: '모임을 찾을 수 없습니다.' });
    }

    // 2. 모임 멤버 목록 조회 (가입 순서대로 정렬하여 방장 여부 포함, 책 제목 추가)
    const [members] = await db.query(
      `SELECT u.id, u.name, u.profile_image, mm.is_owner, mm.book_id, b.title as book_title
       FROM meeting_members mm
       JOIN user u ON mm.user_id = u.id
       LEFT JOIN books b ON mm.book_id = b.id
       WHERE mm.meeting_id = ?
       ORDER BY mm.joined_at ASC`,
      [meetingId]
    );

    res.json({
      ...meetings[0],
      members
    });
  } catch (error) {
    console.error('모임 상세 조회 에러:', error);
    res.status(500).json({ message: '서버 에러가 발생했습니다.' });
  }
});

// GET /api/meetings/:meetingId/books
// 특정 모임의 모든 멤버가 선택한 책 목록 조회
router.get('/:meetingId/books', authenticateToken, async (req, res) => {
  try {
    const { meetingId } = req.params;
    const userId = req.user.id;

    // 🚩 권한 검증: 요청자가 모임의 멤버인지 확인
    const [membership] = await db.query(
      'SELECT 1 FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
      [meetingId, userId]
    );

    if (membership.length === 0) {
      return res.status(403).json({ message: '해당 모임의 멤버만 도서 목록을 조회할 수 있어요.' });
    }

    const [books] = await db.query(
      `SELECT DISTINCT b.id, b.title, b.isbn, b.cover_image
       FROM books b
       JOIN meeting_members mm ON b.id = mm.book_id
       WHERE mm.meeting_id = ?`,
      [meetingId]
    );
    res.json(books);
  } catch (error) {
    console.error('모임 도서 목록 조회 에러:', error);
    res.status(500).json({ message: '서버 에러가 발생했습니다.' });
  }
});

// DELETE /api/meetings/:id
// 모임 삭제 API
router.delete('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 1. 모임 존재 여부 및 방장 권한 확인
    const [meeting] = await connection.query('SELECT owner_id, meeting_image FROM meetings WHERE id = ? FOR UPDATE', [id]);
    if (meeting.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: '삭제할 모임을 찾을 수 없습니다.' });
    }

    const ownerId = meeting[0].owner_id;
    if (ownerId !== req.user.id) {
      await connection.rollback();
      return res.status(403).json({ message: '모임장만 모임을 삭제할 수 있습니다.' });
    }

    // 2. 모임 이미지 참조 해제
    if (meeting[0].meeting_image) {
      if (!meeting[0].meeting_image.startsWith('data:')) {
        await deregisterFile(connection, meeting[0].meeting_image);
      }
    }

    // 3. 모임 삭제
    await connection.query('DELETE FROM meetings WHERE id = ?', [id]);
    await connection.commit();

    res.json({ message: '모임이 성공적으로 삭제되었습니다.' });
  } catch (error) {
    await connection.rollback();
    console.error('모임 삭제 에러:', error);
    res.status(500).json({ message: '서버 에러가 발생했습니다.' });
  } finally {
    connection.release();
  }
});

// POST /api/meetings
// 모임 생성 및 수정 통합 라우터
router.post('/', authenticateToken, async (req, res) => {
  console.log('--- 모임 생성/수정 요청 시작 ---');
  const { meeting_id, meeting_name, max_participants, owner_id, meeting_image, delete_image } = req.body;
  const userId = req.user.id;

  console.log('Request Body:', req.body);

  if (!meeting_name || !max_participants || !owner_id) {
    console.error('필수 파라미터 누락:', { meeting_name, max_participants, owner_id });
    return res.status(400).json({ message: '모임 이름, 최대 인원, 방장 ID는 필수입니다.' });
  }

  // 🚩 권한 검증: 본인 ID로만 모임을 생성하거나 수정할 수 있게 검증
  if (parseInt(owner_id) !== userId) {
    return res.status(403).json({ message: '자신의 계정으로만 모임을 생성하거나 수정할 수 있어요.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    let final_meeting_image = null;
    if (meeting_image) {
      final_meeting_image = meeting_image;
    }

    if (meeting_id && meeting_id !== 'null' && meeting_id !== 'undefined') {
      console.log('기존 모임 수정 모드. ID:', meeting_id);
      
      // 🚩 권한 검증: 기존 모임의 모임장(방장)이 본인인지 검증
      const [existingMeeting] = await connection.query('SELECT owner_id FROM meetings WHERE id = ?', [meeting_id]);
      if (existingMeeting.length === 0) {
        await connection.rollback();
        return res.status(404).json({ message: '수정할 모임을 찾을 수 없습니다.' });
      }
      if (existingMeeting[0].owner_id !== userId) {
        await connection.rollback();
        return res.status(403).json({ message: '모임장만 모임 정보를 수정할 수 있어요.' });
      }

      // 1. 기존 모임 수정 (이미지 삭제 요청 또는 새로운 이미지가 업로드된 경우 기존 이미지 파일 제거)
      if (delete_image === true || delete_image === 'true' || final_meeting_image) {
        const [oldRows] = await connection.query('SELECT meeting_image FROM meetings WHERE id = ? FOR UPDATE', [meeting_id]);
        if (oldRows.length > 0 && oldRows[0].meeting_image) {
          if (!oldRows[0].meeting_image.startsWith('data:')) {
            await deregisterFile(connection, oldRows[0].meeting_image);
          }
        }
      }

      let updateQuery = 'UPDATE meetings SET meeting_name = ?, max_participants = ?';
      let params = [meeting_name, max_participants];

      if (final_meeting_image) {
        updateQuery += ', meeting_image = ?';
        params.push(final_meeting_image);
      } else if (delete_image === true || delete_image === 'true') {
        updateQuery += ', meeting_image = NULL';
      }

      updateQuery += ' WHERE id = ?';
      params.push(meeting_id);

      await connection.query(updateQuery, params);

      // 수정 후 최신 데이터 다시 조회
      const [updatedRows] = await connection.query('SELECT invite_code, meeting_image FROM meetings WHERE id = ?', [meeting_id]);
      await connection.commit();

      if (!updatedRows || updatedRows.length === 0) {
        throw new Error('수정된 모임 정보를 찾을 수 없습니다.');
      }

      console.log('모임 수정 완료:', updatedRows[0]);
      return res.json({
        message: '모임 정보가 수정되었습니다.',
        meeting: {
          id: parseInt(meeting_id),
          meeting_name,
          max_participants: parseInt(max_participants),
          meeting_image: updatedRows[0].meeting_image,
          invite_code: updatedRows[0].invite_code,
          owner_id: parseInt(owner_id)
        }
      });

    } else {
      console.log('신규 모임 생성 모드');
      // 2. 신규 모임 생성
      let inviteCode;
      let isUnique = false;

      while (!isUnique) {
        inviteCode = generateInviteCode();
        const [rows] = await connection.query('SELECT id FROM meetings WHERE invite_code = ?', [inviteCode]);
        if (rows.length === 0) isUnique = true;
      }

      const [meetingResult] = await connection.query(
        'INSERT INTO meetings (meeting_name, max_participants, meeting_image, invite_code, owner_id) VALUES (?, ?, ?, ?, ?)',
        [meeting_name, max_participants, final_meeting_image, inviteCode, owner_id]
      );

      const newMeetingId = meetingResult.insertId;

      await connection.query(
        'INSERT INTO meeting_members (meeting_id, user_id, is_owner) VALUES (?, ?, ?)',
        [newMeetingId, owner_id, 'T']
      );

      await connection.commit();
      console.log('신규 모임 생성 완료. ID:', newMeetingId, 'Code:', inviteCode);

      res.status(201).json({ 
        message: '모임이 성공적으로 생성되었습니다.', 
        meeting: {
          id: newMeetingId,
          meeting_name,
          max_participants,
          meeting_image: final_meeting_image,
          invite_code: inviteCode,
          owner_id
        }
      });
    }
  } catch (error) {
    await connection.rollback();
    console.error('--- 모임 처리 중 에러 발생 ---');
    console.error(error);
    res.status(500).json({ message: '처리 중 서버 에러가 발생했습니다.', error: error.message });
  } finally {
    connection.release();
    console.log('--- 모임 처리 종료 ---');
  }
});

module.exports = router;
