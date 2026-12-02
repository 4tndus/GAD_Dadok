const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const axios = require('axios');
const jwt = require('jsonwebtoken'); 
const db = require('../config/db');

// JWT 토큰 생성 함수 (dev 버전의 진짜 토큰 엔진 유지)
const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET || 'fallback_secret', 
    { expiresIn: '7d' } 
  );
};

// POST /api/auth/kakao (카카오 로그인)
router.post('/kakao', async (req, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({ message: '인가 코드가 필요합니다.' });
  }

  try {
    // 1. 인가 코드로 카카오 액세스 토큰 요청
    const tokenResponse = await axios.post('https://kauth.kakao.com/oauth/token', null, {
      params: {
        grant_type: 'authorization_code',
        client_id: process.env.KAKAO_REST_API_KEY,
        redirect_uri: process.env.KAKAO_REDIRECT_URI,
        code: code,
      },
      headers: {
        'Content-type': 'application/x-www-form-urlencoded;charset=utf-8',
      },
    });

    const accessToken = tokenResponse.data.access_token;

    // 2. 액세스 토큰으로 사용자 정보 가져오기
    const userResponse = await axios.get('https://kapi.kakao.com/v2/user/me', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-type': 'application/x-www-form-urlencoded;charset=utf-8',
      },
    });

    const email = userResponse.data.kakao_account.email;

    if (!email) {
      return res.status(400).json({ message: '카카오 계정의 이메일 권한이 필요합니다.' });
    }

    // 3. 사용자 존재 여부 확인
    const [existingUsers] = await db.query('SELECT * FROM user WHERE email = ?', [email]);
    
    let user;
    let meeting_id = null;

    if (existingUsers.length > 0) {
      user = existingUsers[0];
      // 참여 중인 모임 ID 가져오기 (가장 최근 모임 하나)
      const [members] = await db.query('SELECT meeting_id FROM meeting_members WHERE user_id = ? ORDER BY id DESC LIMIT 1', [user.id]);
      meeting_id = members.length > 0 ? members[0].meeting_id : null;
    } else {
      const hashedPassword = await bcrypt.hash('kakao_social_login_' + Math.random(), 10);
      const [result] = await db.query(
        'INSERT INTO user (email, password) VALUES (?, ?)',
        [email, hashedPassword]
      );
      user = { 
        id: result.insertId, 
        email, 
        name: null, 
        profile_image: null, // 명시적 추가
        service_agreed: 0 
      };
    }

    // 4. JWT 토큰 발행
    const token = generateToken(user);

    res.status(200).json({ 
      message: '카카오 로그인 성공', 
      user: { 
        id: user.id, 
        email: user.email, 
        name: user.name || null,
        profile_image: user.profile_image || null,
        service_agreed: user.service_agreed,
        meeting_id: meeting_id
      },
      token: token
    });

  } catch (error) {
    console.error('Kakao login error:', error.response ? error.response.data : error.message);
    const statusCode = error.response?.status === 400 ? 400 : 500;
    res.status(statusCode).json({ message: '카카오 로그인 처리 중 에러가 발생했습니다.' });
  }
});

