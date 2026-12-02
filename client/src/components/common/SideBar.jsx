import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './SideBar.css';
import ProfileModal from '../profile/ProfileModal';
import AddMeetingModal from './AddMeetingModal';
import meetadd from '../../asset/illustrations/meetadd.png';
import defaultProfileImg from '../../asset/illustrations/profile_default.png';
import defaultGroupImg from '../../asset/illustrations/group_default.png';

const MeetingIcon = ({ image }) => (
  <div className="profile-img-container">
    {image ? (
      <img src={image.startsWith('http') || image.startsWith('data:') ? image : `${import.meta.env.VITE_API_URL}${image}`} alt="meeting" className="meeting-profile-img" />
    ) : (
      <img src={defaultGroupImg} alt="default meeting" className="meeting-profile-img" />
    )}
  </div>
);

// 💡 1. 부모 컴포넌트(ReviewPage)에서 내려주는 함수(onSelectMeeting)와 상태(activeMeetingId)를 Props로 받습니다.
function SideBar({ onSelectMeeting, activeMeetingId }) {
  const navigate = useNavigate();
  const [activeId, setActiveId] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isAddMeetingModalOpen, setIsAddMeetingModalOpen] = useState(false);
  const [meetings, setMeetings] = useState([]);
  const [userData, setUserData] = useState(JSON.parse(localStorage.getItem('user')) || {});

  // 💡 2. 부모에서 특정 ID를 억지로 주입하면 사이드바도 그에 맞춰 활성화 불빛을 켜도록 동기화합니다.
  useEffect(() => {
    if (activeMeetingId) {
      setActiveId(Number(activeMeetingId));
    }
  }, [activeMeetingId]);

  const fetchMeetings = useCallback(async () => {
    try {
      if (!userData || !userData.id) return;

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/meetings/user/${userData.id}`);
      if (response.ok) {
        const data = await response.json();
        setMeetings(data);
        
        // 현재 선택된 모임이 없으면 첫 번째 모임을 활성화
        if (data.length > 0 && !activeId) {
          const savedMeetingId = localStorage.getItem('current_meeting_id');
          const initialId = savedMeetingId ? parseInt(savedMeetingId) : data[0].id;
          setActiveId(initialId);
          
          const currentMeeting = data.find(m => m.id === initialId) || data[0];
          localStorage.setItem('current_meeting_id', currentMeeting.id);
          localStorage.setItem('current_meeting_name', currentMeeting.meeting_name);

          // 💡 3-1. 페이지 첫 진입 시, 처음 선택된 모임 ID와 이름을 부모에게도 살짝 알려줍니다!
          if (onSelectMeeting) {
            onSelectMeeting(currentMeeting.id, currentMeeting.meeting_name);
          }
        }
      }
    } catch (error) {
      console.error('Meetings fetch error:', error);
    }
  }, [activeId, userData.id, onSelectMeeting]);

  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  // 프로필 업데이트 및 모임 정보 수정 감지를 위한 리스너
  useEffect(() => {
    const handleStorageChange = () => {
      setUserData(JSON.parse(localStorage.getItem('user')) || {});
      fetchMeetings();
    };
    const handleMeetingUpdate = () => {
      fetchMeetings();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('meetingUpdate', handleMeetingUpdate);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('meetingUpdate', handleMeetingUpdate);
    };
  }, [fetchMeetings]);

  const handleMeetingClick = (meeting) => {
    setActiveId(meeting.id);
    localStorage.setItem('current_meeting_id', meeting.id);
    localStorage.setItem('current_meeting_name', meeting.meeting_name);
    window.dispatchEvent(new Event('storage')); 

    // 모임 변경 시 항상 메인(독서 기록) 페이지로 이동
    navigate('/main');

    // 💡 3-2. 사용자가 모임을 클릭할 때마다 부모(ReviewPage)에게 "이 ID와 이름으로 리스트 새로 뽑아와!" 하고 명령합니다.
    if (onSelectMeeting) {
      onSelectMeeting(meeting.id, meeting.meeting_name);
    }
  };

  const profileImageUrl = userData.profile_image 
    ? (userData.profile_image.startsWith('http') || userData.profile_image.startsWith('data:') ? userData.profile_image : `${import.meta.env.VITE_API_URL}${userData.profile_image}`)
    : '';

  const userProfileStyle = {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    backgroundImage: `url("${defaultProfileImg}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    flexShrink: 0
  };

  if (profileImageUrl) {
    userProfileStyle.backgroundImage = `url("${profileImageUrl.replace(/\\/g, '/')}")`;
  }

  return (
    <>
      <aside className="sidebar-container">
        <div className="sidebar-top-section">
          <div className="my-meeting-wrapper">
            <span className="my-meeting-text">나의 모임</span>
          </div>

          <nav className="meeting-list">
            {meetings.map((meeting) => (
              <div 
                key={meeting.id} 
                className={`meeting-item ${activeId === meeting.id ? 'active' : 'inactive'}`}
                onClick={() => handleMeetingClick(meeting)}
              >
                <MeetingIcon image={meeting.meeting_image} />
                <span className="meeting-title">{meeting.meeting_name}</span>
              </div>
            ))}
          </nav>

          {/* 🟠 독서 모임 추가 버튼 */}
          <button className="add-meeting-btn" onClick={() => setIsAddMeetingModalOpen(true)}>
            <span className="add-meeting-text">독서 모임 추가</span>
            <div className="illust-wrapper">
              <img src={meetadd} alt="add meeting" className="meet-add-img" />
            </div>
          </button>
        </div>

        <div className="sidebar-bottom-section">
          <div className="my-profile-section">
            <div className="profile-info">
              <div className="user-profile-icon" style={userProfileStyle} />
              <span className="user-name">
                {userData.name || '닉네임'}
              </span>
            </div>
            <div className="chevron-icon" onClick={() => setIsProfileModalOpen(true)} style={{ cursor: 'pointer' }}>
              <svg width="7" height="12" viewBox="0 0 7 12" fill="none">
                <path d="M1 11L6 6L1 1" stroke="#434141" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
        </div>
      </aside>

      <ProfileModal 
        isOpen={isProfileModalOpen} 
        onClose={() => setIsProfileModalOpen(false)} 
      />

      <AddMeetingModal 
        isOpen={isAddMeetingModalOpen} 
        onClose={() => setIsAddMeetingModalOpen(false)} 
      />
    </>
  );
}

export default SideBar;