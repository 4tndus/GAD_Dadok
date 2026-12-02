const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middlewares/auth');

// GET /api/records/:meetingId
// 특정 모임의 모든 독서 기록(코멘트) 조회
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
      return res.status(403).json({ message: '해당 모임의 멤버만 기록을 조회할 수 있어요.' });
    }
    
    // 0. 현재 모임의 사이클 회차 계산 (reports 테이블 기준)
    const [countRows] = await db.query(
      'SELECT COUNT(*) as cnt FROM reports WHERE meeting_id = ?', 
      [meetingId]
    );
    const currentCycle = countRows[0].cnt + 1;

    const [rows] = await db.query(
      `SELECT r.*, u.name as user_name, u.profile_image, b.title as book_title
       FROM records r 
       JOIN user u ON r.user_id = u.id 
       LEFT JOIN books b ON r.book_id = b.id
       WHERE r.meeting_id = ? AND r.cycle_number = ?
       ORDER BY r.created_at DESC`,
      [meetingId, currentCycle]
    );

    res.json(rows);
  } catch (error) {
    next(error);
  }
});

// POST /api/records
// 새로운 독서 기록(코멘트) 작성
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { 
      meeting_id, 
      user_id, 
      book_id, 
      passage, 
      comment_text, 
      input_type 
    } = req.body;

    // 필수 필드 검증
    if (!meeting_id || !user_id || !book_id || !comment_text || !input_type) {
      return res.status(400).json({ 
        error: '필수 필드가 누락되었습니다. (meeting_id, user_id, book_id, comment_text, input_type)' 
      });
    }

    // 🚩 권한 검증: 본인 ID로만 기록을 작성할 수 있게 검증
    if (parseInt(user_id) !== req.user.id) {
      return res.status(403).json({ message: '타인의 계정으로 기록을 남길 수 없어요.' });
    }

    // 🚩 권한 검증: 요청자가 모임의 멤버인지 확인
    const [membership] = await db.query(
      'SELECT 1 FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
      [meeting_id, user_id]
    );

    if (membership.length === 0) {
      return res.status(403).json({ message: '가입하지 않은 모임에는 기록을 남길 수 없어요.' });
    }

    // 0. 모임의 현재 상태 확인 (회고 진행 중인지 체크)
    const [meetingRows] = await db.query(
      'SELECT status FROM meetings WHERE id = ?',
      [meeting_id]
    );
    if (meetingRows.length > 0 && meetingRows[0].status !== 'RECORDING') {
      return res.status(403).json({
        error: '회고가 시작되어 새로운 기록을 남길 수 없어요.'
      });
    }

    // 0. 현재 모임의 사이클 회차 계산 (reports 테이블 기준)
    const [countRows] = await db.query(
      'SELECT COUNT(*) as cnt FROM reports WHERE meeting_id = ?', 
      [meeting_id]
    );
    const currentCycle = countRows[0].cnt + 1;

    const [result] = await db.query(
      `INSERT INTO records (meeting_id, cycle_number, user_id, book_id, passage, comment_text, input_type) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [meeting_id, currentCycle, user_id, book_id, passage || null, comment_text, input_type]
    );

    console.log('Record inserted successfully, ID:', result.insertId);

    res.status(201).json({ 
      message: '독서 기록이 성공적으로 등록되었습니다.',
      recordId: result.insertId 
    });
  } catch (error) {
    console.error('Error during record registration:', error);
    next(error);
  }
});

// PUT /api/records/:recordId
// 독서 기록(코멘트) 수정
router.put('/:recordId', authenticateToken, async (req, res, next) => {
  try {
    const { recordId } = req.params;
    const { comment_text, passage } = req.body;

    if (!comment_text) {
      return res.status(400).json({ error: '수정할 코멘트 내용이 없습니다.' });
    }

    // 0. 해당 기록의 존재 여부 및 작성자 권한 확인
    const [recordRows] = await db.query(
      'SELECT user_id, meeting_id FROM records WHERE id = ?',
      [recordId]
    );
    if (recordRows.length === 0) {
      return res.status(404).json({ error: '해당 기록을 찾을 수 없습니다.' });
    }

    const writerId = recordRows[0].user_id;
    if (writerId !== req.user.id) {
      return res.status(403).json({ message: '본인이 작성한 기록만 수정할 수 있어요.' });
    }

    const meetingId = recordRows[0].meeting_id;
    const [meetingRows] = await db.query(
      'SELECT status FROM meetings WHERE id = ?',
      [meetingId]
    );
    if (meetingRows.length > 0 && meetingRows[0].status !== 'RECORDING') {
      return res.status(403).json({
        error: '회고가 시작되어 기록을 수정할 수 없어요.'
      });
    }

    const [result] = await db.query(
      'UPDATE records SET comment_text = ?, passage = ? WHERE id = ?',
      [comment_text, passage || null, recordId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '해당 기록을 찾을 수 없습니다.' });
    }

    res.json({ message: '독서 기록이 수정되었습니다.' });
  } catch (error) {
    console.error('Error updating record:', error);
    next(error);
  }
});

// DELETE /api/records/:recordId
// 독서 기록(코멘트) 삭제
router.delete('/:recordId', authenticateToken, async (req, res, next) => {
  try {
    const { recordId } = req.params;

    // 1. 해당 기록이 존재하는지 및 작성자 권한 확인
    const [record] = await db.query('SELECT user_id, meeting_id FROM records WHERE id = ?', [recordId]);
    if (record.length === 0) {
      return res.status(404).json({ error: '해당 기록을 찾을 수 없습니다.' });
    }

    // 1.1 모임 상태 확인 (삭제 차단용)
    const meetingId = record[0].meeting_id;
    const [meetingRows] = await db.query(
      'SELECT status FROM meetings WHERE id = ?',
      [meetingId]
    );
    if (meetingRows.length > 0 && meetingRows[0].status !== 'RECORDING') {
      return res.status(403).json({
        error: '회고가 시작되어 기록을 삭제할 수 없어요.'
      });
    }

    const writerId = record[0].user_id;
    if (writerId !== req.user.id) {
      return res.status(403).json({ message: '본인이 작성한 기록만 삭제할 수 있어요.' });
    }

    // 2. 기록 삭제
    const [result] = await db.query('DELETE FROM records WHERE id = ?', [recordId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '해당 기록을 찾을 수 없습니다.' });
    }

    res.json({ message: '독서 기록이 삭제되었습니다.' });
  } catch (error) {
    console.error('Error deleting record:', error);
    next(error);
  }
});

module.exports = router;
