import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LoginGNB from '../../../components/common/LoginGNB'; 
import './RoleSelectPage.css';
import createImg from '../../../asset/illustrations/Create.png'; 
import joinImg from '../../../asset/illustrations/Join.png'; 

const RoleSelectPage = () => {
  const navigate = useNavigate();
  
  // localStorage에서 유저 정보 가져오기
  const user = JSON.parse(localStorage.getItem('user'));
  const nickname = user?.name || '사용자';
  const dbMeetingId = user?.meeting_id; // 서버에서 확인된 실제 참여 중인 모임 ID

  // 페이지 진입 시 데이터 정합성 체크
  useEffect(() => {
    // 🚩 역할 선택 페이지에 들어왔다는 것은 현재 활성화된 모임 세션이 없어야 함을 의미합니다.
    // 브라우저에 남아있던 과거의 모임 ID를 깨끗이 지워 "뒤로가기"로 메인에 진입하는 것을 방지합니다.
    localStorage.removeItem('current_meeting_id');

    // 만약 DB상에 참여 중인 모임이 없다면 (초기 상태이거나 방금 리셋됨)
    // 브라우저에 남아있던 임시 세션 데이터들을 깨끗이 지워줍니다.
    if (!dbMeetingId) {
      sessionStorage.removeItem('temp_meeting_id');
      sessionStorage.removeItem('temp_invite_code');
      sessionStorage.removeItem('temp_group_name');
      sessionStorage.removeItem('temp_participant_count');
      sessionStorage.removeItem('temp_group_preview');
    }
  }, [dbMeetingId]);

  return (
    <div className="role-page-container">
      <LoginGNB />

      <main className="role-main">
        <div className="role-content-wrapper">
          <div className="role-header-text">
            <h1 className="role-title">
              환영해요, <span className="role-nickname-highlight">{nickname}</span>님!<br />
              어떤 방식으로 다독다독을 시작할까요?
            </h1>
            <p className="role-subtitle">
              새로운 모임을 직접 만들거나, 초대받은 모임에 합류할 수 있어요
            </p>
          </div>

          <div className="role-card-group">
            {/* 새로운 모임 만들기 카드 */}
            <div className="role-card" onClick={() => {
              // 1순위: DB에 실제 모임 정보가 있는지 확인
              // 2순위: 세션에 방금 발급받은 임시 코드가 있는지 확인
              const existingTempId = sessionStorage.getItem('temp_meeting_id');

              if (dbMeetingId || existingTempId) {
                // 이미 발급된 코드가 있다면 바로 코드 확인 페이지로 이동
                navigate('/onboarding/create-group/code');
              } else {
                // 아무 정보도 없다면 임시 생성 세션 데이터를 초기화하고 처음부터 시작
                sessionStorage.removeItem('temp_group_name');
                sessionStorage.removeItem('temp_participant_count');
                sessionStorage.removeItem('temp_group_preview');
                sessionStorage.removeItem('temp_invite_code');
                navigate('/onboarding/create-group');
              }
            }}>
              <div className="role-card-illustration">
                <img src={createImg} alt="create meeting" />
              </div>
              <div className="role-card-text">
                <p>새로운 모임을</p>
                <p>만들래요</p>
              </div>
            </div>

            {/* 초대받은 모임 참여하기 카드 */}
            <div className="role-card" onClick={() => navigate('/onboarding/join-group')}>
              <div className="role-card-illustration">
                <img src={joinImg} alt="join meeting" />
              </div>
              <div className="role-card-text">
                <p>기존 모임에</p>
                <p>초대 받았어요</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default RoleSelectPage;