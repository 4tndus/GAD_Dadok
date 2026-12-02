import React from 'react';
import { useNavigate } from 'react-router-dom';
import './AddMeetingModal.css';

const PlusCircleIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="var(--orange-50)"/>
    <path d="M12 8V16" stroke="var(--orange-point)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M8 12H16" stroke="var(--orange-point)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ChatTeardropDotsIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M21 11.5C21 16.1391 16.9706 20 12 20C10.8407 20 9.7348 19.7891 8.73038 19.4069L4 21L5.5931 16.2696C4.60625 14.9317 4 13.2847 4 11.5C4 6.86091 8.02944 3 13 3C17.9706 3 22 6.86091 21 11.5Z" fill="var(--orange-50)"/>
    <circle cx="9" cy="11.5" r="1.2" fill="var(--orange-point)"/>
    <circle cx="13" cy="11.5" r="1.2" fill="var(--orange-point)"/>
    <circle cx="17" cy="11.5" r="1.2" fill="var(--orange-point)"/>
  </svg>
);

const ChevronRightIcon = () => (
  <svg width="7" height="12" viewBox="0 0 7 12" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M1 11L6 6L1 1" stroke="var(--gray-300)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const AddMeetingModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleCreateClick = () => {
    onClose();
    sessionStorage.removeItem('temp_group_name');
    sessionStorage.removeItem('temp_participant_count');
    sessionStorage.removeItem('temp_group_preview');
    sessionStorage.removeItem('temp_invite_code');
    navigate('/onboarding/create-group', { state: { from: 'main' } });
  };

  const handleJoinClick = () => {
    onClose();
    navigate('/onboarding/join-group', { state: { from: 'main' } });
  };

  return (
    <div className="add-meeting-modal-overlay" onClick={onClose}>
      <div className="add-meeting-modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="add-meeting-modal-header">
          <button className="add-meeting-close-btn" onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 6L6 18M6 6L18 18" stroke="#434141" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>

        <div className="add-meeting-content">
          <div className="add-meeting-title-group">
            <h2 className="add-meeting-title">독서 모임 추가</h2>
            <p className="add-meeting-subtitle">새로운 모임을 직접 만들거나, 초대받은 모임에 합류할 수 있어요</p>
          </div>

          <div className="add-meeting-options">
            <button className="add-meeting-option-btn create" onClick={handleCreateClick}>
              <div className="option-left">
                <PlusCircleIcon />
                <span className="option-text">새로운 모임을 만들래요</span>
              </div>
              <ChevronRightIcon />
            </button>

            <button className="add-meeting-option-btn join" onClick={handleJoinClick}>
              <div className="option-left">
                <ChatTeardropDotsIcon />
                <span className="option-text">기존 모임에 초대 받았어요</span>
              </div>
              <ChevronRightIcon />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddMeetingModal;
