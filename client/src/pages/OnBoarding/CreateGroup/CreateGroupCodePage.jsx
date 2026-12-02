import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import LoginGNB from '../../../components/common/LoginGNB';
import Toast from '../../../components/common/Toast';
import './CreateGroupCodePage.css';

const CreateGroupCodePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showToast, setShowToast] = useState(false);

  const inviteCode = location.state?.inviteCode || sessionStorage.getItem('temp_invite_code');

  // 💡 [수동 URL 진입 차단 가드] 
  // 초대코드 생성 상태가 없을 경우 역할 선택 단계 또는 메인으로 리다이렉트
  if (!inviteCode) {
    const meetingId = localStorage.getItem('current_meeting_id');
    const hasMeeting = meetingId && meetingId !== 'null' && meetingId !== 'undefined';
    return <Navigate to={hasMeeting ? "/main" : "/onboarding/role-select"} replace />;
  }

  // 1. 전달받은 코드 가져오기 (세션에서 복구)
  const rawCode = inviteCode || 'ABCDE';
  const realInviteCode = rawCode.toUpperCase(); // 무조건 대문자로 변환
  const inviteCodeArray = realInviteCode.split('');
  const fullCode = realInviteCode;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(fullCode)
      .then(() => {
        setShowToast(true);
      })
      .catch((err) => {
        console.error('복사 실패:', err);
      });
  };

  return (
    <div className="create-group-container">
      <LoginGNB />

      <main className="create-group-main">
        <div className="create-group-content-wrapper step2">
          <div className="create-group-header-and-body">
            <p className="progress-text">2/3</p>
            
            <div className="create-group-title-section step2">
              <div className="code-header-text">
                <h1 className="create-group-title">모임 초대 코드를 생성했어요!</h1>
                <div className="code-subtitle-group">
                  <p className="code-subtitle">함께 교환 독서를 진행할 친구들에게 공유해요</p>
                  <p className="code-subtitle">이후에도 메인페이지에서 코드를 확인할 수 있어요</p>
                </div>
              </div>

              <div className="code-display-section" onClick={handleCopyCode}>
                <div className="code-boxes-container">
                  {inviteCodeArray.map((char, index) => (
                    <div key={index} className="code-box">
                      <span className="code-char">{char}</span>
                    </div>
                  ))}
                </div>
                <p className="code-info-text">코드를 누르면 복사할 수 있어요</p>
              </div>
            </div>
          </div>

          <div className="create-group-button-group">
            <button
              className="create-group-next-btn active"
              onClick={() => navigate('/onboarding/book-select', { 
                state: { 
                  flowType: 'create',
                  from: location.state?.from,
                  groupName: sessionStorage.getItem('temp_group_name')
                } 
              })}
            >
              책 고르러 가기
            </button>
          </div>
        </div>
      </main>

      {showToast && (
        <Toast 
          message="초대 코드를 복사했어요" 
          onClose={() => setShowToast(false)} 
        />
      )}
    </div>
  );
};

export default CreateGroupCodePage;
