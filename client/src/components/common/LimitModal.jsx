import React from 'react';
import './LimitModal.css';
import CloseIcon from '../../asset/icons/CloseIcon.svg';

const LimitModal = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="limit-modal-overlay" onClick={onClose}>
      <div className="limit-modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="limit-modal-header">
          <button className="close-btn" onClick={onClose}>
            <img src={CloseIcon} alt="close" />
          </button>
        </div>

        <div className="limit-modal-content">
          <h2 className="limit-title">모임 참여 제한</h2>
          <p className="limit-message">
            최대 5개의 모임까지만 참여할 수 있습니다.
          </p>
        </div>

        <div className="limit-modal-footer">
          <button className="confirm-btn" onClick={onClose}>
            확인
          </button>
        </div>
      </div>
    </div>
  );
};

export default LimitModal;
