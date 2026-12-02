import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import LoginGNB from '../../../components/common/LoginGNB';
import Toast from '../../../components/common/Toast';
import './ProfileSettingsPage.css';
import defaultProfileImg from '../../../asset/illustrations/profile_default.png';
import { compressImage } from '../../../utils/imageCompression';

const CameraIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="11" viewBox="0 0 14 11" fill="none">
    <path d="M11.502 4.3125C11.6934 4.30859 11.8574 4.23828 11.9941 4.10156C12.1309 3.96484 12.1992 3.79883 12.1992 3.60352C12.1309 3.41211 12.1309 3.24805 11.502 2.90625C11.3066 2.90625 11.1387 2.97461 10.998 3.11133C10.8613 3.24805 10.793 3.41211 10.793 3.60352C10.793 3.79883 10.8613 3.9668 10.998 4.10742C11.1387 4.24414 11.3066 4.3125 11.502 4.3125ZM1.78125 10.6406C1.19531 10.6406 0.751953 10.4922 0.451172 10.1953C0.150391 9.90234 0 9.46484 0 8.88281V3.07617C0 2.49414 0.150391 2.05469 0.451172 1.75781C0.751953 1.46094 1.19531 1.3125 1.78125 1.3125H3.28125C3.49609 1.3125 3.6543 1.28711 3.75586 1.23633C3.86133 1.18555 3.98047 1.0918 4.11328 0.955078L4.55273 0.46875C4.69336 0.316406 4.84766 0.201172 5.01562 0.123047C5.18359 0.0410156 5.4082 0 5.68945 0H7.93359C8.21875 0 8.44531 0.0410156 8.61328 0.123047C8.78125 0.201172 8.93359 0.316406 9.07031 0.46875L9.51562 0.955078C9.60156 1.04492 9.67969 1.11719 9.75 1.17188C9.82422 1.22266 9.9043 1.25977 9.99023 1.2832C10.0801 1.30273 10.1992 1.3125 10.3477 1.3125H11.877C12.4629 1.3125 12.9062 1.46094 13.207 1.75781C13.5078 2.05469 13.6582 2.49414 13.6582 3.07617V8.88281C13.6582 9.46484 13.5078 9.90234 13.207 10.1953C12.9062 10.4922 12.4629 10.6406 11.877 10.6406H1.78125ZM6.83203 8.95898C7.38672 8.95898 7.89062 8.82422 8.34375 8.55469C8.80078 8.28516 9.16406 7.92383 9.43359 7.4707C9.70312 7.01367 9.83789 6.50586 9.83789 5.94727C9.83789 5.38477 9.70312 4.87695 9.43359 4.42383C9.16406 3.9707 8.80078 3.60938 8.34375 3.33984C7.89062 3.06641 7.38672 2.92969 6.83203 2.92969C6.27734 2.92969 5.77148 3.06641 5.31445 3.33984C4.85742 3.60938 4.49414 3.9707 4.22461 4.42383C3.95898 4.87695 3.82617 5.38477 3.82617 5.94727C3.82617 6.50586 3.95898 7.01367 4.22461 7.4707C4.49414 7.92383 4.85742 8.28516 5.31445 8.55469C5.77148 8.82422 6.27734 8.95898 6.83203 8.95898ZM6.83203 8.03906C6.44531 8.03906 6.09375 7.94531 5.77734 7.75781C5.46484 7.57031 5.21289 7.31836 5.02148 7.00195C4.83398 6.68555 4.78125 6.3125 4.78125 5.94727C4.78125 5.58594 4.83398 5.2168 5.02148 4.89648C5.21289 4.58008 5.46484 4.33008 5.77734 4.14258C6.09375 3.95117 6.44531 3.85547 6.83203 3.85547C7.21875 3.85547 7.56641 3.95117 7.87891 4.14258C8.19531 4.33008 8.44727 4.58008 8.63477 4.89648C8.82227 5.2168 8.91602 5.58594 8.91602 5.94727C8.91602 6.3125 8.82227 6.68555 8.63477 7.00195C8.44727 7.31836 8.19531 7.57031 7.87891 7.75781C7.56641 7.94531 7.21875 8.03906 6.83203 8.03906Z" fill="white"/>
  </svg>
);

const DeleteIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="8" fill="#C1C0C0"/>
    <path d="M9 9L15 15M9 15L15 9" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

