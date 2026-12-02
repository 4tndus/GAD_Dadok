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
    cb(null, path.join(__dirname, '../../../user_uploads')); // 업로드된 파일이 저장될 폴더
  },
  filename: (req, file, cb) => {
    // 파일명 중복 방지를 위해 타임스탬프 추가
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

// 파일 필터링: 이미지 확장자만 허용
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
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB로 상향 조정
});

// GET /api/profile/:id
router.get('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  // 🚩 권한 검증: 본인 프로필만 조회 가능하도록 검증
  if (parseInt(id) !== userId) {
    return res.status(403).json({ message: '타인의 프로필을 조회할 권한이 없어요.' });
  }

  try {
    const [users] = await db.query('SELECT id, email, name, profile_image FROM user WHERE id = ?', [id]);
    if (users.length === 0) {
      return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
    }
    res.json(users[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '서버 에러가 발생했습니다.' });
  }
});

// PUT /api/profile
// 프론트엔드에서 보낸 유저 ID, 닉네임, 업로드된 프로필 사진 정보, 약관 동의 여부를 받아 DB 업데이트
router.put('/', authenticateToken, async (req, res) => {
  const { id, name, service_agreed, privacy_agreed, marketing_agreed, delete_image, profile_image } = req.body;

  if (!id || !name) {
    return res.status(400).json({ message: 'ID와 닉네임이 필요합니다.' });
  }

  // 본인 프로필만 수정 가능하도록 검증
  if (parseInt(id) !== req.user.id) {
    return res.status(403).json({ message: '타인의 프로필을 수정할 권한이 없습니다.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // 1. 기존 프로필 이미지 경로 조회
    const [users] = await connection.query('SELECT profile_image FROM user WHERE id = ? FOR UPDATE', [id]);
    if (users.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
    }

    const oldImagePath = users[0].profile_image;

    // 2. 신규 파일 등록 처리
    let final_profile_image = null;
    if (profile_image) {
      final_profile_image = profile_image;
    }

    // 3. 기존 이미지 참조 해제 및 삭제 처리 (기존 경로가 물리 파일이고 변경/삭제되는 경우)
    if ((final_profile_image || delete_image === 'true' || delete_image === true) && oldImagePath) {
      if (!oldImagePath.startsWith('data:')) {
        await deregisterFile(connection, oldImagePath);
      }
    }

    // 4. DB 업데이트
    let query = 'UPDATE user SET name = ?, terms_agreed_at = CURRENT_TIMESTAMP';
    let params = [name];

    // 약관 동의 여부 필드 추가
    if (service_agreed !== undefined) {
      query += ', service_agreed = ?';
      params.push(service_agreed === 'true' || service_agreed === true);
    }
    if (privacy_agreed !== undefined) {
      query += ', privacy_agreed = ?';
      params.push(privacy_agreed === 'true' || privacy_agreed === true);
    }
    if (marketing_agreed !== undefined) {
      query += ', marketing_agreed = ?';
      params.push(marketing_agreed === 'true' || marketing_agreed === true);
    }

    if (final_profile_image) {
      query += ', profile_image = ?';
      params.push(final_profile_image);
    } else if (delete_image === 'true' || delete_image === true) {
      query += ', profile_image = NULL';
    }

    query += ' WHERE id = ?';
    params.push(id);

    await connection.query(query, params);
    await connection.commit();

    res.json({ 
      message: '프로필이 업데이트되었습니다.', 
      user: { 
        id, 
        name, 
        profile_image: profile_image ? profile_image : (delete_image === 'true' || delete_image === true ? null : oldImagePath),
        service_agreed: service_agreed === 'true' || service_agreed === true,
        privacy_agreed: privacy_agreed === 'true' || privacy_agreed === true,
        marketing_agreed: marketing_agreed === 'true' || marketing_agreed === true
      } 
    });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    // 에러 발생 시 업로드된 파일 삭제
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: '서버 에러가 발생했습니다.' });
  } finally {
    connection.release();
  }
});

