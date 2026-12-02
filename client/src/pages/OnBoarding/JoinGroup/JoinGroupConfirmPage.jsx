import React, { useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import LoginGNB from '../../../components/common/LoginGNB';
import GroupProfileImg from '../../../asset/illustrations/Groupprofile.png';
import './JoinGroupConfirmPage.css';

const JoinGroupConfirmPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const meeting = location.state?.meeting;
  const [isLoading, setIsLoading] = useState(false);

  // 💡 [수동 URL 진입 차단 가드] 
  // 확인 데이터가 없는 비정상적 URL 진입 시 기존 모임 유무에 따라 메인 또는 이전 단계로 리다이렉트
  if (!meeting) {
    const meetingId = localStorage.getItem('current_meeting_id');
    const hasMeeting = meetingId && meetingId !== 'null' && meetingId !== 'undefined';
    return <Navigate to={hasMeeting ? "/main" : "/onboarding/join-group"} replace />;
  }

  const handleJoin = () => {
    // 🚩 [수정] 즉시 API를 호출하지 않고 다음 단계로 이동합니다.
    navigate('/onboarding/book-select', { 
      state: { 
        flowType: 'join',
        meetingId: meeting.id,
        groupName: meeting.meeting_name // GNB 연동을 위해 전달
      } 
    });
  };

  const groupInfo = {
    name: meeting.meeting_name,
    leader: meeting.owner_name,
    memberCount: meeting.current_participants,
    image: meeting.meeting_image 
      ? (meeting.meeting_image.startsWith('http') || meeting.meeting_image.startsWith('data:') ? meeting.meeting_image : `${import.meta.env.VITE_API_URL}${meeting.meeting_image}`)
      : GroupProfileImg
  };

  return (
    <div className="join-confirm-container">
      <LoginGNB />

      <main className="join-confirm-main">
        <div className="join-confirm-content-wrapper">
          {/* 1/2 단계 표시 */}
          <div className="onboarding-step-indicator">
            <span className="step-text">1/2</span>
          </div>
          
          <div className="join-confirm-body">
            <h1 className="join-confirm-title">
              초대 받은 모임이 해당 모임이 맞나요?
            </h1>

            <div className="group-info-card">
              <div className="group-profile-img-wrapper">
                {meeting.meeting_image ? (
                  <img src={groupInfo.image} alt="Group Profile" className="group-profile-img" />
                ) : (
                  <img src={GroupProfileImg} alt="Group Profile" className="group-placeholder-img" />
                )}
              </div>

              <div className="group-details-box">
                <div className="group-detail-item">
                  <span className="detail-label text-base body-B02_R">모임명</span>
                  <span className="detail-value text-base body-B02_SB">{groupInfo.name}</span>
                </div>
                <div className="detail-divider"></div>
                <div className="group-detail-item">
                  <span className="detail-label text-base body-B02_R">모임장</span>
                  <span className="detail-value text-base body-B02_SB">{groupInfo.leader}</span>
                </div>
                <div className="detail-divider"></div>
                <div className="group-detail-item">
                  <span className="detail-label text-base body-B02_R">참여인원</span>
                  <span className="detail-value text-base body-B02_SB">{groupInfo.memberCount}명</span>
                </div>
              </div>
            </div>
          </div>

          <div className="join-confirm-button-group">
            <button
              className="join-confirm-prev-btn"
              onClick={() => navigate(-1)}
              disabled={isLoading}
            >
              아니요
            </button>
            <button
              className={`join-confirm-next-btn ${isLoading ? 'disabled' : 'active'}`}
              onClick={handleJoin}
              disabled={isLoading}
            >
              {isLoading ? '처리 중...' : '네, 맞아요!'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default JoinGroupConfirmPage;
