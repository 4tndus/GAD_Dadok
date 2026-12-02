import React, { useState, useRef, useEffect } from 'react';
import './MeetingProfileModal.css';
import Toast from '../common/Toast';
import DiscardConfirmModal from '../common/DiscardConfirmModal';
import profileIconImg from '../../asset/illustrations/Groupprofile.png';
import { compressImage } from '../../utils/imageCompression';

const CameraIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="11" viewBox="0 0 14 11" fill="none">
    <path d="M11.502 4.3125C11.6934 4.30859 11.8574 4.23828 11.9941 4.10156C12.1309 3.96484 12.1992 3.79883 12.1992 3.60352C12.1309 3.41211 12.1309 3.24805 11.502 2.90625C11.3066 2.90625 11.1387 2.97461 10.998 3.11133C10.8613 3.24805 10.793 3.41211 10.793 3.60352C10.793 3.79883 10.8613 3.9668 10.998 4.10742C11.1387 4.24414 11.3066 4.3125 11.502 4.3125ZM1.78125 10.6406C1.19531 10.6406 0.751953 10.4922 0.451172 10.1953C0.150391 9.90234 0 9.46484 0 8.88281V3.07617C0 2.49414 0.150391 2.05469 0.451172 1.75781C0.751953 1.46094 1.19531 1.3125 1.78125 1.3125H3.28125C3.49609 1.3125 3.6543 1.28711 3.75586 1.23633C3.86133 1.18555 3.98047 1.0918 4.11328 0.955078L4.55273 0.46875C4.69336 0.316406 4.84766 0.201172 5.01562 0.123047C5.18359 0.0410156 5.4082 0 5.68945 0H7.93359C8.21875 0 8.44531 0.0410156 8.61328 0.123047C8.78125 0.201172 8.93359 0.316406 9.07031 0.46875L9.51562 0.955078C9.60156 1.04492 9.67969 1.11719 9.75 1.17188C9.82422 1.22266 9.9043 1.25977 9.99023 1.2832C10.0801 1.30273 10.1992 1.3125 10.3477 1.3125H11.877C12.4629 1.3125 12.9062 1.46094 13.207 1.75781C13.5078 2.05469 13.6582 2.49414 13.6582 3.07617V8.88281C13.6582 9.46484 13.5078 9.90234 13.207 10.1953C12.9062 10.4922 12.4629 10.6406 11.877 10.6406H1.78125ZM6.83203 8.95898C7.38672 8.95898 7.89062 8.82422 8.34375 8.55469C8.80078 8.28516 9.16406 7.92383 9.43359 7.4707C9.70312 7.01367 9.83789 6.50586 9.83789 5.94727C9.83789 5.38477 9.70312 4.87695 9.43359 4.42383C9.16406 3.9707 8.80078 3.60938 8.34375 3.33984C7.89062 3.06641 7.38672 2.92969 6.83203 2.92969C6.27734 2.92969 5.77148 3.06641 5.31445 3.33984C4.85742 3.60938 4.49414 3.9707 4.22461 4.42383C3.95898 4.87695 3.82617 5.38477 3.82617 5.94727C3.82617 6.50586 3.95898 7.01367 4.22461 7.4707C4.49414 7.92383 4.85742 8.28516 5.31445 8.55469C5.77148 8.82422 6.27734 8.95898 6.83203 8.95898ZM6.83203 8.03906C6.44531 8.03906 6.09375 7.94531 5.77734 7.75781C5.46484 7.57031 5.21289 7.31836 5.02148 7.00195C4.83398 6.68555 4.74023 6.33398 4.74023 5.94727C4.74023 5.55664 4.83398 5.20312 5.02148 4.88672C5.20898 4.57031 5.46094 4.32031 5.77734 4.13672C6.09375 3.94922 6.44531 3.85547 6.83203 3.85547C7.21875 3.85547 7.56836 3.94922 7.88086 4.13672C8.19727 4.32031 8.44922 4.57031 8.63672 4.88672C8.82812 5.20312 8.92383 5.55664 8.92383 5.94727C8.92383 6.33398 8.82812 6.68555 8.63672 7.00195C8.44922 7.31836 8.19727 7.57031 7.88086 7.75781C7.56836 7.94531 7.21875 8.03906 6.83203 8.03906Z" fill="white"/>
  </svg>
);

