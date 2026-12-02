import React from 'react';
import './DiscardConfirmModal.css';
import CloseIcon from '../../asset/icons/CloseIcon.svg';

const DiscardConfirmModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title = "정말 수정을 취소하시겠어요?", 
  message = "변경된 내용이 저장되지 않았습니다\n수정을 취소하고 페이지를 나갈까요?",
  cancelText = "아니요",
  confirmText = "나가기"
}) => {
  if (!isOpen) return null;

  return (
    <div className="discard-modal-overlay" onClick={onClose}>
      <div className="discard-modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="discard-modal-header">
          <button className="discard-close-btn" onClick={onClose}>
            <img src={CloseIcon} alt="close" />
          </button>
        </div>

        <div className="discard-modal-content">
          <h2 className="discard-title Title-T04_B">{title}</h2>
          <p className="discard-message body-B02_R" style={{ whiteSpace: 'pre-line' }}>
            {message}
          </p>
        </div>

        <div className="discard-modal-footer">
          <button className="btn-cancel-discard" onClick={onClose}>
            {cancelText}
          </button>
          <button className="btn-confirm-discard" onClick={onConfirm}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DiscardConfirmModal;
