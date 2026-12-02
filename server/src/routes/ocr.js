const express = require('express');
const router = express.Router();
const authenticateToken = require('../middlewares/auth');

// POST /api/ocr
// 클로바 OCR API를 호출하여 이미지에서 텍스트 추출
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { imageBase64, format } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: '이미지 데이터가 없습니다.' });
    }

    const apiUrl = process.env.CLOVA_OCR_API_URL;
    const secretKey = process.env.CLOVA_OCR_SECRET_KEY;

    if (!apiUrl || !secretKey) {
      return res.status(500).json({ error: 'OCR API 설정이 구성되지 않았습니다.' });
    }

    const ocrRequest = {
      images: [
        {
          format: format || 'jpg',
          name: 'record_image',
          data: imageBase64.split(',')[1] || imageBase64 // data:image/jpeg;base64, 부분 제거
        }
      ],
      requestId: `req-${Date.now()}`,
      version: 'V2',
      timestamp: Date.now()
    };

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-OCR-SECRET': secretKey
      },
      body: JSON.stringify(ocrRequest)
    });

    const result = await response.json();

    if (!response.ok) {
      console.error('Clova OCR Error Response:', result);
      return res.status(response.status).json({ error: result.error || 'OCR 인식 중 오류가 발생했습니다.' });
    }

    if (!result.images || !result.images[0] || !result.images[0].fields) {
      console.error('Unexpected OCR result format:', result);
      return res.status(500).json({ error: 'OCR 인식 결과 형식이 올바르지 않습니다.' });
    }

    // 추출된 텍스트 합치기
    const extractedText = result.images[0].fields
      .map(field => field.inferText)
      .join(' ');

    res.json({ text: extractedText });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
