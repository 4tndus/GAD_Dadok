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
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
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
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB (두 개 이미지 합산 고려)
});

// 랜덤 초대 코드 생성 함수
const generateInviteCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 5; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// POST /api/onboarding/complete
// 모든 정보를 한 번에 저장하는 원자적 엔드포인트
router.post('/complete', authenticateToken, async (req, res) => {
  const { 
    userId, name, service_agreed, privacy_agreed, marketing_agreed,
    flow, // 'create' or 'join'
    meeting_id, meeting_name, max_participants, invite_code,
    book, // JSON string: { isbn, title, author, cover, publisher }
    profile_image,
    meeting_image
  } = req.body;

  const parsedBook = book ? (typeof book === 'string' ? JSON.parse(book) : book) : null;

  if (!userId || !name || !flow || !parsedBook) {
    return res.status(400).json({ message: '필수 정보가 누락되었습니다.' });
  }

  // 🚩 권한 검증: 본인 ID로만 온보딩을 진행할 수 있게 검증
  if (parseInt(userId) !== req.user.id) {
    return res.status(403).json({ message: '자신의 계정으로만 온보딩을 완료할 수 있어요.' });
  }

  if (flow === 'join' && !meeting_id) {
    return res.status(400).json({ message: '참여할 모임 ID가 누락되었습니다.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    let final_profile_image = null;
    if (profile_image) {
      final_profile_image = profile_image;
    }

    let final_meeting_image = null;
    if (meeting_image) {
      final_meeting_image = meeting_image;
    }

    // 1. 프로필 업데이트
    let profileQuery = 'UPDATE user SET name = ?, terms_agreed_at = CURRENT_TIMESTAMP';
    let profileParams = [name];


    if (service_agreed !== undefined) {
      profileQuery += ', service_agreed = ?';
      profileParams.push(service_agreed === 'true' || service_agreed === true);
    }
    if (privacy_agreed !== undefined) {
      profileQuery += ', privacy_agreed = ?';
      profileParams.push(privacy_agreed === 'true' || privacy_agreed === true);
    }
    if (marketing_agreed !== undefined) {
      profileQuery += ', marketing_agreed = ?';
      profileParams.push(marketing_agreed === 'true' || marketing_agreed === true);
    }
    if (final_profile_image) {
      profileQuery += ', profile_image = ?';
      profileParams.push(final_profile_image);
    }
    profileQuery += ' WHERE id = ?';
    profileParams.push(userId);
    await connection.query(profileQuery, profileParams);

    let finalMeetingId = meeting_id;

    // 이미 가입된 회원인지 확인
    let isAlreadyMember = false;
    if (finalMeetingId) {
      const [existing] = await connection.query(
        'SELECT 1 FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
        [finalMeetingId, userId]
      );
      if (existing.length > 0) {
        isAlreadyMember = true;
      }
    }

    // 0. 참여 모임 수 확인 (5개 제한) - 단, 기존 가입 모임의 도서 재선택(reselect) 시에는 예외
    if (!isAlreadyMember) {
      const [userMeetings] = await connection.query(
        'SELECT COUNT(*) as count FROM meeting_members WHERE user_id = ?',
        [userId]
      );
      if (userMeetings[0].count >= 5) {
        throw new Error('참여 가능한 모임 개수(5개)를 초과했습니다.');
      }
    }

    // 2. 모임 처리
    if (flow === 'create') {
      let code = invite_code;
      if (!code) {
        let isUnique = false;
        while (!isUnique) {
          code = generateInviteCode();
          const [rows] = await connection.query('SELECT id FROM meetings WHERE invite_code = ?', [code]);
          if (rows.length === 0) isUnique = true;
        }
      }

      const [meetingResult] = await connection.query(
        'INSERT INTO meetings (meeting_name, max_participants, meeting_image, invite_code, owner_id) VALUES (?, ?, ?, ?, ?)',
        [meeting_name, max_participants, final_meeting_image, code, userId]
      );
      finalMeetingId = meetingResult.insertId;

      // 모임 생성자 자동 참여
      await connection.query(
        "INSERT INTO meeting_members (meeting_id, user_id, is_owner) VALUES (?, ?, 'T')",
        [finalMeetingId, userId]
      );
    } else if (flow === 'join') {
      // 이미 참여 중인지 확인
      const [existing] = await connection.query(
        'SELECT * FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
        [finalMeetingId, userId]
      );

      if (existing.length === 0) {
        // 참여 인원 제한 확인
        const [meeting] = await connection.query('SELECT max_participants FROM meetings WHERE id = ?', [finalMeetingId]);
        const [currentMembers] = await connection.query('SELECT COUNT(*) as count FROM meeting_members WHERE meeting_id = ?', [finalMeetingId]);

        if (meeting.length > 0 && currentMembers[0].count >= meeting[0].max_participants) {
          throw new Error('모임 정원이 초과되었습니다.');
        }

        await connection.query(
          "INSERT INTO meeting_members (meeting_id, user_id, is_owner) VALUES (?, ?, 'F')",
          [finalMeetingId, userId]
        );
      }
    }

    // 3. 책 정보 저장 및 멤버 업데이트
    const [bookResult] = await connection.query(
      'INSERT INTO books (isbn, title, author, cover_image) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE title = title',
      [parsedBook.isbn, parsedBook.title, parsedBook.author, parsedBook.cover]
    );

    let bookId;
    if (bookResult.insertId) {
      bookId = bookResult.insertId;
    } else {
      const [rows] = await connection.query('SELECT id FROM books WHERE isbn = ?', [parsedBook.isbn]);
      bookId = rows[0].id;
    }

    // 🚩 동일 모임 내 다른 멤버가 이미 같은 책(book_id)을 선택했는지 확인 (중복 제한)
    const [duplicateBookRows] = await connection.query(
      `SELECT mm.user_id 
       FROM meeting_members mm
       WHERE mm.meeting_id = ? AND mm.book_id = ? AND mm.user_id != ?`,
      [finalMeetingId, bookId, userId]
    );

    if (duplicateBookRows.length > 0) {
      throw new Error('모임에서 이미 선택된 책입니다.');
    }

    await connection.query(
      'UPDATE meeting_members SET book_id = ? WHERE meeting_id = ? AND user_id = ?',
      [bookId, finalMeetingId, userId]
    );

    // 🚩 [추가] 모든 멤버가 책을 골랐고 정원이 다 찼다면, 모임 상태를 FINISHED에서 RECORDING으로 전환하여 새로운 독서 기록 작성을 활성화
    const [meetingInfo] = await connection.query(
      'SELECT max_participants, status FROM meetings WHERE id = ?',
      [finalMeetingId]
    );

    if (meetingInfo.length > 0) {
      const { max_participants, status } = meetingInfo[0];

      // 현재 가입된 멤버들의 책 선택 상태 조회
      const [members] = await connection.query(
        'SELECT book_id FROM meeting_members WHERE meeting_id = ?',
        [finalMeetingId]
      );

      const currentCount = members.length;
      // null, undefined, 빈 값을 모두 체크하여 안전성 강화
      const allSelected = members.every(m => m.book_id !== null && m.book_id !== undefined && m.book_id !== '');

      const currentStatus = status ? status.toUpperCase() : '';

      // 상태 대소문자 매칭 및 조건 완화하여 예외 방지
      if ((currentStatus === 'FINISHED' || currentStatus === '') && currentCount >= max_participants && allSelected) {
        await connection.query(
          "UPDATE meetings SET status = 'RECORDING' WHERE id = ?",
          [finalMeetingId]
        );
        console.log(`모임 [ID:${finalMeetingId}]의 모든 멤버가 책을 선택하고 정원이 충족되어 status를 RECORDING으로 복구합니다.`);
      }
    }

    await connection.commit();
    res.status(200).json({ 
      message: '온보딩이 완료되었습니다.',
      meeting_id: finalMeetingId,
      profile_image: final_profile_image
    });

  } catch (error) {
    await connection.rollback();
    console.error('온보딩 완료 에러:', error);
    res.status(500).json({ message: error.message || '서버 에러가 발생했습니다.' });
  } finally {
    connection.release();
  }
});

module.exports = router;
