module.exports = (err, req, res, next) => {
  console.error(err.stack);
  
  const status = err.status || 500;
  const isDev = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;

  // 🚩 정보 노출(Information Disclosure) 취약점 방지:
  // 500 에러 발생 시 시스템 상세 정보(DB 쿼리 에러, 파일 경로 등)가 외부에 누출되지 않도록 제어합니다.
  res.status(status).json({
    message: status === 500 
      ? '서버 에러가 발생했습니다.' 
      : (err.message || '요청 처리에 실패했습니다.'),
    error: isDev ? (err.message || 'Internal Server Error') : 'Internal Server Error'
  });
};
