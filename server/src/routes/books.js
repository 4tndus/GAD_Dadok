const express = require('express');
const router = express.Router();
const axios = require('axios');
const db = require('../config/db');
const authenticateToken = require('../middlewares/auth');

// 💡 [추가된 기능] 책 제목이나 저자로 검색하는 API (GET /api/books/search)
router.get('/search', async (req, res) => {
  try {
    const { keyword } = req.query; 
    const TTBKEY = process.env.ALADDIN_TTB_KEY; 

    if (!TTBKEY) {
      console.error('ALADDIN_TTB_KEY가 설정되지 않았습니다.');
      return res.status(500).json({ message: '서버 API 키 설정 오류' });
    }

    if (!keyword) {
      return res.status(400).json({ message: '검색어를 입력해주세요.' });
    }

    const response = await axios.get('http://www.aladin.co.kr/ttb/api/ItemSearch.aspx', {
      params: {
        ttbkey: TTBKEY,
        Query: keyword,
        QueryType: 'Keyword', // 1. 다시 Keyword로 변경 (저자 검색 지원)
        MaxResults: 50,     
        start: 1,
        SearchTarget: 'Book',
        output: 'js',
        Version: '20131101',
        Cover: 'Big',
        Sort: 'SalesPoint'  
      }
    });

    let data = response.data;
    
    // 알라딘 API 응답 처리
    if (typeof data === 'string') {
      try {
        data = JSON.parse(data.trim().replace(/;$/, ''));
      } catch (e) {
        if (data.includes('<?xml')) {
          console.error('알라딘 API XML 에러:', data);
          return res.status(400).json({ success: false, message: '알라딘 API 인증 오류' });
        }
        console.error('서버 데이터 파싱 에러:', e.message);
        return res.status(500).json({ success: false, message: '데이터 형식 오류가 발생했습니다.' });
      }
    }

    if (!data || !data.item) {
      return res.json({ success: true, data: [] });
    }

    // 3. 재정렬 로직 (Custom Ranking) 및 제목 세척
    const processedBooks = data.item.map(book => {
      let title = (book.title || '').replace(/<[^>]*>?/gm, ''); // HTML 태그 우선 제거

      // 🧼 [정제 규칙 1] 마케팅 태그 제거: [], <>, 【】 및 그 안의 텍스트
      title = title.replace(/\[.*?\]|<.*?>|【.*?】/g, '');

      // 🧼 [정제 규칙 2] 이벤트 키워드 제거: 제 N회 수상작, N만부 기념 등
      title = title.replace(/제\s*\d+\s*회\s*.*?수상작?|\d+만\s*부\s*기념|베스트셀러/g, '');

      // 🧼 [정제 규칙 3] 도서 형태(괄호) 제거: (양장, 개정, 에디션, 특별판, 한정 등 포함 시)
      const formPattern = /\s*\([^()]*?(양장|반양장|개정|에디션|특별|한정|판|세트|전|집|권|책|원서|부|리커버)[^()]*?\)/g;
      title = title.replace(formPattern, '');

      // 🧼 [정제 규칙 4] 부제 분리: 하이픈(-) 앞의 텍스트만 남김
      if (title.includes('-')) {
        title = title.split('-')[0];
      }

      // 🧼 [정제 규칙 5] 최종 정리: 다중 공백 단일화 및 trim
      title = title.replace(/\s+/g, ' ').trim();
      // 제목 끝에 남은 특수문자(., : 등) 정리
      title = title.replace(/[:.,]$/, '').trim();

      return {
        title: title,          
        author: (book.author || '').replace(/<[^>]*>?/gm, '').replace(/\s*\(.*?\)/g, ''),        
        publisher: book.publisher,  
        cover: book.cover,          
        isbn: book.isbn13 || book.isbn          
      };
    });

    const searchKeyword = keyword.toLowerCase().trim();

    processedBooks.sort((a, b) => {
      const titleA = a.title.toLowerCase().trim();
      const titleB = b.title.toLowerCase().trim();
      const authorA = a.author.toLowerCase().trim();
      const authorB = b.author.toLowerCase().trim();

      // 우선순위 1: 제목 완벽 일치
      const isTitleExactA = titleA === searchKeyword;
      const isTitleExactB = titleB === searchKeyword;
      if (isTitleExactA && !isTitleExactB) return -1;
      if (!isTitleExactA && isTitleExactB) return 1;

      // 우선순위 2: 저자 완벽 일치 (예: '한강' 검색 시 저자가 한강인 도서 우선)
      const isAuthorExactA = authorA === searchKeyword;
      const isAuthorExactB = authorB === searchKeyword;
      if (isAuthorExactA && !isAuthorExactB) return -1;
      if (!isAuthorExactA && isAuthorExactB) return 1;

      // 우선순위 3: 제목이 검색어로 시작
      const startsWithA = titleA.startsWith(searchKeyword);
      const startsWithB = titleB.startsWith(searchKeyword);
      if (startsWithA && !startsWithB) return -1;
      if (!startsWithA && startsWithB) return 1;

      // 나머지는 알라딘이 준 순서(SalesPoint) 유지
      return 0;
    });

    // 최종 30개 반환
    res.json({ success: true, data: processedBooks.slice(0, 30) });

  } catch (error) {
    console.error('도서 검색 에러:', error.message);
    res.status(500).json({ message: '도서 검색 중 서버 에러가 발생했습니다.' });
  }
});

