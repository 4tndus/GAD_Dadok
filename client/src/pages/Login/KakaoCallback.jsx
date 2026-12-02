import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const KakaoCallback = () => {
  const navigate = useNavigate();
  // 중복 요청 방지를 위한 변수
  const hasRequested = useRef(false);

  useEffect(() => {
    // 1. URL에서 카카오가 보내준 'code' 추출
    const code = new URL(window.location.href).searchParams.get("code");

    // 코드가 있고, 아직 요청을 보내지 않았을 때만 실행
    if (code && !hasRequested.current) {
      hasRequested.current = true; // 요청 시작 상태로 변경

      const sendCodeToBackend = async () => {
        try {
          const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/kakao`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ code }),
          });

          const data = await response.json();

          if (response.ok) {
            // 🚩 [추가] 새 로그인 시 이전의 모든 찌꺼기 데이터 초기화
            sessionStorage.clear();
            localStorage.removeItem('has_seen_main');
            localStorage.removeItem('current_meeting_id');
            localStorage.removeItem('current_meeting_name');

            // 로그인 성공 시 데이터 저장
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify({ ...data.user, provider: 'kakao' }));
            
            // 🚩 다른 컴포넌트(SideBar 등)에 데이터 변경 알림
            window.dispatchEvent(new Event('storage'));

            const { service_agreed, name, meeting_id } = data.user;

            // 온보딩 단계별 리다이렉트
            if (!service_agreed) {
              navigate('/terms', { replace: true });
            } else if (!name) {
              navigate('/profile', { replace: true });
            } else if (!meeting_id) {
              navigate('/onboarding/role-select', { replace: true });
            } else {
              // 모임 ID 설정 및 메인 이동
              localStorage.setItem('current_meeting_id', meeting_id);
              navigate('/main', { replace: true });
            }
          } else {
            console.error('Kakao login failed:', data.message);
            alert('카카오 로그인 실패: ' + data.message);
            navigate('/');
          }
        } catch (error) {
          console.error('Error during Kakao login:', error);
          alert('서버 연결 실패');
          navigate('/');
        }
      };

      sendCodeToBackend();
    }
  }, [navigate]);

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column',
      justifyContent: 'center', 
      alignItems: 'center', 
      height: '100vh',
      gap: '20px'
    }}>
      <div className="loading-spinner" style={{
        width: '40px',
        height: '40px',
        border: '4px solid #E6E5E5',
        borderTop: '4px solid #F8675A',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite'
      }} />
      <p style={{ 
        color: '#434141', 
        fontFamily: 'Pretendard, sans-serif',
        fontSize: '16px',
        fontWeight: '500' 
      }}>카카오 로그인 처리 중이에요</p>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default KakaoCallback;
