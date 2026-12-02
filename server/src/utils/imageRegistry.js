const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * 파일의 SHA-256 해시값을 구합니다.
 * @param {string} filePath 
 * @returns {Promise<string>}
 */
function getFileHash(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', data => hash.update(data));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', err => reject(err));
  });
}

/**
 * 업로드된 파일을 image_registry 테이블에 등록하고, 중복 여부를 감지하여 처리합니다.
 * @param {object} connection DB Connection (트랜잭션 세션용)
 * @param {object} file Multer가 제공하는 req.file 객체
 * @returns {Promise<string>} 최종 저장 또는 재사용할 파일의 DB 경로 (예: '/uploads/파일명')
 */
async function registerFile(connection, file) {
  if (!file) return null;

  const currentPath = file.path; // 파일이 물리적으로 저장된 경로
  const hash = await getFileHash(currentPath);

  // DB에 동일 해시를 가진 파일이 있는지 검색
  const [rows] = await connection.query(
    'SELECT file_path, ref_count FROM image_registry WHERE file_hash = ? FOR UPDATE',
    [hash]
  );

  if (rows.length > 0) {
    // 중복 파일 존재: 방금 업로드된 물리 파일 제거
    if (fs.existsSync(currentPath)) {
      fs.unlinkSync(currentPath);
    }
    // 기존 파일의 참조 카운트 1 증가
    const existingPath = rows[0].file_path;
    await connection.query(
      'UPDATE image_registry SET ref_count = ref_count + 1 WHERE file_hash = ?',
      [hash]
    );
    console.log(`[ImageRegistry] Duplicate found. Reusing: ${existingPath}. New ref_count: ${rows[0].ref_count + 1}`);
    return existingPath;
  } else {
    // 중복 파일 없음: DB 등록 후 신규 저장 경로 반환
    const dbPath = `/uploads/${file.filename}`;
    await connection.query(
      'INSERT INTO image_registry (file_hash, file_path, ref_count) VALUES (?, ?, ?)',
      [hash, dbPath, 1]
    );
    console.log(`[ImageRegistry] New file registered: ${dbPath}`);
    return dbPath;
  }
}

/**
 * 특정 파일 경로에 대해 참조 카운트를 1 차감하고, 참조가 0이 되면 물리 디스크에서 삭제합니다.
 * @param {object} connection DB Connection (트랜잭션 세션용)
 * @param {string} dbPath DB에 저장된 파일 경로 (예: '/uploads/파일명.png')
 */
async function deregisterFile(connection, dbPath) {
  if (!dbPath || dbPath.startsWith('data:')) return;

  // DB에서 해당 파일의 현재 참조 카운트 조회
  const [rows] = await connection.query(
    'SELECT file_hash, ref_count FROM image_registry WHERE file_path = ? FOR UPDATE',
    [dbPath]
  );

  if (rows.length === 0) {
    // 만약 image_registry에 없는 경로라면 (예: 이전에 수동 업로드한 더미 파일 등)
    // 안전 장치로 파일이 존재할 시 바로 지움
    const fullPath = path.join(__dirname, '../../../user_uploads', path.basename(dbPath));
    if (fs.existsSync(fullPath)) {
      fs.unlink(fullPath, (err) => {
        if (err) console.error('[ImageRegistry] Direct unlink failed:', err);
      });
    }
    return;
  }

  const { file_hash, ref_count } = rows[0];

  if (ref_count <= 1) {
    // 참조하는 곳이 더 이상 없으므로 DB 및 물리 파일 삭제
    await connection.query('DELETE FROM image_registry WHERE file_hash = ?', [file_hash]);

    const fullPath = path.join(__dirname, '../../../user_uploads', path.basename(dbPath));
    if (fs.existsSync(fullPath)) {
      fs.unlink(fullPath, (err) => {
        if (err) {
          console.error(`[ImageRegistry] File delete failed: ${fullPath}`, err);
        } else {
          console.log(`[ImageRegistry] Unlinked unreferenced file: ${fullPath}`);
        }
      });
    }
  } else {
    // 참조 카운트 1 감소
    await connection.query(
      'UPDATE image_registry SET ref_count = ref_count - 1 WHERE file_hash = ?',
      [file_hash]
    );
    console.log(`[ImageRegistry] Decremented ref_count for ${dbPath}. Remaining: ${ref_count - 1}`);
  }
}

module.exports = {
  getFileHash,
  registerFile,
  deregisterFile
};
