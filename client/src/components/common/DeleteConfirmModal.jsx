import React from 'react';
import './DeleteConfirmModal.css';
import CloseIcon from '../../asset/icons/CloseIcon.svg';

const DeleteConfirmModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title = "기록을 삭제하시겠습니까?", 
  message = "삭제된 기록은 복구할 수 없으며,\n모임원들과 공유하는 회고 아젠다 생성에서도 제외됩니다.",
  cancelText = "취소",
  confirmText = "삭제하기"
}) => {
  if (!isOpen) return null;

  return (
    <div className="delete-modal-overlay" onClick={onClose}>
      <div className="delete-modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="delete-modal-header">
          <button className="delete-close-btn" onClick={onClose}>
            <img src={CloseIcon} alt="close" />
          </button>
        </div>

        <div className="delete-modal-content">
          <h2 className="delete-title Title-T04_B">{title}</h2>
          <p className="delete-message body-B02_R" style={{ whiteSpace: 'pre-line' }}>
            {message}
          </p>
        </div>

        <div className="delete-modal-footer">
          <button className="btn-cancel-delete" onClick={onClose}>
            아니요
          </button>
          <button className="btn-confirm-delete" onClick={onConfirm}>
            기록 삭제하기
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmModal;
