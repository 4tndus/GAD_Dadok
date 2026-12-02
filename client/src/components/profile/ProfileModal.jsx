import React, { useState, useRef, useEffect } from 'react';
import Toast from '../common/Toast';
import './ProfileModal.css';
import LogoutModal from './LogoutModal';
import DeleteAccountModal from './DeleteAccountModal';
import DiscardConfirmModal from '../common/DiscardConfirmModal'; // 🚩 수정을 취소하시겠어요 경고 모달 추가
import CloseIcon from '../../asset/icons/CloseIcon.svg';
import DeleteIcon from '../../asset/icons/DeleteIcon.svg';
import ChevronRightIcon from '../../asset/icons/ChevronRightIcon.svg';
import KakaoLogo from '../../asset/icons/KakaoLogo.svg';
import defaultProfileImg from '../../asset/illustrations/profile_default.png';
import { compressImage } from '../../utils/imageCompression';

const CameraIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="11" viewBox="0 0 14 11" fill="none">
    <path d="M11.502 4.3125C11.6934 4.30859 11.8574 4.23828 11.9941 4.10156C12.1309 3.96484 12.1992 3.79883 12.1992 3.60352C12.1309 3.41211 12.1309 3.24805 11.502 2.90625C11.3066 2.90625 11.1387 2.97461 10.998 3.11133C10.8613 3.24805 10.793 3.41211 10.793 3.60352C10.793 3.79883 10.8613 3.9668 10.998 4.10742C11.1387 4.24414 11.3066 4.3125 11.502 4.3125ZM1.78125 10.6406C1.19531 10.6406 0.751953 10.4922 0.451172 10.1953C0.150391 9.90234 0 9.46484 0 8.88281V3.07617C0 2.49414 0.150391 2.05469 0.451172 1.75781C0.751953 1.46094 1.19531 1.3125 1.78125 1.3125H3.28125C3.49609 1.3125 3.6543 1.28711 3.75586 1.23633C3.86133 1.18555 3.98047 1.0918 4.11328 0.955078L4.55273 0.46875C4.69336 0.316406 4.84766 0.201172 5.01562 0.123047C5.18359 0.0410156 5.4082 0 5.68945 0H7.93359C8.21875 0 8.44531 0.0410156 8.61328 0.123047C8.78125 0.201172 8.93359 0.316406 9.07031 0.46875L9.51562 0.955078C9.60156 1.04492 9.67969 1.11719 9.75 1.17188C9.82422 1.22266 9.9043 1.25977 9.99023 1.2832C10.0801 1.30273 10.1992 1.3125 10.3477 1.3125H11.877C12.4629 1.3125 12.9062 1.46094 13.207 1.75781C13.5078 2.05469 13.6582 2.49414 13.6582 3.07617V8.88281C13.6582 9.46484 13.5078 9.90234 13.207 10.1953C12.9062 10.4922 12.4629 10.6406 11.877 10.6406H1.78125ZM6.83203 8.95898C7.38672 8.95898 7.89062 8.82422 8.34375 8.55469C8.80078 8.28516 9.16406 7.92383 9.43359 7.4707C9.70312 7.01367 9.83789 6.50586 9.83789 5.94727C9.83789 5.38477 9.70312 4.87695 9.43359 4.42383C9.16406 3.9707 8.80078 3.60938 8.34375 3.33984C7.89062 3.06641 7.38672 2.92969 6.83203 2.92969C6.27734 2.92969 5.77148 3.06641 5.31445 3.33984C4.85742 3.60938 4.49414 3.9707 4.22461 4.42383C3.95898 4.87695 3.82617 5.38477 3.82617 5.94727C3.82617 6.50586 3.95898 7.01367 4.22461 7.4707C4.49414 7.92383 4.85742 8.28516 5.31445 8.55469C5.77148 8.82422 6.27734 8.95898 6.83203 8.95898ZM6.83203 8.03906C6.44531 8.03906 6.09375 7.94531 5.77734 7.75781C5.46484 7.57031 5.21289 7.31836 5.02148 7.00195C4.83398 6.68555 4.78125 6.3125 4.78125 5.94727C4.78125 5.58594 4.83398 5.21289 5.02148 4.89648C5.21289 4.58008 5.46484 4.32422 5.77734 4.14062C6.09375 3.95312 6.44531 3.85938 6.83203 3.85938C7.21875 3.85938 7.57031 3.95312 7.88672 4.14062C8.20312 4.32422 8.45508 4.58008 8.64258 4.89648C8.83398 5.21289 8.92383 5.55664 8.92383 5.94727C8.92383 6.3125 8.83398 6.68555 8.64258 7.00195C8.45508 7.31836 8.20312 7.57031 7.88672 7.75781C7.57031 7.94531 7.21875 8.03906 6.83203 8.03906Z" fill="white"/>
  </svg>
);

