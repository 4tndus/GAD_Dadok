import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import LoginGNB from '../../../components/common/LoginGNB';
import LimitModal from '../../../components/common/LimitModal';
import './CreateGroupPage.css';
import profileIconImg from '../../../asset/illustrations/Groupprofile.png';
import { ChevronDownIcon } from '../../../asset/icons/ChevronDownIcon';
import { compressImage } from '../../../utils/imageCompression';

// SVG Assets
const CameraIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="11" viewBox="0 0 14 11" fill="none">
    <path d="M11.502 4.3125C11.6934 4.30859 11.8574 4.23828 11.9941 4.10156C12.1309 3.96484 12.1992 3.79883 12.1992 3.60352C12.1309 3.41211 12.1309 3.24805 11.502 2.90625C11.3066 2.90625 11.1387 2.97461 10.998 3.11133C10.8613 3.24805 10.793 3.41211 10.793 3.60352C10.793 3.79883 10.8613 3.9668 10.998 4.10742C11.1387 4.24414 11.3066 4.3125 11.502 4.3125ZM1.78125 10.6406C1.19531 10.6406 0.751953 10.4922 0.451172 10.1953C0.150391 9.90234 0 9.46484 0 8.88281V3.07617C0 2.49414 0.150391 2.05469 0.451172 1.75781C0.751953 1.46094 1.19531 1.3125 1.78125 1.3125H3.28125C3.49609 1.3125 3.6543 1.28711 3.75586 1.23633C3.86133 1.18555 3.98047 1.0918 4.11328 0.955078L4.55273 0.46875C4.69336 0.316406 4.84766 0.201172 5.01562 0.123047C5.18359 0.0410156 5.4082 0 5.68945 0H7.93359C8.21875 0 8.44531 0.0410156 8.61328 0.123047C8.78125 0.201172 8.93359 0.316406 9.07031 0.46875L9.51562 0.955078C9.60156 1.04492 9.67969 1.11719 9.75 1.17188C9.82422 1.22266 9.9043 1.25977 9.99023 1.2832C10.0801 1.30273 10.1992 1.3125 10.3477 1.3125H11.877C12.4629 1.3125 12.9062 1.46094 13.207 1.75781C13.5078 2.05469 13.6582 2.49414 13.6582 3.07617V8.88281C13.6582 9.46484 13.5078 9.90234 13.207 10.1953C12.9062 10.4922 12.4629 10.6406 11.877 10.6406H1.78125ZM6.83203 8.95898C7.38672 8.95898 7.89062 8.82422 8.34375 8.55469C8.80078 8.28516 9.16406 7.92383 9.43359 7.4707C9.70312 7.01367 9.83789 6.50586 9.83789 5.94727C9.83789 5.38477 9.70312 4.87695 9.43359 4.42383C9.16406 3.9707 8.80078 3.60938 8.34375 3.33984C7.89062 3.06641 7.38672 2.92969 6.83203 2.92969C6.27734 2.92969 5.77148 3.06641 5.31445 3.33984C4.85742 3.60938 4.49414 3.9707 4.22461 4.42383C3.95898 4.87695 3.82617 5.38477 3.82617 5.94727C3.82617 6.50586 3.95898 7.01367 4.22461 7.4707C4.49414 7.92383 4.85742 8.28516 5.31445 8.55469C5.77148 8.82422 6.27734 8.95898 6.83203 8.95898ZM6.83203 8.03906C6.44531 8.03906 6.09375 7.94531 5.77734 7.75781C5.46484 7.57031 5.21289 7.31836 5.02148 7.00195C4.83398 6.68555 4.78125 6.3125 4.78125 5.94727C4.78125 5.58594 4.83398 5.2168 5.02148 4.89648C5.21289 4.58008 5.46484 4.33008 5.77734 4.14258C6.09375 3.95117 6.44531 3.85547 6.83203 3.85547C7.21875 3.85547 7.56641 3.95117 7.87891 4.14258C8.19531 4.33008 8.44727 4.58008 8.63477 4.89648C8.82227 5.2168 8.91602 5.58594 8.91602 5.94727C8.91602 6.3125 8.82227 6.68555 8.63477 7.00195C8.44727 7.31836 8.19531 7.57031 7.87891 7.75781C7.56641 7.94531 7.21875 8.03906 6.83203 8.03906Z" fill="white"/>
  </svg>
);

const DeleteIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="8" fill="currentColor"/>
    <path d="M9 9L15 15M9 15L15 9" stroke="var(--white)" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

const CreateGroupPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const meetingId = localStorage.getItem('current_meeting_id');
  const hasMeeting = meetingId && meetingId !== 'null' && meetingId !== 'undefined';

  // 💡 [수동 URL 진입 차단 가드] 
  // 이미 가입된 모임이 존재함에도 불구하고 GNB/사이드바 등 정식 경로(from: 'main')가 아니면 리다이렉트
  if (hasMeeting && location.state?.from !== 'main') {
    return <Navigate to="/main" replace />;
  }

  const fileInputRef = useRef(null);
  const dropdownRef = useRef(null);
  const selectBoxRef = useRef(null);

  // 1. 초기 상태: 세션 저장소 데이터 로드
  const [groupName, setGroupName] = useState(() => sessionStorage.getItem('temp_group_name') || '');
  const [groupNameError, setGroupNameError] = useState('');
  const [groupImage, setGroupImage] = useState(null);
  const [groupPreview, setGroupPreview] = useState(() => sessionStorage.getItem('temp_group_preview') || null);
  const [participantCount, setParticipantCount] = useState(() => {
    const saved = sessionStorage.getItem('temp_participant_count');
    return saved ? parseInt(saved) : null;
  });
  
  // 랜덤 초대 코드 생성 함수
  const generateInviteCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 5; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const [inviteCode, setInviteCode] = useState(() => sessionStorage.getItem('temp_invite_code') || generateInviteCode());

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const validateGroupName = (name) => {
    if (name.length === 0) return '';
    if (name.length < 2) return '모임명은 2자 이상 입력해 주세요.';
    const regex = /^[a-zA-Z0-9가-힣ㄱ-ㅎㅏ-ㅣ]*$/;
    if (!regex.test(name)) return '공백이나 특수문자는 입력할 수 없어요.';
    return '';
  };

  // 실시간 세션 저장
  useEffect(() => {
    sessionStorage.setItem('temp_group_name', groupName);
    setGroupNameError(validateGroupName(groupName));
  }, [groupName]);

  useEffect(() => {
    if (groupPreview) sessionStorage.setItem('temp_group_preview', groupPreview);
    else sessionStorage.removeItem('temp_group_preview');
  }, [groupPreview]);

  useEffect(() => {
    if (participantCount !== null) sessionStorage.setItem('temp_participant_count', participantCount);
  }, [participantCount]);

  useEffect(() => {
    sessionStorage.setItem('temp_invite_code', inviteCode);
  }, [inviteCode]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNameChange = (e) => {
    const value = e.target.value;
    if (value.length <= 10) setGroupName(value);
  };

  const handleClearName = () => setGroupName('');
  const handleCameraClick = () => fileInputRef.current.click();

  const handleDeleteImage = () => {
    setGroupPreview(null);
    setGroupImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      // 이미지 압축 적용
      const compressedFile = await compressImage(file);
      setGroupImage(compressedFile);
      
      const reader = new FileReader();
      reader.onloadend = () => setGroupPreview(reader.result);
      reader.readAsDataURL(compressedFile);
    }
  };

  const handleParticipantSelect = (count) => {
    setParticipantCount(count);
    setIsDropdownOpen(false);
    if (selectBoxRef.current) selectBoxRef.current.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setIsDropdownOpen(!isDropdownOpen);
    }
  };

  const handleNext = async () => {
    if (!isNextActive) return;

    // 로컬스토리지에서 유저 정보 가져오기
    const userStr = localStorage.getItem('user');
    let userId = null;
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        userId = user.id;
      } catch (e) {
        console.error('유저 정보 파싱 에러:', e);
      }
    }

    if (userId) {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/meetings/user/${userId}`);
        if (response.ok) {
          const userMeetings = await response.json();
          if (userMeetings.length >= 5) {
            setIsLimitModalOpen(true);
            return;
          }
        }
      } catch (e) {
        console.error('모임 개수 확인 중 에러:', e);
      }
    }

    // 🚩 [수정] 즉시 API를 호출하지 않고 세션에만 저장한 뒤 코드 페이지로 이동합니다.
    navigate('/onboarding/create-group/code', { 
      state: { 
        inviteCode: inviteCode,
        from: location.state?.from
      } 
    });
  };

  const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);

  const handlePrev = () => {
    // 이탈 시 임시 생성 세션 데이터를 초기화합니다.
    sessionStorage.removeItem('temp_group_name');
    sessionStorage.removeItem('temp_participant_count');
    sessionStorage.removeItem('temp_group_preview');
    sessionStorage.removeItem('temp_invite_code');

    // 🚩 [수정] 메인에서 왔다면 메인으로, 아니면 역할 선택 페이지로 이동합니다.
    if (location.state?.from === 'main') {
      navigate('/main');
    } else {
      navigate('/onboarding/role-select');
    }
  };

  const isNextActive = groupName.length >= 2 && groupName.length <= 10 && !groupNameError && participantCount !== null;

  return (
    <div className="create-group-container">
      <LoginGNB />
      <main className="create-group-main">
        <div className="create-group-content-wrapper">
          <div className="create-group-header-and-body">
            <p className="progress-text">1/3</p>
            <div className="create-group-title-section">
              <h1 className="create-group-title">모임을 생성해 볼까요?</h1>
              <div className="group-image-section">
                <div className="group-image-container-outer">
                  <div className="group-image-container">
                    <div className="group-main-image-circle">
                      {groupPreview ? (
                        <img src={groupPreview} alt="group preview" className="group-preview-image" />
                      ) : (
                        <img src={profileIconImg} alt="default group icon" className="group-placeholder-icon" />
                      )}
                    </div>
                    <div className="group-camera-badge" onClick={handleCameraClick}>
                      <CameraIcon />
                    </div>
                    <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/*" style={{ display: 'none' }} />
                  </div>
                  {groupPreview && (
                    <button className="group-image-delete-text-btn" onClick={handleDeleteImage}>
                      <span>이미지 삭제</span>
                    </button>
                  )}
                </div>
                <div className="group-form-section">
                  <div className="group-name-input-container">
                    <div className={`group-name-input-box ${groupName.length > 0 ? 'has-content' : ''} ${groupNameError ? 'error' : ''}`}>
                      <input type="text" className="group-name-input" placeholder="모임명을 입력해 주세요." value={groupName} onChange={handleNameChange} />
                      <div className="group-name-tools">
                        <span className="group-char-count">{groupName.length}/10</span>
                        <button className="group-name-delete-btn" onClick={handleClearName}><DeleteIcon /></button>
                      </div>
                    </div>
                    {groupNameError ? (
                      <p className="group-name-error-text">{groupNameError}</p>
                    ) : (
                      <p className="group-name-info-text">모임명은 공백과 특수문자를 제외하여 작성해 주세요</p>
                    )}
                  </div>
                  <div className="participant-select-container" ref={dropdownRef}>
                    <div ref={selectBoxRef} className={`participant-select-box ${isDropdownOpen || isFocused ? 'focused' : ''} ${participantCount ? 'has-value' : ''}`} onClick={() => setIsDropdownOpen(!isDropdownOpen)} onKeyDown={handleKeyDown} onFocus={() => setIsFocused(true)} onBlur={() => setIsFocused(false)} tabIndex={0} >
                      <span className="participant-select-text">{participantCount ? `${participantCount}명` : '모임 참여 인원을 설정해 주세요.'}</span>
                      <div className={`chevron-icon ${isDropdownOpen ? 'rotated' : ''}`}><ChevronDownIcon /></div>
                    </div>
                    {isDropdownOpen && (
                      <div className="participant-dropdown-menu">
                        {[2, 3, 4, 5, 6].map((count) => (
                          <button key={count} className={`participant-option ${participantCount === count ? 'selected' : ''}`} onClick={() => handleParticipantSelect(count)} >{count}명</button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="create-group-button-group">
            <button className="create-group-prev-btn" onClick={handlePrev}>이전</button>
            <button className={`create-group-next-btn ${isNextActive ? 'active' : 'disabled'}`} disabled={!isNextActive} onClick={handleNext} >다음</button>
          </div>
        </div>
      </main>
      <LimitModal 
        isOpen={isLimitModalOpen} 
        onClose={() => setIsLimitModalOpen(false)} 
      />
    </div>
  );
};

export default CreateGroupPage;
