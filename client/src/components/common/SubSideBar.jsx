import React, { useState, useRef, useEffect } from 'react';
import './SubSideBar.css';
import MeetingProfileModal from '../main/MeetingProfileModal';
import defaultProfileImg from '../../asset/illustrations/profile_default.png';

function SubSideBar({ 
  isOpen, 
  onClose // 🚩 GNB에서 받아온 닫기 함수
}) {
  const [meetingData, setMeetingData] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const sidebarRef = useRef(null);

  const fetchDetails = async () => {
    const meetingId = localStorage.getItem('current_meeting_id');
    if (!meetingId) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/meetings/${meetingId}`);
      if (response.ok) {
        const data = await response.json();
        setMeetingData(data);
      }
    } catch (error) {
      console.error('SubSideBar fetch error:', error);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchDetails();
    }
  }, [isOpen]);

  // 🚩 바깥 영역 클릭 감지 로직 (모달처럼 동작)
  useEffect(() => {
    const handleClickOutside = (event) => {
      // 모달이 열려있을 때는 사이드바 닫기 동작을 방지
      if (isModalOpen) return;

      if (isOpen && sidebarRef.current && !sidebarRef.current.contains(event.target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose, isModalOpen]);

  if (!meetingData) return null;

  const { meeting_name, members, max_participants } = meetingData;
  const user = JSON.parse(localStorage.getItem('user'));
  
  // 🚩 members 배열에서 실제 방장('T') 정보만 추출 (상단 노출용)
  const currentLeaderData = members.find(m => m.is_owner === 'T');
  
  const isOwner = members.some(m => m.id === user?.id && m.is_owner === 'T');

  const leader = currentLeaderData ? {
    name: currentLeaderData.name,
    img: currentLeaderData.profile_image ? (currentLeaderData.profile_image.startsWith('http') || currentLeaderData.profile_image.startsWith('data:') ? currentLeaderData.profile_image : `${import.meta.env.VITE_API_URL}${currentLeaderData.profile_image}`) : null
  } : null;

  // 🚩 멤버 리스트 데이터 조합 (방장 포함 모든 멤버 + 대기중 슬롯, 책 제목 추가)
  const displayMembers = members.map(m => ({
    id: m.id,
    name: m.name,
    bookTitle: m.book_title, // 🚩 책 제목 필드 매핑
    img: m.profile_image ? (m.profile_image.startsWith('http') || m.profile_image.startsWith('data:') ? m.profile_image : `${import.meta.env.VITE_API_URL}${m.profile_image}`) : null
  }));

  const waitingCount = Math.max(0, max_participants - members.length);
  for (let i = 0; i < waitingCount; i++) {
    displayMembers.push({ id: `waiting-${i}`, isWaiting: true });
  }

  const handleUpdate = (updatedMeeting) => {
    setMeetingData(prev => ({ ...prev, ...updatedMeeting }));
    // 로컬스토리지 이름 업데이트 (UI 즉시 반영용)
    localStorage.setItem('current_meeting_name', updatedMeeting.meeting_name);
    
    // 🚩 표준 StorageEvent 발생
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'current_meeting_name',
      newValue: updatedMeeting.meeting_name
    }));
    
    // 🚩 실시간 상태 변경 전파용 커스텀 이벤트 발생
    window.dispatchEvent(new CustomEvent('meetingUpdate', { 
      detail: { 
        meeting: updatedMeeting, 
        type: 'edit' 
      } 
    }));
  };

  return (
    <>
      <aside className={`sub-sidebar-container ${isOpen ? 'open' : ''}`} ref={sidebarRef}>
        
        {/* 1. 상단 모임명 */}
        <h2 className="sub-sidebar-group-name">{meeting_name} 모임</h2>

        <div className="sub-sidebar-scroll-area">
          
          {/* 2. 모임장 전용 영역 (동적으로 선정된 방장 표시) */}
          {leader && (
            <section className="member-section leader-section">
              <span className="section-label">모임장</span>
              <div className="profile-item">
                <div 
                  className="avatar-img" 
                  style={{ 
                    backgroundImage: leader.img ? `url(${leader.img})` : `url(${defaultProfileImg})`,
                    backgroundColor: 'transparent',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }} 
                />
                <span className="nickname">{leader.name}</span>
              </div>
            </section>
          )}

          {/* 3. 모임 멤버 영역 (방장 제외 멤버 + 대기중) */}
          <section className="member-section">
            <span className="section-label member-label">모임 멤버</span>
            <div className="member-list">
              {displayMembers.map((member) => (
                <div key={member.id} className="profile-item">
                  {member.isWaiting ? (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36" fill="none" style={{ flexShrink: 0 }}>
                        <circle cx="18" cy="18" r="17.5" fill="#D7D7D7" stroke="#F2F1F1"/>
                      </svg>
                      <span className="nickname waiting-text">대기중 ···</span>
                    </>
                  ) : (
                    <>
                      <div 
                        className="avatar-img" 
                        style={{ 
                          backgroundImage: member.img ? `url(${member.img})` : `url(${defaultProfileImg})`,
                          backgroundColor: 'transparent',
                          backgroundSize: 'cover',
                          backgroundPosition: 'center'
                        }} 
                      />
                      <span className="nickname">{member.name}</span>
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* 4. 최하단 고정 모임 설정 버튼 (모임원 전체 노출) */}
        <div className="sub-sidebar-settings-wrapper">
          <button className="settings-button" onClick={() => setIsModalOpen(true)}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M11.3063 20C11.0924 20 10.9106 19.9385 10.7609 19.8155C10.6165 19.6926 10.5203 19.5295 10.4722 19.3263L10.0792 17.6902C9.94553 17.6421 9.81186 17.5913 9.6782 17.5378C9.54453 17.4844 9.41888 17.4282 9.30125 17.3694L7.86566 18.2516C7.69457 18.3639 7.51278 18.4094 7.3203 18.388C7.12782 18.3719 6.96207 18.2917 6.82306 18.1474L5.84461 17.1689C5.6949 17.0246 5.60936 16.8561 5.58797 16.6637C5.57193 16.4658 5.6254 16.2814 5.74837 16.1103L6.62256 14.6827C6.5584 14.5597 6.49958 14.4341 6.44612 14.3058C6.39799 14.1774 6.35522 14.0491 6.31779 13.9208L4.66566 13.5278C4.4518 13.4797 4.28605 13.3835 4.16842 13.2391C4.05614 13.0947 4 12.9156 4 12.7018V11.3303C4 11.1272 4.05614 10.9534 4.16842 10.809C4.28605 10.6593 4.4518 10.5604 4.66566 10.5123L6.30175 10.1193C6.34987 9.96959 6.39799 9.83058 6.44612 9.70226C6.49958 9.57393 6.55305 9.45363 6.60652 9.34135L5.73233 7.89774C5.6147 7.71596 5.56391 7.5315 5.57995 7.34436C5.59599 7.15723 5.67886 6.99148 5.82857 6.84712L6.82306 5.86867C6.96207 5.72431 7.12247 5.64144 7.30426 5.62005C7.48605 5.59866 7.66516 5.64144 7.8416 5.74837L9.29323 6.6386C9.41086 6.57978 9.53651 6.52364 9.67018 6.47018C9.80919 6.41671 9.94553 6.36324 10.0792 6.30977L10.4722 4.66566C10.5203 4.46249 10.6165 4.30209 10.7609 4.18446C10.9106 4.06149 11.0924 4 11.3063 4H12.7018C12.9103 4 13.0867 4.06149 13.2311 4.18446C13.3808 4.30209 13.4797 4.46249 13.5278 4.66566L13.9208 6.32581C14.0652 6.37928 14.2015 6.43275 14.3298 6.48622C14.4581 6.53434 14.5811 6.5878 14.6987 6.64662L16.1584 5.74837C16.3295 5.64144 16.5033 5.60134 16.6797 5.62807C16.8615 5.64946 17.0272 5.72966 17.1769 5.86867L18.1714 6.84712C18.3211 6.99148 18.4013 7.15723 18.412 7.34436C18.4281 7.5315 18.3799 7.71596 18.2677 7.89774L17.3935 9.34135C17.4469 9.45363 17.4977 9.57393 17.5459 9.70226C17.5993 9.83058 17.6501 9.96959 17.6982 10.1193L19.3343 10.5123C19.5429 10.5604 19.7059 10.6593 19.8236 10.809C19.9412 10.9534 20 11.1272 20 11.3303V12.7018C20 12.9156 19.9412 13.0947 19.8236 13.2391C19.7059 13.3835 19.5429 13.4797 19.3343 13.5278L17.6902 13.9208C17.6475 14.0491 17.5993 14.1774 17.5459 14.3058C17.4924 14.4341 17.4363 14.5597 17.3774 14.6827L18.2516 16.1103C18.3693 16.2814 18.42 16.4658 18.404 16.6637C18.388 16.8561 18.3051 17.0246 18.1554 17.1689L17.1769 18.1474C17.0326 18.2917 16.8642 18.3719 16.6717 18.388C16.4845 18.4094 16.3054 18.3639 16.1343 18.2516L14.6987 17.3694C14.5758 17.4282 14.4475 17.4844 14.3138 17.5378C14.1855 17.5913 14.0518 17.6421 13.9128 17.6902L13.5278 19.3263C13.4797 19.5295 13.3808 19.6926 13.2311 19.8155C13.0867 19.9385 12.9103 20 12.7018 20H11.3063ZM12.004 14.6586C12.4906 14.6586 12.9343 14.541 13.3353 14.3058C13.7417 14.0652 14.0652 13.7444 14.3058 13.3434C14.5464 12.937 14.6667 12.4879 14.6667 11.996C14.6667 11.5041 14.5464 11.0576 14.3058 10.6566C14.0652 10.2503 13.7417 9.92949 13.3353 9.69424C12.9343 9.45363 12.4906 9.33333 12.004 9.33333C11.5121 9.33333 11.063 9.45363 10.6566 9.69424C10.2556 9.92949 9.93484 10.2503 9.69424 10.6566C9.45363 11.0576 9.33333 11.5041 9.33333 11.996C9.33333 12.4879 9.45363 12.937 9.69424 13.3434C9.93484 13.7444 10.2556 14.0652 10.6566 14.3058C11.063 14.541 11.5121 14.6586 12.004 14.6586Z" fill="#949292"/>
            </svg>
            <span className="settings-text">모임 설정</span>
          </button>
        </div>
      </aside>

      {/* 모임 프로필 설정 모달 */}
      <MeetingProfileModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        meetingData={meetingData}
        onUpdate={handleUpdate}
        isOwner={isOwner}
      />
    </>
  );
}

export default SubSideBar;