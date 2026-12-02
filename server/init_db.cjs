const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
require('dotenv').config();

async function init() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    });

    console.log('MySQL 연결 성공');

    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\`;`);
    console.log(`데이터베이스 '${process.env.DB_NAME}' 생성 또는 이미 존재함`);

    await connection.query(`USE \`${process.env.DB_NAME}\`;`);

    const createUsersTable = `
      CREATE TABLE IF NOT EXISTS user (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        name VARCHAR(100), 
        password VARCHAR(255) NOT NULL,
        profile_image LONGTEXT,
        service_agreed BOOLEAN DEFAULT FALSE,
        privacy_agreed BOOLEAN DEFAULT FALSE,
        marketing_agreed BOOLEAN DEFAULT FALSE,
        terms_agreed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `;
    await connection.query(createUsersTable);
    console.log("'user' 테이블 생성 또는 이미 존재함");

    const createMeetingsTable = `
      CREATE TABLE IF NOT EXISTS meetings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        meeting_name VARCHAR(255) NOT NULL,
        max_participants INT NOT NULL,
        meeting_image LONGTEXT,
        invite_code VARCHAR(5) UNIQUE,
        owner_id INT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'RECORDING',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (owner_id) REFERENCES user(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `;
    await connection.query(createMeetingsTable);
    console.log("'meetings' 테이블 생성 또는 이미 존재함");

    const createBooksTable = `
      CREATE TABLE IF NOT EXISTS books (
        id INT AUTO_INCREMENT PRIMARY KEY,
        isbn VARCHAR(20) UNIQUE,
        title VARCHAR(255) NOT NULL,
        author VARCHAR(255),
        cover_image VARCHAR(255)
      ) ENGINE=InnoDB;
    `;
    await connection.query(createBooksTable);
    console.log("'books' 테이블 생성 또는 이미 존재함");

    const createMeetingMembersTable = `
      CREATE TABLE IF NOT EXISTS meeting_members (
        id INT AUTO_INCREMENT PRIMARY KEY,
        meeting_id INT NOT NULL,
        user_id INT NOT NULL,
        is_owner VARCHAR(1) NOT NULL DEFAULT 'F',
        book_id INT,
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE,
        FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE SET NULL,
        UNIQUE KEY unique_member (meeting_id, user_id)
      ) ENGINE=InnoDB;
    `;
    await connection.query(createMeetingMembersTable);
    console.log("'meeting_members' 테이블 생성 또는 이미 존재함");

    const createRecordsTable = `
      CREATE TABLE IF NOT EXISTS records (
        id INT AUTO_INCREMENT PRIMARY KEY,
        meeting_id INT NOT NULL,
        cycle_number INT NOT NULL,
        user_id INT NOT NULL,
        book_id INT,
        passage TEXT,
        comment_text TEXT NOT NULL,
        input_type ENUM('direct', 'photo') NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE,
        FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `;
    await connection.query(createRecordsTable);
    console.log("'records' 테이블 생성 또는 이미 존재함");

    const createDiscussionsTable = `
      CREATE TABLE IF NOT EXISTS discussions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        meeting_id INT NOT NULL,
        cycle_number INT NOT NULL,
        user_id INT NOT NULL,
        question TEXT,
        transcribe_id VARCHAR(255),
        content TEXT,
        status VARCHAR(50) DEFAULT 'processing',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `;
    await connection.query(createDiscussionsTable);
    console.log("'discussions' 테이블 생성 또는 이미 존재함");

    const createReportsTable = `
      CREATE TABLE IF NOT EXISTS reports (
        id INT AUTO_INCREMENT PRIMARY KEY,
        meeting_id INT NOT NULL,
        cycle_number INT NOT NULL,
        keywords VARCHAR(500) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `;
    await connection.query(createReportsTable);
    console.log("'reports' 테이블 초기화 스크립트 등록 완료");

    const createReportSectionsTable = `
      CREATE TABLE IF NOT EXISTS report_sections (
        id INT AUTO_INCREMENT PRIMARY KEY,
        report_id INT NOT NULL,
        book_id INT,
        question TEXT NOT NULL,
        summary TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
        FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `;
    await connection.query(createReportSectionsTable);
    console.log("'report_sections' 테이블 초기화 스크립트 등록 완료");

    const createQuestionsTable = `
      CREATE TABLE IF NOT EXISTS questions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        meeting_id INT NOT NULL,
        cycle_number INT NOT NULL,
        book_id INT,
        question TEXT NOT NULL,
        context TEXT,
        passage TEXT,
        participants VARCHAR(500) NOT NULL,
        is_checked BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE,
        FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `;
    await connection.query(createQuestionsTable);
    console.log("'questions' 테이블 생성 또는 이미 존재함");

    // 샘플 데이터 삽입
    const [users] = await connection.query('SELECT COUNT(*) as count FROM user');
    if (users[0].count === 0) {
      console.log('샘플 사용자 데이터 삽입 중...');
      const hashedPassword = await bcrypt.hash('password123', 10);
      await connection.query(
        'INSERT INTO user (email, name, password) VALUES (?, ?, ?), (?, ?, ?)',
        [
          'test1@example.com', '홍길동', hashedPassword,
          'test2@example.com', '김철수', hashedPassword
        ]
      );
      console.log('샘플 사용자 데이터 삽입 완료');
    }

    const [booksCount] = await connection.query('SELECT COUNT(*) as count FROM books');
    if (booksCount[0].count === 0) {
      console.log('샘플 도서 데이터 삽입 중...');
      await connection.query(
        'INSERT INTO books (isbn, title, author) VALUES (?, ?, ?), (?, ?, ?)',
        ['9791191043297', '데미안', '헤르만 헤세', '9788932917245', '어린왕자', '생텍쥐페리']
      );
      console.log('샘플 도서 데이터 삽입 완료');
    }

    // ✅ 여기만 추가된 부분 - meetings 샘플 데이터
    const [meetingsCount] = await connection.query('SELECT COUNT(*) as count FROM meetings');
    if (meetingsCount[0].count === 0) {
      console.log('샘플 모임 데이터 삽입 중...');
      const [userRows] = await connection.query('SELECT id FROM user LIMIT 1');
      if (userRows.length > 0) {
        await connection.query(
          'INSERT INTO meetings (meeting_name, max_participants, invite_code, owner_id) VALUES (?, ?, ?, ?)',
          ['테스트모임', 5, 'TEST1', userRows[0].id]
        );
        console.log('샘플 모임 데이터 삽입 완료');
      }
    }

    const [records] = await connection.query('SELECT COUNT(*) as count FROM records');
    if (records[0].count === 0) {
      console.log('샘플 기록 데이터 삽입 중...');
      const [userRows] = await connection.query('SELECT id FROM user LIMIT 2');
      const [bookRows] = await connection.query('SELECT id FROM books LIMIT 2');
      if (userRows.length > 0 && bookRows.length > 0) {
        await connection.query(
          'INSERT INTO records (meeting_id, cycle_number, user_id, book_id, passage, comment_text, input_type) VALUES (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?)',
          [
            1, 1, userRows[0].id, bookRows[0].id, '새는 알을 깨고 나온다.', '인상 깊은 구절입니다.', 'direct',
            1, 1, userRows[1].id, bookRows[1].id, '가장 중요한 것은 눈에 보이지 않아.', '마음으로 보아야 해.', 'direct'
          ]
        );
        console.log('샘플 기록 데이터 삽입 완료');
      }
    }

    await connection.end();
    console.log('DB 초기화 및 전체 샘플 데이터 설정 완료!');
  } catch (error) {
    console.error('DB 초기화 중 에러 발생:', error);
    process.exit(1);
  }
}

init();