// 📌 책을 최종 등록하고 모임에 추가하는 API (POST /api/books)
router.post('/', authenticateToken, async (req, res) => {
  const { meeting_id, user_id, book } = req.body;
  // book 객체: { isbn, title, author, cover, publisher }

  if (!meeting_id || !user_id || !book || !book.isbn) {
    return res.status(400).json({ message: '필수 정보가 누락되었습니다.' });
  }

  // 🚩 권한 검증: 본인의 책 정보만 등록/수정할 수 있도록 검증
  if (parseInt(user_id) !== req.user.id) {
    return res.status(403).json({ message: '타인의 독서 정보를 수정할 권한이 없어요.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // 🚩 권한 검증: 요청자가 모임의 멤버인지 확인
    const [membership] = await connection.query(
      'SELECT 1 FROM meeting_members WHERE meeting_id = ? AND user_id = ?',
      [meeting_id, user_id]
    );

    if (membership.length === 0) {
      await connection.rollback();
      return res.status(403).json({ message: '가입하지 않은 모임에는 도서를 등록할 수 없어요.' });
    }

    // 1. books 테이블에 책 정보 저장 (이미 있으면 무시, 또는 id를 가져오기 위함)
    const [bookResult] = await connection.query(
      'INSERT INTO books (isbn, title, author, cover_image) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE title = title',
      [book.isbn, book.title, book.author, book.cover]
    );

    let bookId;
    if (bookResult.insertId) {
      bookId = bookResult.insertId;
    } else {
      const [rows] = await connection.query('SELECT id FROM books WHERE isbn = ?', [book.isbn]);
      bookId = rows[0].id;
    }

    // 2. ★ 중요: meetings가 아닌 meeting_members를 업데이트!
    // 해당 모임(meeting_id)에 속한 특정 유저(user_id)의 책으로 등록함
    await connection.query(
      'UPDATE meeting_members SET book_id = ? WHERE meeting_id = ? AND user_id = ?',
      [bookId, meeting_id, user_id]
    );

    // 모임 상태가 'FINISHED'라면 다시 'RECORDING'으로 되돌려 독서 및 기록을 시작할 수 있게 함
    const [meetingRows] = await connection.query(
      'SELECT status FROM meetings WHERE id = ?',
      [meeting_id]
    );
    if (meetingRows.length > 0 && meetingRows[0].status === 'FINISHED') {
      await connection.query(
        "UPDATE meetings SET status = 'RECORDING' WHERE id = ?",
        [meeting_id]
      );
    }

    await connection.commit();
    res.status(200).json({ message: '내 책이 성공적으로 등록되었습니다.' });

  } catch (error) {
    await connection.rollback();
    console.error('책 등록 에러:', error);
    res.status(500).json({ message: '책 등록 중 서버 에러가 발생했습니다.' });
  } finally {
    connection.release();
  }
});

module.exports = router;