const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none">
    <path d="M0.260185 11.7415C0.145474 11.6319 0.0672622 11.4963 0.0255492 11.3345C-0.0109497 11.178 -0.00834259 11.0241 0.0333704 10.8728C0.0750833 10.7163 0.150688 10.5832 0.260185 10.4737L4.72608 5.99702L0.260185 1.52821C0.150688 1.41864 0.0750833 1.28821 0.0333704 1.1369C-0.00312847 0.980372 -0.00312847 0.823847 0.0333704 0.667321C0.0750833 0.510795 0.150688 0.37514 0.260185 0.260354C0.374895 0.140351 0.510462 0.0620885 0.666886 0.0255659C0.82331 -0.0109568 0.977126 -0.00834803 1.12834 0.0333921C1.28476 0.0699148 1.42033 0.14296 1.53504 0.252528L6.00093 4.72916L10.4746 0.252528C10.6415 0.0855673 10.8501 0.00208701 11.1003 0.00208701C11.3506 0.00208701 11.5644 0.0881761 11.7417 0.260354C11.919 0.432532 12.005 0.646451 11.9998 0.902109C11.9998 1.15255 11.9164 1.36125 11.7495 1.52821L7.27578 5.99702L11.7495 10.4737C11.9164 10.6406 11.9998 10.8493 11.9998 11.0998C11.9998 11.3502 11.9137 11.5641 11.7417 11.7415C11.5644 11.9189 11.3506 12.005 11.1003 11.9998C10.8501 11.9998 10.6415 11.9163 10.4746 11.7493L6.00093 7.2727L1.53504 11.7493C1.42033 11.8589 1.28476 11.9319 1.12834 11.9685C0.977126 12.0102 0.82331 12.0102 0.666886 11.9685C0.510462 11.9319 0.374895 11.8563 0.260185 11.7415Z" fill="#797777"/>
  </svg>
);

const DeleteIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M8.00412 16C6.90067 16 5.86584 15.7915 4.89964 15.3745C3.93344 14.963 3.08252 14.3896 2.34689 13.6543C1.61125 12.9191 1.03483 12.0686 0.617602 11.1029C0.205867 10.1317 0 9.09739 0 8C0 6.89712 0.205867 5.86283 0.617602 4.89712C1.03483 3.93141 1.61125 3.08093 2.34689 2.34568C3.08252 1.61043 3.93344 1.03704 4.89964 0.625514C5.86584 0.208505 6.90067 0 8.00412 0C9.10757 0 10.1396 0.208505 11.1004 0.625514C12.0666 1.03704 12.9175 1.61043 13.6531 2.34568C14.3887 3.08093 14.9624 3.93141 15.3742 4.89712C15.7914 5.86283 16 6.89712 16 8C16 9.09739 15.7914 10.1317 15.3742 11.1029C14.9624 12.0686 14.3887 12.9191 13.6531 13.6543C12.9175 14.3896 12.0666 14.963 11.1004 15.3745C10.1396 15.7915 9.10757 16 8.00412 16ZM5.41843 11.2922C5.62155 11.2922 5.78899 11.2236 5.92074 11.0864L8.00412 8.99588L10.0957 11.0864C10.222 11.2236 10.3867 11.2922 10.5898 11.2922C10.7874 11.2922 10.9521 11.2236 11.0839 11.0864C11.2211 10.9438 11.2898 10.7764 11.2898 10.5844C11.2898 10.3868 11.2211 10.225 11.0839 10.0988L8.98405 8.00823L11.0921 5.90946C11.2294 5.77778 11.298 5.61591 11.298 5.42387C11.298 5.23182 11.2294 5.06996 11.0921 4.93827C10.9604 4.8011 10.7984 4.73251 10.6063 4.73251C10.4196 4.73251 10.2577 4.8011 10.1204 4.93827L8.00412 7.04527L5.90427 4.9465C5.76154 4.80933 5.59959 4.74074 5.41843 4.74074C5.22628 4.74074 5.06159 4.80933 4.92434 4.9465C4.79259 5.07819 4.72671 5.24005 4.72671 5.4321C4.72671 5.62414 4.79533 5.78601 4.93258 5.9177L7.03242 8.00823L4.93258 10.107C4.79533 10.2442 4.72671 10.4033 4.72671 10.5844C4.72671 10.7764 4.79259 10.9438 4.92434 11.0864C5.06159 11.2236 5.22628 11.2922 5.41843 11.2922Z" fill="#797777"/>
  </svg>
);