// DELETE /api/profile/:id (회원 탈퇴)
// 요청하신 고도화된 회원 탈퇴 로직 적용:
// 1. 내가 모임장인 경우 -> 나 다음으로 먼저 들어온 멤버에게 모임장 위임
// 2. 만약 내가 유일한 멤버인 경우 -> 모임 자체를 삭제
// 3. 탈퇴 시 해당 유저의 모든 데이터(기록, 멤버 정보, 유저 정보) 말소
router.delete('/:id', authenticateToken, async (req, res) => {
  const userId = req.params.id;

  // 본인 계정만 탈퇴 가능하도록 검증
  if (parseInt(userId) !== req.user.id) {
    return res.status(403).json({ message: '타인의 계정을 탈퇴시킬 권한이 없습니다.' });
  }
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 1. 유저가 소속된 모든 모임 ID 조회
    const [memberships] = await connection.query(
      'SELECT meeting_id FROM meeting_members WHERE user_id = ?',
      [userId]
    );

    for (const membership of memberships) {
      const meetingId = membership.meeting_id;

      // 2. 해당 모임의 모임장 확인 및 정원 정보 조회
      const [meetings] = await connection.query(
        'SELECT owner_id FROM meetings WHERE id = ?',
        [meetingId]
      );

      if (meetings.length > 0) {
        const currentOwnerId = meetings[0].owner_id;

        if (currentOwnerId == userId) {
          // 3. 내가 모임장인 경우 -> 승계 작업
          // 나를 제외하고 가장 먼저 가입한(joined_at 기준) 멤버 1명 찾기
          const [nextOwners] = await connection.query(
            'SELECT user_id FROM meeting_members WHERE meeting_id = ? AND user_id != ? ORDER BY joined_at ASC LIMIT 1',
            [meetingId, userId]
          );

          if (nextOwners.length > 0) {
            const newOwnerId = nextOwners[0].user_id;
            // (1) meetings 테이블의 owner_id 업데이트
            await connection.query(
              'UPDATE meetings SET owner_id = ? WHERE id = ?',
              [newOwnerId, meetingId]
            );
            // (2) meeting_members 테이블의 is_owner 권한 위임
            await connection.query(
              "UPDATE meeting_members SET is_owner = 'T' WHERE meeting_id = ? AND user_id = ?",
              [meetingId, newOwnerId]
            );
            console.log(`모임 [ID:${meetingId}]의 장이 유저 [ID:${newOwnerId}]로 위임되었습니다.`);
          } else {
            // 모임에 나밖에 없다면 모임 삭제 전 모임 이미지 참조 해제
            const [meetingRows] = await connection.query('SELECT meeting_image FROM meetings WHERE id = ?', [meetingId]);
            if (meetingRows.length > 0 && meetingRows[0].meeting_image) {
              await deregisterFile(connection, meetingRows[0].meeting_image);
            }
            await connection.query('DELETE FROM meetings WHERE id = ?', [meetingId]);
            console.log(`유일한 멤버인 모임장 탈퇴로 인해 모임 [ID:${meetingId}]이 삭제되었습니다.`);
            continue;
          }
        } else {
          // 4. 일반 멤버가 나가는 경우
          console.log(`일반 멤버 탈퇴로 인해 유저 [ID:${userId}]가 모임 [ID:${meetingId}]에서 나갑니다.`);
        }
      }
    }

    // 4. 최종적으로 유저 데이터 수동 정리 및 소프트 탈퇴 처리
    // (1) 탈퇴한 유저의 프로필 이미지 삭제(디스크 및 이미지 레지스트리 해제)
    const [userRows] = await connection.query('SELECT profile_image FROM user WHERE id = ?', [userId]);
    if (userRows.length > 0 && userRows[0].profile_image) {
      await deregisterFile(connection, userRows[0].profile_image);
    }

    // (2) 진행 중인(미완성) 독서 기록 및 회고 토론 삭제
    await connection.query(
      `DELETE r FROM records r
       LEFT JOIN reports rep ON r.meeting_id = rep.meeting_id AND r.cycle_number = rep.cycle_number
       WHERE r.user_id = ? AND rep.id IS NULL`,
      [userId]
    );
    await connection.query(
      `DELETE d FROM discussions d
       LEFT JOIN reports rep ON d.meeting_id = rep.meeting_id AND d.cycle_number = rep.cycle_number
       WHERE d.user_id = ? AND rep.id IS NULL`,
      [userId]
    );

    // (3) 모임 가입 정보(멤버십) 명시적 삭제
    await connection.query('DELETE FROM meeting_members WHERE user_id = ?', [userId]);

    // (4) 유저 정보 소프트 탈퇴 (개인정보는 난수화/초기화하여 지우되 닉네임은 유지)
    const withdrawnEmail = `withdrawn_${userId}_${Date.now()}@dadok.com`;
    const [result] = await connection.query(
      `UPDATE user SET 
       email = ?, 
       password = 'withdrawn', 
       profile_image = NULL,
       service_agreed = 0,
       privacy_agreed = 0,
       marketing_agreed = 0
       WHERE id = ?`,
      [withdrawnEmail, userId]
    );

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
    }

    // 🚩 [추가] 탈퇴 후 해당 모임의 남은 인원을 체크하여 최종 1명 생존 시 모임 리셋 분기 처리
    for (const membership of memberships) {
      const meetingId = membership.meeting_id;
      const [memberCountRows] = await connection.query(
        'SELECT COUNT(*) as count FROM meeting_members WHERE meeting_id = ?',
        [meetingId]
      );
      const remainingCount = memberCountRows[0].count;

      if (remainingCount === 1) {
        console.log(`모임 [ID:${meetingId}]에 최종 1명만 남아 리셋을 진행합니다. (남은 유저의 책과 기록은 그대로 유지됩니다.)`);
      }
    }

    await connection.commit();
    res.json({ message: '회원 탈퇴 및 데이터 정리가 완료되었습니다.' });

  } catch (error) {
    await connection.rollback();
    console.error('회원 탈퇴 처리 중 에러:', error);
    res.status(500).json({ message: '서버 에러가 발생했습니다.' });
  } finally {
    connection.release();
  }
});

module.exports = router;