// POST /api/auth/google (구글 로그인)
router.post('/google', async (req, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({ message: '인가 코드가 필요합니다.' });
  }

  try {
    // 1. 인가 코드로 구글 액세스 토큰 요청
    const tokenResponse = await axios.post('https://oauth2.googleapis.com/token', {
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: process.env.GOOGLE_REDIRECT_URI,
      grant_type: 'authorization_code',
    });

    const accessToken = tokenResponse.data.access_token;

    // 2. 액세스 토큰으로 사용자 정보 가져오기
    const userResponse = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const email = userResponse.data.email;

    if (!email) {
      return res.status(400).json({ message: '구글 계정의 이메일 정보가 필요합니다.' });
    }

    // 3. 사용자 존재 여부 확인
    const [existingUsers] = await db.query('SELECT * FROM user WHERE email = ?', [email]);
    
    let user;
    let meeting_id = null;

    if (existingUsers.length > 0) {
      user = existingUsers[0];
      // 참여 중인 모임 ID 가져오기 (가장 최근 모임 하나)
      const [members] = await db.query('SELECT meeting_id FROM meeting_members WHERE user_id = ? ORDER BY id DESC LIMIT 1', [user.id]);
      meeting_id = members.length > 0 ? members[0].meeting_id : null;
    } else {
      const hashedPassword = await bcrypt.hash('google_social_login_' + Math.random(), 10);
      const [result] = await db.query(
        'INSERT INTO user (email, password) VALUES (?, ?)',
        [email, hashedPassword]
      );
      user = { 
        id: result.insertId, 
        email, 
        name: null, 
        profile_image: null,
        service_agreed: 0 
      };
    }

    // 4. JWT 토큰 발행
    const token = generateToken(user);

    res.status(200).json({ 
      message: '구글 로그인 성공', 
      user: { 
        id: user.id, 
        email: user.email, 
        name: user.name || null,
        profile_image: user.profile_image || null,
        service_agreed: user.service_agreed,
        meeting_id: meeting_id
      },
      token: token
    });

  } catch (error) {
    console.error('Google login error:', error.response ? error.response.data : error.message);
    const statusCode = error.response?.status === 400 ? 400 : 500;
    res.status(statusCode).json({ message: '구글 로그인 처리 중 에러가 발생했습니다.' });
  }
});

// POST /api/auth/register (통합 회원가입 및 로그인 - 충돌 해결 완료! ✨)
router.post('/register', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: '이메일과 비밀번호를 입력해주세요.' });
  }

  try {
    const [existingUsers] = await db.query('SELECT * FROM user WHERE email = ?', [email]);
    
    // 1. 이미 가입된 유저가 로그인하려는 경우
    if (existingUsers.length > 0) {
      const user = existingUsers[0];
      const isMatch = await bcrypt.compare(password, user.password);
      
      if (!isMatch) {
        return res.status(400).json({ message: '이미 가입된 이메일입니다. 비밀번호를 확인해주세요.' });
      }

      // [min 기능 통합]: 사용자가 현재 참여 중인 독서 모임이 있는지 확인하는 UX 로직
      const [members] = await db.query('SELECT meeting_id FROM meeting_members WHERE user_id = ? LIMIT 1', [user.id]);
      const meeting_id = members.length > 0 ? members[0].meeting_id : null;

      // [dev 기능 통합]: 가짜 토큰 대신 진짜 안전한 JWT 토큰을 발행합니다.
      const token = generateToken(user);

      // 로그인 성공 처리 (풍부한 온보딩용 데이터 + 진짜 토큰 동시 반환)
      return res.status(200).json({ 
        message: '로그인 성공', 
        user: { 
          id: user.id, 
          email: user.email, 
          name: user.name,
          profile_image: user.profile_image,
          service_agreed: user.service_agreed,
          meeting_id: meeting_id
        },
        token: token
      });
    }

    // 2. 아예 새로 회원가입하는 유저인 경우
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const [result] = await db.query(
      'INSERT INTO user (email, password) VALUES (?, ?)',
      [email, hashedPassword]
    );

    // 새 유저 객체 정보 세팅
    const newUser = { id: result.insertId, email };
    
    // 가짜 토큰 대신 새로 가입한 유저에게도 진짜 JWT 토큰 발행!
    const token = generateToken(newUser);

    // 회원가입 및 로그인 성공 응답 완료
    return res.status(201).json({ 
      message: '회원가입 및 로그인 성공', 
      user: { 
        id: result.insertId, 
        email: email,
        name: null,
        meeting_id: null
      }, 
      token: token
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '서버 에러가 발생했습니다.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const [users] = await db.query('SELECT * FROM user WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(400).json({ message: '사용자를 찾을 수 없습니다.' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: '비밀번호가 일치하지 않습니다.' });
    }

    const token = generateToken(user);

    res.json({ 
      message: '로그인 성공', 
      user: { 
        id: user.id, 
        email: user.email, 
        name: user.name,
        profile_image: user.profile_image // profile_image 추가
      },
      token: token 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '서버 에러가 발생했습니다.' });
  }
});

// 중복 수출되던 중복 코드 줄 하나 정리 완료!
module.exports = router;