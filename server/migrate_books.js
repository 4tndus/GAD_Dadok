const mysql = require('mysql2/promise');
require('dotenv').config();

async function migrate() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    console.log('Migration started...');

    // 0. Modify meetings table (add status column if not exists)
    console.log('Modifying meetings table...');
    try {
      await connection.query("ALTER TABLE meetings ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'RECORDING'");
      console.log('Added status column to meetings table successfully.');
    } catch (err) {
      if (err.code === 'ER_DUP_FIELDNAME') {
        console.log('meetings.status column already exists. Skipping...');
      } else {
        throw err;
      }
    }

    // 1. Modify books table
    console.log('Modifying books table...');
    try {
      await connection.query('ALTER TABLE books ADD COLUMN id INT AUTO_INCREMENT PRIMARY KEY FIRST');
      await connection.query('ALTER TABLE books MODIFY isbn VARCHAR(20) UNIQUE');
      console.log('books table modified successfully.');
    } catch (err) {
      if (err.code === 'ER_DUP_FIELDNAME' || err.code === 'ER_MULTIPLE_PRI_KEY') {
        console.log('books table already modified. Skipping...');
      } else {
        throw err;
      }
    }

    // 2. Modify meeting_members
    console.log('Modifying meeting_members table...');
    try {
      await connection.query('ALTER TABLE meeting_members ADD COLUMN book_id INT AFTER user_id');
      await connection.query('UPDATE meeting_members mm JOIN books b ON mm.book_isbn = b.isbn SET mm.book_id = b.id');
      
      const [fkRows] = await connection.query(`
          SELECT CONSTRAINT_NAME 
          FROM information_schema.KEY_COLUMN_USAGE 
          WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'meeting_members' AND COLUMN_NAME = 'book_isbn' AND REFERENCED_TABLE_NAME IS NOT NULL
      `, [process.env.DB_NAME]);
      
      if (fkRows.length > 0) {
          await connection.query('ALTER TABLE meeting_members DROP FOREIGN KEY ' + fkRows[0].CONSTRAINT_NAME);
      }
      
      await connection.query('ALTER TABLE meeting_members DROP COLUMN book_isbn');
      await connection.query('ALTER TABLE meeting_members ADD CONSTRAINT fk_meeting_members_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE SET NULL');
      console.log('meeting_members table modified successfully.');
    } catch (err) {
      if (err.code === 'ER_DUP_FIELDNAME' || err.code === 'ER_BAD_FIELD_ERROR') {
        console.log('meeting_members table already modified. Skipping...');
      } else {
        throw err;
      }
    }

    // 3. Modify records
    console.log('Modifying records table...');
    try {
      await connection.query('ALTER TABLE records ADD COLUMN book_id INT AFTER user_id');
      await connection.query('UPDATE records r JOIN books b ON r.book_title = b.title SET r.book_id = b.id');
      await connection.query('ALTER TABLE records DROP COLUMN book_title');
      await connection.query('ALTER TABLE records ADD CONSTRAINT fk_records_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE');
      console.log('records table modified successfully.');
    } catch (err) {
      if (err.code === 'ER_DUP_FIELDNAME' || err.code === 'ER_BAD_FIELD_ERROR') {
        console.log('records table already modified. Skipping...');
      } else {
        throw err;
      }
    }

    // 4. Modify report_sections
    console.log('Modifying report_sections table...');
    try {
      await connection.query('ALTER TABLE report_sections ADD COLUMN book_id INT AFTER report_id');
      await connection.query('UPDATE report_sections rs JOIN books b ON rs.book_title = b.title SET rs.book_id = b.id');
      await connection.query('ALTER TABLE report_sections DROP COLUMN book_title');
      await connection.query('ALTER TABLE report_sections ADD CONSTRAINT fk_report_sections_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE');
      console.log('report_sections table modified successfully.');
    } catch (err) {
      if (err.code === 'ER_DUP_FIELDNAME' || err.code === 'ER_BAD_FIELD_ERROR') {
        console.log('report_sections table already modified. Skipping...');
      } else {
        throw err;
      }
    }

    // 5. Modify questions
    console.log('Modifying questions table...');
    try {
      await connection.query('ALTER TABLE questions ADD COLUMN book_id INT AFTER meeting_id');
      await connection.query('UPDATE questions q JOIN books b ON q.book_title = b.title SET q.book_id = b.id');
      await connection.query('ALTER TABLE questions DROP COLUMN book_title');
      await connection.query('ALTER TABLE questions ADD CONSTRAINT fk_questions_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE');
      console.log('questions table modified successfully.');
    } catch (err) {
      if (err.code === 'ER_DUP_FIELDNAME' || err.code === 'ER_BAD_FIELD_ERROR') {
        console.log('questions table already modified. Skipping...');
      } else {
        throw err;
      }
    }

    // 6. Modify image columns to LONGTEXT for Base64 support
    console.log('Modifying user and meetings image columns to LONGTEXT...');
    try {
      await connection.query('ALTER TABLE user MODIFY profile_image LONGTEXT');
      await connection.query('ALTER TABLE meetings MODIFY meeting_image LONGTEXT');
      console.log('Image columns modified to LONGTEXT successfully.');
    } catch (err) {
      console.log('Image columns already modified or error occurred. Skipping...');
    }

    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    await connection.end();
  }
}

migrate();
