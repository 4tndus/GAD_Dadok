import React from 'react';
import './LogoutModal.css';
import CloseIcon from '../../asset/icons/CloseIcon.svg';

const LogoutModal = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="logout-modal-overlay" onClick={onClose}>
      <div className="logout-modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="logout-modal-top">
          <div className="logout-modal-header">
            <button className="close-btn" onClick={onClose}>
              <img src={CloseIcon} alt="close" />
            </button>
          </div>

          <div className="logout-modal-content">
            <h2 className="logout-title">로그아웃</h2>
            <p className="logout-message">로그아웃 하시겠습니까?</p>
          </div>
        </div>

        <div className="logout-modal-footer">
          <button className="cancel-btn" onClick={onClose}>
            아니요
          </button>
          <button className="confirm-btn" onClick={onConfirm}>
            로그아웃
          </button>
        </div>
      </div>
    </div>
  );
};

export default LogoutModal;
