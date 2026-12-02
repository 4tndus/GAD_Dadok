import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './LoginPage.css';
import Logo from '../../components/common/Logo';
import loginIllust from '../../asset/illustrations/Login_illust.png';
import backgroundImg from '../../asset/illustrations/Background.png';



const LoginPage = () => {
  const navigate = useNavigate();

  // 카카오 로그인 URL 설정
  const KAKAO_REST_API_KEY = import.meta.env.VITE_KAKAO_REST_API_KEY;
  const REDIRECT_URI = import.meta.env.VITE_KAKAO_REDIRECT_URI;
  const KAKAO_AUTH_URL = `https://kauth.kakao.com/oauth/authorize?client_id=${KAKAO_REST_API_KEY}&redirect_uri=${REDIRECT_URI}&response_type=code&prompt=select_account`;

  const handleKakaoLogin = () => {
    window.location.href = KAKAO_AUTH_URL;
  };

  // 구글 로그인 URL 설정
  const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const GOOGLE_REDIRECT_URI = import.meta.env.VITE_GOOGLE_REDIRECT_URI;
  const GOOGLE_AUTH_URL = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${GOOGLE_REDIRECT_URI}&response_type=code&scope=email%20profile&prompt=select_account`;

  const handleGoogleLogin = () => {
    window.location.href = GOOGLE_AUTH_URL;
  };

  // 이미 로그인이 되어있는지 확인
  useEffect(() => {
    // 🚩 [추가] 로그인 페이지 진입 시 이전 가입 시도 중 남았던 임시 온보딩 세션(약관 동의, 프로필 이미지 등)을 깨끗하게 정리합니다.
    sessionStorage.clear();

    const token = localStorage.getItem('token');
    const userJson = localStorage.getItem('user');
    
    if (token && token !== 'null' && userJson) {
      const user = JSON.parse(userJson);
      
      // 🚩 엄격한 리다이렉션 규칙:
      // 1. 모든 가입 절차를 완료했고,
      // 2. 이미 '현재 활동 중인 모임(current_meeting_id)'이 브라우저에 명시된 경우에만 메인으로 이동
      if (user.service_agreed && user.name && user.meeting_id && localStorage.getItem('current_meeting_id')) {
        navigate('/main');
      }
      // 그 외의 경우(모임은 있지만 책을 안 골랐거나, 이제 막 로그인을 한 경우 등)에는
      // 자동으로 메인으로 보내지 않고 로그인 페이지에 머물게 하여 온보딩 흐름을 타게 함
    }
  }, [navigate]);

  return (
    <div className="login-page-container">
      <div className="login-layout">
        {/* 왼쪽 브랜드 영역 */}
        <div className="login-left-area">
          <div className="login-bg-image-wrapper">
            <img src={backgroundImg} alt="background pattern" className="login-bg-image" />
          </div>
          <div className="login-logo-wrapper">
            <Logo variant="mono" width="98" height="35.64" />
          </div>
          <div className="login-brand-text">
            <p>당신의 독서가</p>
            <p>흩어지지 않게,</p>
            <p>다독다독</p>
          </div>
        </div>

        {/* 오른쪽 액션 영역 */}
        <div className="login-right-area">
          <div className="login-action-wrapper">
            <div className="login-welcome-text">
              <h1 className="login-welcome-title">
                로그인 후<br />기록을 시작할 수 있어요
              </h1>
              <p className="login-welcome-subtitle">
                다독다독의 모든 기능은 로그인 후 제공돼요
              </p>
            </div>

            <div className="login-illustration">
              <img src={loginIllust} alt="login illustration" />
            </div>

            <div className="login-buttons-container">
              <button className="kakao-login-btn" onClick={handleKakaoLogin}>
                <svg className="kakao-logo" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 1C4.02944 1 0 4.0736 0 7.864C0 10.3232 1.636 12.484 4.092 13.72L3.148 17.184C3.092 17.528 3.496 17.784 3.792 17.584L7.844 14.864C8.22 14.904 8.604 14.928 9 14.928C13.9706 14.928 18 11.8544 18 8.064C18 4.2736 13.9706 1 9 1Z" fill="#3C1E1E"/>
                </svg>
                <span className="kakao-text">카카오 로그인</span>
              </button>

              <button className="google-login-btn" onClick={handleGoogleLogin}>
                <svg className="google-logo" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <g clipPath="url(#clip0_3067_10714)">
                    <path d="M18.8 10.2084C18.8 9.55837 18.7417 8.93337 18.6333 8.33337H10V11.8834H14.9333C14.7167 13.025 14.0667 13.9917 13.0917 14.6417V16.95H16.0667C17.8 15.35 18.8 13 18.8 10.2084Z" fill="#4285F4"/>
                    <path d="M9.99998 19.1667C12.475 19.1667 14.55 18.35 16.0667 16.95L13.0916 14.6417C12.275 15.1917 11.2333 15.525 9.99998 15.525C7.61665 15.525 5.59165 13.9167 4.86665 11.75H1.81665V14.1167C3.32498 17.1083 6.41665 19.1667 9.99998 19.1667Z" fill="#34A853"/>
                    <path d="M4.86671 11.7417C4.68337 11.1917 4.57504 10.6084 4.57504 10.0001C4.57504 9.39172 4.68337 8.80839 4.86671 8.25839V5.89172H1.81671C1.19171 7.12506 0.833374 8.51672 0.833374 10.0001C0.833374 11.4834 1.19171 12.8751 1.81671 14.1084L4.19171 12.2584L4.86671 11.7417Z" fill="#FBBC05"/>
                    <path d="M9.99998 4.48337C11.35 4.48337 12.55 4.95004 13.5083 5.85004L16.1333 3.22504C14.5417 1.74171 12.475 0.833374 9.99998 0.833374C6.41665 0.833374 3.32498 2.89171 1.81665 5.89171L4.86665 8.25837C5.59165 6.09171 7.61665 4.48337 9.99998 4.48337Z" fill="#EA4335"/>
                  </g>
                  <defs>
                    <clipPath id="clip0_3067_10714">
                      <rect width="20" height="20" fill="white"/>
                    </clipPath>
                  </defs>
                </svg>
                <span className="google-text">구글 로그인</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