const ChevronLeftIcon = () => (
  <svg width="7" height="12" viewBox="0 0 7 12" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 11L1 6L6 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ProfileSettingsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const fileInputRef = useRef(null);

  // 초기값 로직: 가입 완료 여부에 따라 다르게 처리
  const [nickname, setNickname] = useState(() => {
    // 메인 페이지를 본 적 없는 유저(가입 진행 중인 유저)라면 이전에 적다 만 데이터(sessionStorage)를 무시합니다.
    const hasSeenMain = localStorage.getItem('has_seen_main') === 'true';
    if (!hasSeenMain) return '';

    const temp = sessionStorage.getItem('temp_nickname');
    if (temp && temp !== 'null') return temp;
    
    const savedUser = JSON.parse(localStorage.getItem('user'));
    return savedUser?.name || '';
  });
  const [nicknameError, setNicknameError] = useState('');

  const validateNickname = (name) => {
    if (name.length === 0) return '';
    if (name.length < 2) return '닉네임은 2자 이상 입력해 주세요.';
    if (/\s/.test(name)) return '공백은 포함할 수 없어요.';
    const regex = /^[a-zA-Z0-9가-힣ㄱ-ㅎㅏ-ㅣ]*$/;
    if (!regex.test(name)) return '한글, 영문, 숫자만 입력 가능해요.';
    return '';
  };

  const [profilePreview, setProfilePreview] = useState(() => {
    const tempPreview = sessionStorage.getItem('temp_profile_preview');
    if (tempPreview && tempPreview !== 'null') return tempPreview;

    const savedUser = JSON.parse(localStorage.getItem('user'));
    if (savedUser?.profile_image) {
      // 카카오 이미지(http 시작) 나 Base64(data: 시작)면 그대로, 아니면 서버 주소 결합
      return savedUser.profile_image.startsWith('http') || savedUser.profile_image.startsWith('data:')
        ? savedUser.profile_image 
        : `${import.meta.env.VITE_API_URL}${savedUser.profile_image}`;
    }
    return null;
  });

  const [profileImage, setProfileImage] = useState(null);
  const [isImageDeleted, setIsImageDeleted] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // 입력값이 바뀔 때마다 sessionStorage에 임시 저장 (가입 완료 유저만 작성 중 유실 방지 용도로 사용)
  useEffect(() => {
    const hasSeenMain = localStorage.getItem('has_seen_main') === 'true';
    if (hasSeenMain || nickname !== '') {
      sessionStorage.setItem('temp_nickname', nickname);
    }
    setNicknameError(validateNickname(nickname));
  }, [nickname]);

  useEffect(() => {
    const hasSeenMain = localStorage.getItem('has_seen_main') === 'true';
    if (hasSeenMain || profilePreview) {
      sessionStorage.setItem('temp_profile_preview', profilePreview);
    } else if (isImageDeleted) {
      sessionStorage.setItem('temp_profile_preview', 'null');
    }
  }, [profilePreview, isImageDeleted]);

  const handleNicknameChange = (e) => {
    const value = e.target.value;
    if (value.length <= 10) {
      setNickname(value);
    }
  };

  const handleClearNickname = () => {
    setNickname('');
  };

  const handleCameraClick = () => {
    fileInputRef.current.click();
  };

  const handleDeleteImage = () => {
    setProfilePreview(null);
    setProfileImage(null);
    setIsImageDeleted(true);
    // 파일 입력 초기화
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const dataURLtoFile = (dataurl, filename) => {
    if (!dataurl || !dataurl.startsWith('data:')) return null;
    let arr = dataurl.split(','), mime = arr[0].match(/:(.*?);/)[1],
        bstr = atob(arr[1]), n = bstr.length, u8arr = new Uint8Array(n);
    while(n--){
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, {type:mime});
  }

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setIsImageDeleted(false);
      // 이미지 압축 적용
      const compressedFile = await compressImage(file);
      setProfileImage(compressedFile);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePreview(reader.result);
      };
      reader.readAsDataURL(compressedFile);
    }
  };

  const isNextActive = nickname.length >= 2 && nickname.length <= 10 && !nicknameError;

  const handleNext = async () => {
    if (!isNextActive) return;

    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (!user || !user.id) {
        setToastMsg('사용자 정보를 찾을 수 없어요. 다시 로그인해 주세요.');
        setTimeout(() => navigate('/'), 3000);
        return;
      }

      const hasSeenMain = localStorage.getItem('has_seen_main') === 'true';

      // 🚩 [수정] 메인페이지가 보여진 적 없는 유저(가입 미완료)는 이 시점에 서버에 저장하지 않습니다.
      if (!hasSeenMain) {
        // 로컬 스토리지에 닉네임 임시 반영 (UI용)
        const updatedUser = { ...user, name: nickname };
        if (isImageDeleted) {
          updatedUser.profile_image = null;
        }
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        // 프로필 이미지는 이미 useEffect에서 sessionStorage('temp_profile_preview')에 저장됨
        navigate('/onboarding/role-select');
        return;
      }

      // 기존 가입 완료 유저의 프로필 수정 로직 (서버와 통신)
      const serviceAgreed = sessionStorage.getItem('temp_service_agreed');
      const privacyAgreed = sessionStorage.getItem('temp_privacy_agreed');
      const marketingAgreed = sessionStorage.getItem('temp_marketing_agreed');

      let finalProfileImage = null;
      if (profileImage) {
        finalProfileImage = profilePreview;
      } else if (profilePreview && profilePreview.startsWith('data:')) {
        finalProfileImage = profilePreview;
      }

      const payload = {
        id: user.id,
        name: nickname,
        delete_image: isImageDeleted,
        profile_image: finalProfileImage,
        service_agreed: serviceAgreed,
        privacy_agreed: privacyAgreed,
        marketing_agreed: marketingAgreed
      };

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        
        sessionStorage.removeItem('temp_nickname');
        sessionStorage.removeItem('temp_profile_preview');
        // 약관 정보는 BookSelect 완료 시점에 지워도 되지만, 일단 여기서도 정리
        sessionStorage.removeItem('temp_service_agreed');
        sessionStorage.removeItem('temp_privacy_agreed');
        sessionStorage.removeItem('temp_marketing_agreed');

        const updatedUser = { 
          ...user, 
          name: nickname, 
          profile_image: data.user.profile_image,
          service_agreed: data.user.service_agreed,
          privacy_agreed: data.user.privacy_agreed,
          marketing_agreed: data.user.marketing_agreed
        };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        navigate('/onboarding/role-select');
      } else {
        const errorData = await response.json();
        setToastMsg('프로필 저장에 실패했어요: ' + errorData.message);
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      setToastMsg('서버 연결에 실패했어요.');
    }
  };

  const handlePrev = () => {
    // 🚩 [수정] 메인에서 왔다면 메인으로, 아니면 이전 페이지로 이동합니다.
    if (location.state?.from === 'main') {
      navigate('/main');
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="profile-page-container">
      <LoginGNB />
      <main className="profile-main">
        <div className="profile-content-wrapper">
          <div className="profile-header-and-body">
            <h1 className="profile-title">프로필 설정</h1>
            <div className="profile-image-and-input-group">
              <div className="profile-image-container-outer">
                <div className="profile-image-container">
                  <div className="profile-main-image-circle">
                    {profilePreview ? (
                      <img src={profilePreview} alt="profile preview" className="profile-preview-image" />
                    ) : (
                      <img src={defaultProfileImg} alt="default profile" className="profile-preview-image" />
                    )}
                  </div>
                  <div className="profile-camera-badge" onClick={handleCameraClick}>
                    <CameraIcon />
                  </div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageChange}
                    accept="image/*"
                    style={{ display: 'none' }}
                  />
                </div>
                {profilePreview && (
                  <button className="profile-image-delete-text-btn" onClick={handleDeleteImage}>
                    <span>이미지 삭제</span>
                  </button>
                )}
              </div>
              <div className="nickname-section">
                <div className={`nickname-input-box ${nickname.length > 0 ? 'has-content' : ''} ${nicknameError ? 'error' : ''}`}>
                  <input
                    type="text"
                    className="nickname-input"
                    placeholder="사용하실 닉네임을 입력해 주세요."
                    value={nickname}
                    onChange={handleNicknameChange}
                    maxLength={10}
                  />
                  <div className="nickname-input-tools">
                    <span className="nickname-char-count">{nickname.length}/10</span>
                    <button className="nickname-delete-btn" onClick={handleClearNickname}>
                      <DeleteIcon />
                    </button>
                  </div>
                </div>
                {nicknameError ? (
                  <p className="nickname-error-text">{nicknameError}</p>
                ) : (
                  <p className="nickname-info-text">
                    닉네임은 마이페이지에서 수정할 수 있어요!
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="profile-button-group">
            <button className="profile-prev-btn" onClick={handlePrev}>
              이전
            </button>
            <button
              className={`profile-next-btn ${isNextActive ? 'active' : 'disabled'}`}
              disabled={!isNextActive}
              onClick={handleNext}
            >
              다음
            </button>
          </div>
        </div>
      </main>
      {toastMsg && (
        <Toast message={toastMsg} onClose={() => setToastMsg('')} />
      )}
    </div>
  );
};

export default ProfileSettingsPage;