const ChevronLeftIcon = () => (
  <svg width="7" height="12" viewBox="0 0 7 12" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 11L1 6L6 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const MeetingProfileModal = ({ isOpen, onClose, meetingData, onUpdate, isOwner = true }) => {
  const [meetingName, setMeetingName] = useState('');
  const [meetingNameError, setMeetingNameError] = useState('');
  const [meetingPreview, setMeetingPreview] = useState(null);
  const [meetingImage, setMeetingImage] = useState(null);
  const [isImageDeleted, setIsImageDeleted] = useState(false);
  const [isDeleteMode, setIsDeleteMode] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false); // 🚩 일반 멤버용 안내 툴팁 노출 상태 추가
  const fileInputRef = useRef(null);
  const wasOpenRef = useRef(false); // 🚩 모달이 열려있었는지 감지하는 Ref 추가

  const validateMeetingName = (name) => {
    if (name.length === 0) return '';
    if (name.length < 2) return '모임명은 2자 이상 입력해 주세요.';
    const regex = /^[a-zA-Z0-9가-힣ㄱ-ㅎㅏ-ㅣ]*$/;
    if (!regex.test(name)) return '공백이나 특수문자는 입력할 수 없어요.';
    return '';
  };

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setToastMsg(''); // 🚩 모달 최초 재진입 시에만 토스트 메시지 초기화
      setMeetingName(meetingData?.meeting_name || '');
      setMeetingPreview(meetingData?.meeting_image ? (meetingData.meeting_image.startsWith('http') || meetingData.meeting_image.startsWith('data:') ? meetingData.meeting_image : `${import.meta.env.VITE_API_URL}${meetingData.meeting_image}`) : null);
      setMeetingImage(null);
      setIsImageDeleted(false);
      setIsDeleteMode(false);
      setDeleteConfirmName('');
      setShowTooltip(false); // 🚩 툴팁 상태 초기화
    }
    wasOpenRef.current = isOpen; // 🚩 상태 동기화
  }, [isOpen, meetingData]);

  useEffect(() => {
    setMeetingNameError(validateMeetingName(meetingName));
  }, [meetingName]);

  if (!isOpen) return null;

  const handleNameChange = (e) => {
    const value = e.target.value;
    if (value.length <= 10) {
      setMeetingName(value);
    }
  };

  const handleClearName = () => {
    setMeetingName('');
  };

  const handleCameraClick = () => {
    fileInputRef.current.click();
  };

  const handleDeleteImage = () => {
    setMeetingPreview(null);
    setMeetingImage(null);
    setIsImageDeleted(true);
    // 파일 입력 초기화
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCloseAttempt = () => {
    const hasChanges = meetingName !== (meetingData?.meeting_name || '') || meetingImage !== null || isImageDeleted;
    if (hasChanges) {
      setShowCancelConfirm(true);
    } else {
      onClose();
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setIsImageDeleted(false);
      // 이미지 압축 적용
      const compressedFile = await compressImage(file);
      setMeetingImage(compressedFile);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setMeetingPreview(reader.result);
      };
      reader.readAsDataURL(compressedFile);
    }
  };

  const handleSave = async () => {
    if (!isSaveActive) return;

    try {
      const payload = {
        meeting_id: meetingData.id,
        meeting_name: meetingName,
        max_participants: meetingData.max_participants,
        owner_id: meetingData.owner_id,
        delete_image: isImageDeleted,
        meeting_image: meetingImage ? meetingPreview : null
      };

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/meetings`, {
        method: 'POST', // 기존 수정 로직이 POST로 되어 있음
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        onUpdate(data.meeting);
        setMeetingImage(null); // 🚩 변경용 이미지 객체 초기화
        setIsImageDeleted(false); // 🚩 이미지 삭제 상태 초기화
        setToastMsg('변경 내용이 저장되었어요.');
      } else {
        const errorData = await response.json();
        alert('저장 실패: ' + errorData.message);
      }
    } catch (error) {
      console.error('Error updating meeting profile:', error);
      alert('서버 연결 실패');
    }
  };

  const handleDeleteClick = async () => {
    if (!isDeleteMode) {
      setIsDeleteMode(true);
      return;
    }

    if (deleteConfirmName !== meetingData.meeting_name) {
      return;
    }

    try {
      let response;
      if (isOwner) {
        // 방장인 경우 -> 모임 삭제
        response = await fetch(`${import.meta.env.VITE_API_URL}/api/meetings/${meetingData.id}`, {
          method: 'DELETE',
        });
      } else {
        // 일반 멤버인 경우 -> 모임 탈퇴
        const user = JSON.parse(localStorage.getItem('user'));
        response = await fetch(`${import.meta.env.VITE_API_URL}/api/meetings/leave`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            meeting_id: meetingData.id,
            user_id: user.id
          })
        });
      }

      if (response.ok) {
        const user = JSON.parse(localStorage.getItem('user'));
        let targetRedirect = '/main';

        try {
          const userMeetingsRes = await fetch(`${import.meta.env.VITE_API_URL}/api/meetings/user/${user.id}`);
          if (userMeetingsRes.ok) {
            const userMeetings = await userMeetingsRes.json();
            const remainingMeetings = userMeetings.filter(m => m.id !== meetingData.id);

            if (remainingMeetings.length > 0) {
              localStorage.setItem('current_meeting_id', String(remainingMeetings[0].id));
              localStorage.setItem('current_meeting_name', remainingMeetings[0].meeting_name);
            } else {
              localStorage.removeItem('current_meeting_id');
              localStorage.removeItem('current_meeting_name');
              targetRedirect = '/onboarding/role-select';
            }
          }
        } catch (fetchErr) {
          console.error('Error fetching remaining meetings:', fetchErr);
        }

        if (isOwner) {
          localStorage.setItem('show_deleted_toast', 'true');
        } else {
          localStorage.setItem('show_left_toast', 'true');
        }
        
        onClose();
        if (window.location.pathname === targetRedirect) {
          window.location.reload();
        } else {
          window.location.href = targetRedirect;
        }
      } else {
        const errData = await response.json();
        setToastMsg(errData.message || (isOwner ? '모임 삭제에 실패했어요.' : '모임 탈퇴에 실패했어요.'));
      }
    } catch (error) {
      console.error(isOwner ? 'Error deleting meeting:' : 'Error leaving meeting:', error);
      setToastMsg('서버 연결에 실패했어요.');
    }
  };

  const isSaveActive = meetingName.length >= 2 && meetingName.length <= 10 && !meetingNameError;
  const isDeleteNameMatched = deleteConfirmName === meetingData.meeting_name;

  return (
    <div className="meeting-modal-overlay" onClick={handleCloseAttempt}>
      <div className="meeting-modal-container" onClick={(e) => e.stopPropagation()}>
        <button className="meeting-modal-close-btn" onClick={handleCloseAttempt}>
          <CloseIcon />
        </button>
        
        <h2 className="meeting-modal-title">
          {isOwner ? (
            "모임 프로필 설정"
          ) : (
            <div className="meeting-modal-title-info-wrapper">
              <span>모임 정보</span>
              <div className="info-tooltip-container">
                <button 
                  type="button" 
                  className="info-tooltip-btn" 
                  onClick={() => setShowTooltip(prev => !prev)}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M9.83105 0C11.1712 2.28994e-05 12.446 0.255439 13.6406 0.772461L13.6416 0.771484C14.8222 1.2744 15.8689 1.97869 16.7715 2.88086C17.6742 3.78311 18.3796 4.82946 18.8828 6.00977H18.8818C19.3989 7.2089 19.6533 8.48625 19.6533 9.82715C19.6533 11.164 19.398 12.4406 18.8818 13.6436C18.3786 14.8239 17.6742 15.8712 16.7715 16.7734C15.8688 17.6756 14.8223 18.3799 13.6416 18.8828L13.6406 18.8818C12.4461 19.3988 11.1712 19.6533 9.83105 19.6533C8.48974 19.6533 7.21225 19.3986 6.0127 18.8818V18.8828C4.83206 18.38 3.78547 17.6755 2.88281 16.7734C1.98146 15.8725 1.27441 14.828 0.765625 13.6504L0.761719 13.6416C0.251912 12.439 3.40319e-05 11.1629 0 9.82715C0 8.48658 0.251376 7.20918 0.762695 6.00977L0.765625 6.00391C1.27442 4.82625 1.9814 3.7818 2.88281 2.88086C3.78398 1.98017 4.82858 1.27715 6.00684 0.774414V0.773438C7.20798 0.255104 8.4877 4.30601e-05 9.83105 0ZM9.83105 1.40039C8.66893 1.40043 7.57912 1.6204 6.56152 2.05957C5.54379 2.49304 4.64694 3.09663 3.87207 3.87109C3.09728 4.64552 2.49023 5.54146 2.05078 6.55859C1.61711 7.57578 1.40039 8.66548 1.40039 9.82715L1.41016 10.2578C1.45765 11.2545 1.67137 12.2008 2.05078 13.0957C2.49023 14.1127 3.09733 15.0088 3.87207 15.7832C4.64689 16.5576 5.54387 17.1613 6.56152 17.5947C7.4518 17.9789 8.39754 18.1951 9.39844 18.2432L9.83105 18.2539C10.9933 18.2539 12.0809 18.034 13.0928 17.5947C13.9832 17.2155 14.7808 16.7057 15.4854 16.0654L15.7812 15.7832C16.5561 15.0088 17.161 14.1128 17.5947 13.0957C17.9792 12.2008 18.195 11.2545 18.2432 10.2578L18.2539 9.82715C18.2539 8.66553 18.0341 7.57574 17.5947 6.55859C17.1611 5.54146 16.556 4.64552 15.7812 3.87109C15.0065 3.09683 14.1103 2.49298 13.0928 2.05957C12.0809 1.62034 10.9933 1.40041 9.83105 1.40039ZM10.0918 8.32715C10.3229 8.32723 10.4967 8.40254 10.6123 8.55273C10.7335 8.69719 10.7939 8.89427 10.7939 9.14258V13.2861H11.792C11.9766 13.2862 12.1297 13.3498 12.251 13.4766C12.378 13.5979 12.4423 13.7427 12.4424 13.9102L12.4307 14.0469C12.4068 14.1769 12.3464 14.2879 12.251 14.3789L12.1543 14.4541C12.0514 14.5191 11.9306 14.5517 11.792 14.5518H8.33984L8.20605 14.541C8.07832 14.5194 7.9664 14.4654 7.87109 14.3789C7.74392 14.2576 7.6807 14.1008 7.68066 13.9102C7.68071 13.7426 7.74393 13.5979 7.87109 13.4766C7.96646 13.3813 8.0782 13.3217 8.20605 13.2979L8.33984 13.2861H9.36328V9.60156H8.4873L8.35352 9.58984C8.26825 9.57466 8.18996 9.54454 8.11914 9.49902L8.01855 9.41992C7.89138 9.29281 7.82817 9.13905 7.82812 8.95996C7.82816 8.78097 7.89153 8.63106 8.01855 8.50977C8.11394 8.41877 8.22562 8.36164 8.35352 8.33887L8.4873 8.32715H10.0918ZM9.67676 5.01172C10.2582 5.01194 10.7294 5.48295 10.7295 6.06445C10.7295 6.64606 10.2583 7.11794 9.67676 7.11816C9.09502 7.11816 8.62305 6.64619 8.62305 6.06445C8.62316 5.48281 9.09509 5.01172 9.67676 5.01172Z" fill="#949292"/>
                  </svg>
                </button>
                <div className={`info-tooltip-box ${showTooltip ? 'show' : ''}`}>
                  모임 정보는 모임장만 변경이 가능해요
                </div>
              </div>
            </div>
          )}
        </h2>
        
        <div className="meeting-modal-profile-section">
          <div className="meeting-modal-image-container-outer">
            <div className="meeting-modal-image-container">
              <div className="meeting-modal-image-circle">
                {meetingPreview ? (
                  <img src={meetingPreview} alt="meeting preview" className="meeting-modal-preview-image" />
                ) : (
                  <img src={profileIconImg} alt="default group icon" className="meeting-modal-placeholder-icon" />
                )}
              </div>
              {isOwner && (
                <div className="meeting-modal-camera-badge" onClick={handleCameraClick}>
                  <CameraIcon />
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageChange} 
                accept="image/*" 
                style={{ display: 'none' }} 
              />
            </div>
            {isOwner && meetingPreview && (
              <button className="meeting-modal-image-delete-text-btn caption-C01_R" onClick={handleDeleteImage}>
                <span>이미지 삭제</span>
              </button>
            )}
          </div>
        </div>

        <div className="meeting-modal-input-section">
          <label className="meeting-modal-label">모임명</label>
          <div className={`meeting-modal-input-box ${meetingName.length > 0 ? 'has-content' : ''} ${meetingNameError ? 'error' : ''} ${!isOwner ? 'readonly' : ''}`}>
            <input
              type="text"
              className="meeting-modal-input"
              value={meetingName}
              onChange={handleNameChange}
              placeholder="모임명을 입력해 주세요."
              maxLength={10}
              readOnly={!isOwner}
            />
            {isOwner && (
              <div className="meeting-modal-input-tools">
                <span className="meeting-modal-char-count">{meetingName.length}/10</span>
                <button className="meeting-modal-delete-btn" onClick={handleClearName}>
                  <DeleteIcon />
                </button>
              </div>
            )}
          </div>
          {isOwner && meetingNameError && <p className="meeting-modal-error-text">{meetingNameError}</p>}
        </div>

        {isOwner && (
          <button 
            className={`meeting-modal-save-btn ${isSaveActive ? 'active' : 'disabled'}`}
            onClick={handleSave}
            disabled={!isSaveActive}
          >
            변경내용 저장
          </button>
        )}

        <div className="meeting-modal-divider" />

        <div className="meeting-modal-delete-title body-B01_SB">{isOwner ? "모임 삭제" : "모임 탈퇴"}</div>
        <div className="meeting-modal-delete-desc">
          {isOwner 
            ? "삭제 시 모든 기록과 회고록이 영구적으로 삭제되며 복구할 수 없습니다"
            : "탈퇴 시 작성한 독서 기록은 유지되지만, 해당 모임에는 다시 접근할 수 없어요"}
        </div>

        {isDeleteMode && (
          <div className="meeting-modal-delete-confirm-box">
            <div className="meeting-modal-delete-confirm-instruction">
              {isOwner 
                ? <>삭제하려면 모임명 <span>'{meetingData.meeting_name}'</span>를 정확히 입력해주세요.</>
                : <>탈퇴하려면 모임명 <span>'{meetingData.meeting_name}'</span>을 정확히 입력해주세요.</>}
            </div>
            <input
              type="text"
              className="meeting-modal-delete-confirm-input"
              value={deleteConfirmName}
              onChange={(e) => setDeleteConfirmName(e.target.value)}
              placeholder="모임명을 입력해 주세요."
            />
          </div>
        )}
        
        <button 
          className={`meeting-modal-delete-confirm-btn ${isDeleteMode ? (isDeleteNameMatched ? 'danger-active' : 'disabled') : 'active'}`}
          onClick={handleDeleteClick}
          disabled={isDeleteMode && !isDeleteNameMatched}
        >
          {isOwner ? "모임 삭제하기" : "모임 탈퇴하기"}
        </button>
      </div>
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
    </div>
  );
};

export default MeetingProfileModal;
