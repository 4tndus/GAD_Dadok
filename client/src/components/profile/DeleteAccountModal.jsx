import React from 'react';
import './DeleteAccountModal.css';
import CloseIcon from '../../asset/icons/CloseIcon.svg';

const DeleteAccountModal = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="delete-account-modal-overlay" onClick={onClose}>
      <div className="delete-account-modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="delete-account-modal-header">
          <button className="close-btn" onClick={onClose}>
            <img src={CloseIcon} alt="close" />
          </button>
        </div>

        <div className="delete-account-modal-content">
          <h2 className="delete-account-title">정말 탈퇴하시겠어요?</h2>
          <div className="delete-account-message">
            <p>탈퇴 시 계정 및 이용 기록은 모두 삭제되며</p>
            <p>삭제된 데이터는 복구 불가능합니다</p>
          </div>
        </div>

        <div className="delete-account-modal-footer">
          <button className="cancel-btn" onClick={onClose}>
            아니요
          </button>
          <button className="confirm-btn" onClick={onConfirm}>
            회원 탈퇴하기
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteAccountModal;
