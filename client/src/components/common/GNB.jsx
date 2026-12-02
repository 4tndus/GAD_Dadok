import React, { useState, useEffect } from 'react'; // 🚩 내부 상태 관리를 위해 useState, useEffect 추가
import { useNavigate, useLocation } from 'react-router-dom';
import Logo from './Logo'; 
import TextTab from './TextTab'; 
import { SlideIcon } from '../../asset/icons/SlideIcon'; 
import SubSideBar from '../common/SubSideBar'; // 🚩 서브 사이드바를 GNB 세트로 내장!
import defaultProfileImg from '../../asset/illustrations/profile_default.png';
import './GNB.css';

const Gnb = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [isSubOpen, setIsSubOpen] = useState(false);
  const [meetingName, setMeetingName] = useState(localStorage.getItem('current_meeting_name') || '모임 없음');
  const [profiles, setProfiles] = useState([]);

  const fetchMeetingDetails = async () => {
    const meetingId = localStorage.getItem('current_meeting_id');
    const user = JSON.parse(localStorage.getItem('user'));
    
    // 모임 ID가 없으면 상태 초기화
    if (!meetingId || !user) {
      setMeetingName('모임 없음');
      setProfiles([]);
      return;
    }

    // 최신 모임명 반영
    setMeetingName(localStorage.getItem('current_meeting_name') || '모임 없음');

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/meetings/${meetingId}`);
      if (response.ok) {
        const data = await response.json();
        const { members, max_participants, meeting_name } = data;
        
        if (meeting_name) {
          localStorage.setItem('current_meeting_name', meeting_name);
          setMeetingName(meeting_name);
        }
        
        // 1. 내 프로필을 제일 앞으로 정렬
        const sortedMembers = [...members].sort((a, b) => {
          if (a.id === user.id) return -1;
          if (b.id === user.id) return 1;
          return 0;
        });

        // 2. 가공된 프로필 리스트 생성
        const displayProfiles = sortedMembers.map(m => ({
          id: m.id,
          name: m.name,
          img: m.profile_image ? (m.profile_image.startsWith('http') || m.profile_image.startsWith('data:') ? m.profile_image : `${import.meta.env.VITE_API_URL}${m.profile_image}`) : null,
          isWaiting: false
        }));

        // 3. 빈 슬롯 채우기 (대기중)
        const waitingCount = Math.max(0, max_participants - displayProfiles.length);
        for (let i = 0; i < waitingCount; i++) {
          displayProfiles.push({
            id: `waiting-${i}`,
            isWaiting: true
          });
        }

        setProfiles(displayProfiles);
      }
    } catch (error) {
      console.error('Member profiles fetch error:', error);
    }
  };

  // 1. 주소(location)가 바뀔 때마다 최신 정보 동기화
  useEffect(() => {
    fetchMeetingDetails();
  }, [location.pathname]);

  // 2. localStorage 및 모임정보 수정 변경 감지 (사이드바 등에서 변경 시)
  useEffect(() => {
    const handleStorageChange = () => {
      fetchMeetingDetails();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('meetingUpdate', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('meetingUpdate', handleStorageChange);
    };
  }, []);

  const activeTab = location.pathname.startsWith('/review') ? '회고록' : '독서 기록';

  return (
    <>
      <header className="gnb-wrapper">
        <div className="gnb-left">
          <div className="logo-wrapper" onClick={() => navigate('/main')} style={{ cursor: 'pointer' }}>
            <Logo variant="black" width="98" height="35.64" />
          </div>
          
          <nav className="gnb-nav">
            <TextTab 
              text="독서 기록" 
              isActive={activeTab === '독서 기록'} 
              onClick={() => {
                const meetingId = localStorage.getItem('current_meeting_id');
                const pendingKey = meetingId ? `pending_questions_${meetingId}` : 'pending_questions';
                const pending = localStorage.getItem(pendingKey);
                if (pending) {
                  navigate('/questions', {
                    state: {
                      apiData: JSON.parse(pending),
                      meeting_id: Number(meetingId)
                    }
                  });
                } else {
                  navigate('/main');
                }
              }} 
            />
            <TextTab 
              text="회고록" 
              isActive={activeTab === '회고록'} 
              onClick={() => navigate('/review')} 
            />
          </nav>
        </div>

        <div className="gnb-right">
          {/* 🌟 1. 텍스트 영역 */}
          <div className="group-info">
            <span className="group-title">{meetingName}</span>
            <span className="group-suffix">모임</span>
          </div>
          
          {/* 🌟 2. 프로필 스택 영역 */}
          <div className="profile-stack">
            {profiles.length > 0 ? (
              profiles.map((profile, index) => (
                <div 
                  key={profile.id}
                  className={`profile-img ${profile.isWaiting ? 'waiting' : ''}`}
                  style={{ 
                    backgroundImage: profile.img ? `url(${profile.img})` : (profile.isWaiting ? 'none' : `url(${defaultProfileImg})`),
                    backgroundColor: profile.isWaiting ? '#D7D7D7' : 'transparent',
                    zIndex: profiles.length - index // 왼쪽(앞)이 더 높게 설정
                  }}
                  title={profile.isWaiting ? '대기중' : profile.name}
                />
              ))
            ) : (
              <div className="profile-img" style={{ backgroundImage: `url(${defaultProfileImg})`, backgroundColor: 'transparent' }} />
            )}
          </div>

          {/* 🌟 3. 슬라이드 아이콘 (바깥 클릭 이벤트 핸들러와 충돌하지 않도록 차단 로직 추가) */}
          <div 
            className="menu-icon"
            onClick={(e) => {
              e.stopPropagation(); // 🚩 서브 사이드바의 바깥 클릭 감지 로직과 이벤트 충돌 방지
              setIsSubOpen(!isSubOpen);
            }}
            onMouseDown={(e) => e.stopPropagation()} // 🚩 마우스 다운 이벤트 전파도 함께 차단
            style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}
          >
            <SlideIcon isOpen={isSubOpen} />
          </div>
        </div>
      </header>

      {/* 🚩 서브 사이드바 컴포넌트가 스스로 상태를 닫을 수 있도록 onClose 함수를 바인딩합니다. */}
      <SubSideBar isOpen={isSubOpen} onClose={() => setIsSubOpen(false)} />
    </>
  );
};

export default Gnb;