const ProfileModal = ({ isOpen, onClose }) => {
  const [nickname, setNickname] = useState('');
  const [nicknameError, setNicknameError] = useState('');
  const [profilePreview, setProfilePreview] = useState(null);
  const [profileImage, setProfileImage] = useState(null);
  const [isImageDeleted, setIsImageDeleted] = useState(false);
  const [email, setEmail] = useState('');
  const [provider, setProvider] = useState('kakao');
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [showCancelConfirm, setShowCancelConfirm] = useState(false); // 🚩 경고창 출력 여부 상태 추가
  const fileInputRef = useRef(null);

  // 🚩 수정을 취소하고 나갈지 묻는 닫기 시도 핸들러
  const handleCloseAttempt = () => {
    const user = JSON.parse(localStorage.getItem('user'));
    const hasChanges = nickname !== (user?.name || '') || profileImage !== null || isImageDeleted;
    if (hasChanges) {
      setShowCancelConfirm(true);
    } else {
      onClose();
    }
  };

  const validateNickname = (name) => {
    if (name.length === 0) return '';
    if (name.length < 2) return '닉네임은 2자 이상 입력해 주세요.';
    if (/\s/.test(name)) return '공백은 포함할 수 없어요.';
    const regex = /^[a-zA-Z0-9가-힣ㄱ-ㅎㅏ-ㅣ]*$/;
    if (!regex.test(name)) return '한글, 영문, 숫자만 입력 가능해요.';
    return '';
  };

  useEffect(() => {
    if (isOpen) {
      setToastMsg(''); // 모달이 새로 열릴 때 이전 토스트 메시지 초기화
      const user = JSON.parse(localStorage.getItem('user'));
      if (user) {
        setNickname(user.name || '');
        setEmail(user.email || '');
        setProvider(user.provider || 'kakao');
        setProfileImage(null); // 모달 열릴 때 초기화
        setIsImageDeleted(false);
        if (user.profile_image) {
          const imageUrl = user.profile_image.startsWith('http') || user.profile_image.startsWith('data:')
            ? user.profile_image
            : `${import.meta.env.VITE_API_URL}${user.profile_image}`;
          setProfilePreview(imageUrl);
        } else {
          setProfilePreview(null);
        }
      }
    }
  }, [isOpen]);

  useEffect(() => {
    setNicknameError(validateNickname(nickname));
  }, [nickname]);

  if (!isOpen) return null;

  const handleNicknameChange = (e) => {
    const value = e.target.value;
    if (value.length <= 10) {
      setNickname(value);
    }
  };

  const handleClearNickname = () => setNickname('');

  const handleCameraClick = () => fileInputRef.current.click();

  const handleDeleteImage = (e) => {
    e.stopPropagation();
    setProfilePreview(null);
    setProfileImage(null);
    setIsImageDeleted(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setIsImageDeleted(false);
      // 이미지 압축 적용
      const compressedFile = await compressImage(file);
      setProfileImage(compressedFile);

      const reader = new FileReader();
      reader.onloadend = () => setProfilePreview(reader.result);
      reader.readAsDataURL(compressedFile);
    }
  };

  const isSaveActive = nickname.length >= 2 && nickname.length <= 10 && !nicknameError;

  const handleSave = async () => {
    if (!isSaveActive) return;
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      const payload = {
        id: user.id,
        name: nickname,
        delete_image: isImageDeleted,
        profile_image: profileImage ? profilePreview : null
      };

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        const updatedUser = { 
          ...user, 
          name: nickname,
          profile_image: data.user.profile_image 
        };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        // 🚩 저장 성공 시 변경 사항 체크용 상태 초기화
        setProfileImage(null);
        setIsImageDeleted(false);
        
        // 커스텀 이벤트 발생시켜 다른 컴포넌트(SideBar 등)에 알림
        window.dispatchEvent(new Event('storage'));
        setToastMsg('변경 내용이 저장되었어요.');
      } else {
        setToastMsg('저장에 실패했어요.');
      }
    } catch (error) {
      console.error(error);
      setToastMsg('서버 연결에 실패했어요.');
    }
  };

  const handleLogoutClick = () => {
    setIsLogoutModalOpen(true);
  };

  const handleConfirmLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('current_meeting_id');
    localStorage.removeItem('current_meeting_name');
    localStorage.removeItem('has_seen_main');
    sessionStorage.clear();
    window.location.href = '/';
  };

  const handleDeleteClick = () => {
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/profile/${user.id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('current_meeting_id');
        localStorage.removeItem('current_meeting_name');
        localStorage.removeItem('has_seen_main');
        sessionStorage.clear();
        setToastMsg('회원 탈퇴가 완료되었어요.');
        setTimeout(() => window.location.href = '/', 1500);
      } else {
        setToastMsg('탈퇴 처리 중 오류가 발생했어요.');
      }
    } catch (error) {
      console.error(error);
      setToastMsg('서버 연결에 실패했어요.');
    }
  };

  return (
    <>
      <div className="profile-modal-overlay" onClick={handleCloseAttempt}>
        <div className="profile-modal-container" onClick={(e) => e.stopPropagation()}>
          <div className="profile-modal-header">
            <button className="close-btn" onClick={handleCloseAttempt}>
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M0.260185 11.7415C0.145474 11.6319 0.0672622 11.4963 0.0255492 11.3345C-0.0109497 11.178 -0.00834259 11.0241 0.0333704 10.8728C0.0750833 10.7163 0.150688 10.5832 0.260185 10.4737L4.72608 5.99702L0.260185 1.52821C0.150391 1.41864 0.0750833 1.28821 0.0333704 1.1369C-0.00312847 0.980372 -0.00312847 0.823847 0.0333704 0.667321C0.0750833 0.510795 0.150688 0.37514 0.260185 0.260354C0.374895 0.140351 0.510462 0.0620885 0.666886 0.0255659C0.82331 -0.0109568 0.977126 -0.00834803 1.12834 0.0333921C1.28476 0.0699148 1.42033 0.14296 1.53504 0.252528L6.00093 4.72916L10.4746 0.252528C10.6415 0.0855673 10.8501 0.00208701 11.1003 0.00208701C11.3506 0.00208701 11.5644 0.0881761 11.7417 0.260354C11.919 0.432532 12.005 0.646451 11.9998 0.902109C11.9998 1.15255 11.9164 1.36125 11.7495 1.52821L7.27578 5.99702L11.7495 10.4737C11.9164 10.6406 11.9998 10.8493 11.9998 11.0998C11.9998 11.3502 11.9137 11.5641 11.7417 11.7415C11.5644 11.9189 11.3506 12.005 11.1003 11.9998C10.8501 11.9998 10.6415 11.9163 10.4746 11.7493L6.00093 7.2727L1.53504 11.7493C1.42033 11.8589 1.28476 11.9319 1.12834 11.9685C0.977126 12.0102 0.82331 12.0102 0.666886 11.9685C0.510462 11.9319 0.374895 11.8563 0.260185 11.7415Z" fill="#797777"/>
              </svg>
            </button>
          </div>

          <div className="profile-setup-section">
            <h2 className="section-title">프로필 설정</h2>
            
            <div className="profile-picture-wrapper">
              <div className="profile-image-circle" onClick={handleCameraClick}>
                {profilePreview ? (
                  <img src={profilePreview} alt="preview" />
                ) : (
                  <img src={defaultProfileImg} alt="default-profile" />
                )}
                <div className="camera-badge">
                  <CameraIcon />
                </div>
              </div>
              {profilePreview && (
                <button className="profile-image-delete-text-btn caption-C01_R" onClick={handleDeleteImage}>
                  <span>이미지 삭제</span>
                </button>
              )}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageChange}
                style={{ display: 'none' }}
                accept="image/*"
              />
            </div>

            <div className="input-group">
              <label className="input-label">닉네임</label>
              <div className={`nickname-input-container ${nicknameError ? 'error' : ''}`}>
                <input
                  type="text"
                  value={nickname}
                  onChange={handleNicknameChange}
                  placeholder="닉네임을 입력하세요"
                  maxLength={10}
                />
                <div className="input-tools">
                  <span className="char-count">{nickname.length}/10</span>
                  <button className="delete-btn" onClick={handleClearNickname}>
                    <img src={DeleteIcon} alt="delete" />
                  </button>
                </div>
              </div>
              {nicknameError && <p className="nickname-error-text">{nicknameError}</p>}
            </div>

            <button 
              className={`save-btn ${isSaveActive ? 'active' : 'disabled'}`} 
              onClick={handleSave}
              disabled={!isSaveActive}
            >
              변경 내용 저장
            </button>
          </div>

          <div className="divider" />

          <div className="account-management-section">
            <h2 className="section-title">계정관리</h2>
            
            <div className="input-group">
              <label className="input-label">연결된 계정</label>
              <div className="connected-account-box">
                {provider === 'google' ? (
                  <div className="google-logo-badge">
                    <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 9 9" fill="none">
                      <g clipPath="url(#clip0_3080_6389)">
                        <path d="M7.896 4.2875C7.896 4.0145 7.8715 3.752 7.826 3.5H4.2V4.991H6.272C6.181 5.4705 5.908 5.8765 5.4985 6.1495V7.119H6.748C7.476 6.447 7.896 5.46 7.896 4.2875Z" fill="#4285F4"/>
                        <path d="M4.2 8.04957C5.2395 8.04957 6.111 7.70657 6.748 7.11857L5.4985 6.14907C5.1555 6.38007 4.718 6.52007 4.2 6.52007C3.199 6.52007 2.3485 5.84457 2.044 4.93457H0.763V5.92857C1.3965 7.18507 2.695 8.04957 4.2 8.04957Z" fill="#34A853"/>
                        <path d="M2.044 4.93161C1.967 4.70061 1.9215 4.45561 1.9215 4.20011C1.9215 3.94461 1.967 3.69961 2.044 3.46861V2.47461H0.762998C0.500498 2.99261 0.349998 3.57711 0.349998 4.20011C0.349998 4.82311 0.500498 5.40761 0.762998 5.92561L1.7605 5.14861L2.044 4.93161Z" fill="#FBBC05"/>
                        <path d="M4.2 1.88261C4.767 1.88261 5.271 2.07861 5.6735 2.45661L6.776 1.35411C6.1075 0.731109 5.2395 0.349609 4.2 0.349609C2.695 0.349609 1.3965 1.21411 0.763 2.47411L2.044 3.46811C2.3485 2.55811 3.199 1.88261 4.2 1.88261Z" fill="#EA4335"/>
                      </g>
                      <defs>
                        <clipPath id="clip0_3080_6389">
                          <rect width="8.4" height="8.4" fill="white"/>
                        </clipPath>
                      </defs>
                    </svg>
                  </div>
                ) : (
                  <div className="kakao-logo-badge">
                    <img src={KakaoLogo} alt="kakao" />
                  </div>
                )}
                <span className="email-text">{email}</span>
              </div>
            </div>

            <div className="account-actions">
              <button className="action-item" onClick={handleLogoutClick}>
                <span>로그아웃</span>
                <img src={ChevronRightIcon} alt="arrow" />
              </button>
              <button className="action-item delete-account" onClick={handleDeleteClick}>
                <span>회원탈퇴</span>
                <img src={ChevronRightIcon} alt="arrow" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <LogoutModal 
        isOpen={isLogoutModalOpen} 
        onClose={() => setIsLogoutModalOpen(false)} 
        onConfirm={handleConfirmLogout}
      />

      <DeleteAccountModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      {toastMsg && (
        <Toast message={toastMsg} onClose={() => setToastMsg('')} />
      )}
      <DiscardConfirmModal 
        isOpen={showCancelConfirm}
        onClose={() => setShowCancelConfirm(false)}
        onConfirm={onClose}
        title="정말 수정을 취소하시겠어요?"
        message={`변경된 내용이 저장되지 않았습니다\n수정을 취소하고 페이지를 나갈까요?`}
        cancelText="아니요"
        confirmText="나가기"
      />
    </>
  );
};

export default ProfileModal;
