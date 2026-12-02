import React from 'react';
import { CloseIcon } from '../../asset/icons/CloseIcon';
import './RetrospectiveModal.css';

const RetrospectiveModal = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="retro-modal-overlay" onClick={onClose}>
      <div className="retro-modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="retro-modal-body">
          <div className="retro-modal-header">
            <button className="retro-modal-close" onClick={onClose}>
              <CloseIcon />
            </button>
          </div>
          
          <div className="retro-modal-content">
            <h2 className="Title-T04_B">회고를 시작할까요?</h2>
            <p className="body-B02_R">
              회고가 시작되면 <span className="highlight-text body-B02_SB">더 이상 새로운 기록을 남길 수 없습니다</span>
              <br />
              모든 멤버가 독서를 마쳤는지 확인해주세요!
            </p>
          </div>
        </div>

        <div className="retro-modal-footer">
          <button className="btn-cancel body-B02_SB" onClick={onClose}>
            조금 더 읽을게요
          </button>
          <button className="btn-confirm body-B02_SB" onClick={onConfirm}>
            네, 시작할게요
          </button>
        </div>
      </div>
    </div>
  );
};

export default RetrospectiveModal;
