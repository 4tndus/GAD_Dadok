import React, { useState, useEffect } from 'react';
import { Navigate, useNavigate, useLocation } from 'react-router-dom';
import SessionExpiredModal from './SessionExpiredModal';

const ProtectedRoute = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');
  
  // 토큰이나 유저 정보가 없거나, 문자열 "null"/"undefined"인 경우 비로그인으로 간주
  const isAuthenticated = 
    token && 
    token !== 'null' && 
    token !== 'undefined' && 
    userStr && 
    userStr !== 'null' && 
    userStr !== 'undefined';
  
  useEffect(() => {
    if (!isAuthenticated) {
      // 세션 정보가 불완전하면 모달을 띄움
      setIsModalOpen(true);
    }
  }, [isAuthenticated]);

  const handleConfirm = () => {
    setIsModalOpen(false);
    // 세션 정보 모두 삭제
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('current_meeting_id');
    localStorage.removeItem('current_meeting_name');
    localStorage.removeItem('has_seen_main');
    navigate('/', { replace: true });
  };

  if (!isAuthenticated) {
    // 인증되지 않았을 때 모달을 보여줌 (배경은 투명하거나 로딩 상태 유지 가능)
    return (
      <div style={{ height: '100vh', width: '100vw', backgroundColor: '#F7F7F7' }}>
        <SessionExpiredModal isOpen={isModalOpen} onConfirm={handleConfirm} />
      </div>
    );
  }

  const meetingId = localStorage.getItem('current_meeting_id');
  const path = location.pathname;
  const hasMeeting = meetingId && meetingId !== 'null' && meetingId !== 'undefined';

  let user = null;
  try {
    user = JSON.parse(userStr);
  } catch (e) {
    console.error('User parsing error:', e);
  }
  const hasNickname = !!user?.name;

  // 1. 로그인 상태이지만 소속된 모임이 없을 때 모임 필수 페이지(/main, /meet 등) 접근 차단 -> 온보딩으로 이동
  const requiresMeeting = ['/main', '/meet', '/questions', '/review'].some(
    p => path === p || path.startsWith('/review/detail/')
  );

  if (requiresMeeting && !hasMeeting) {
    return <Navigate to="/onboarding/role-select" replace />;
  }

  // 2. 이미 소속된 모임이 존재함에도 온보딩 첫 단계(/onboarding/role-select) 또는 가입약관 수동 접근 시 차단 -> 메인으로 이동
  if (hasMeeting) {
    const blockedForExistingGroup = [
      '/terms',
      '/onboarding/role-select'
    ];
    if (blockedForExistingGroup.includes(path)) {
      return <Navigate to="/main" replace />;
    }
    
    // /profile 설정은 GNB/Sidebar에 노출하지 않으므로 기존 사용자가 수동 진입할 경우 차단
    if (path === '/profile') {
      return <Navigate to="/main" replace />;
    }

    // 기존 멤버가 GNB/사이드바 등 정식 경로(from: 'main')를 타지 않고 create/join group 또는 book select 에 수동 URL 접근할 시 차단
    if (path === '/onboarding/create-group' || path === '/onboarding/join-group') {
      if (location.state?.from !== 'main') {
        return <Navigate to="/main" replace />;
      }
    }

    if (path === '/onboarding/create-group/code') {
      if (location.state?.from !== 'main' && !sessionStorage.getItem('temp_invite_code')) {
        return <Navigate to="/main" replace />;
      }
    }

    if (path === '/onboarding/book-select') {
      const urlFlowType = location.state?.flowType;
      const hasTempGroup = !!sessionStorage.getItem('temp_group_name');
      const hasTempMeeting = !!sessionStorage.getItem('temp_meeting_id');
      const isLegit = (urlFlowType === 'reselect') || (urlFlowType === 'join') || (urlFlowType === 'create') || (location.state?.from === 'main') || hasTempGroup || hasTempMeeting;
      if (!isLegit) {
        return <Navigate to="/main" replace />;
      }
    }
  }

  // 3. 신규 유저(모임이 없는 유저)의 온보딩 페이지 순서 제어 (수동 URL 입력으로 중간 단계를 뛰어넘는 행위 차단)
  if (!hasMeeting) {
    // 이용약관 동의가 안 되어 있다면 /profile, /onboarding/* 등 모든 후속 페이지 접근 시 /terms로 리다이렉트
    const isTermsAgreed = sessionStorage.getItem('temp_service_agreed') === 'true' || !!user?.service_agreed;
    if (!isTermsAgreed && path !== '/terms') {
      return <Navigate to="/terms" replace />;
    }

    // 닉네임 설정이 안 되어 있다면 /onboarding/* 등 모든 후속 페이지 접근 시 /profile로 리다이렉트
    if (isTermsAgreed && !hasNickname && path !== '/terms' && path !== '/profile') {
      return <Navigate to="/profile" replace />;
    }

    // 초대코드 생성/참여 흐름 중 데이터가 없는 중간 단계로 수동 진입 시 이전 단계로 튕겨냄
    if (path === '/onboarding/create-group/code') {
      const inviteCode = location.state?.inviteCode || sessionStorage.getItem('temp_invite_code');
      if (!inviteCode) {
        return <Navigate to="/onboarding/role-select" replace />;
      }
    }

    if (path === '/onboarding/join-group/confirm') {
      if (!location.state?.meeting) {
        return <Navigate to="/onboarding/join-group" replace />;
      }
    }

    if (path === '/onboarding/book-select') {
      const urlFlowType = location.state?.flowType;
      const hasTempGroup = !!sessionStorage.getItem('temp_group_name');
      const hasTempMeeting = !!sessionStorage.getItem('temp_meeting_id');
      if (!urlFlowType && !hasTempGroup && !hasTempMeeting) {
        return <Navigate to="/onboarding/role-select" replace />;
      }
    }
  }

  // 4. 회고 및 질문 페이지의 비정상적 URL 진입 제어
  if (path === '/meet') {
    if (!location.state || !location.state.questions) {
      return <Navigate to="/main" replace />;
    }
  }

  if (path === '/questions') {
    const pendingKey = meetingId ? `pending_questions_${meetingId}` : 'pending_questions';
    let hasApiData = false;
    try {
      const saved = localStorage.getItem(pendingKey);
      hasApiData = (location.state?.apiData && location.state.apiData.length > 0) || 
                   (saved && JSON.parse(saved) && JSON.parse(saved).length > 0);
    } catch (e) {
      hasApiData = false;
    }
    if (!hasApiData) {
      return <Navigate to="/main" replace />;
    }
  }

  return children;
}

export default ProtectedRoute;
