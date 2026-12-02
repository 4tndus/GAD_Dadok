import React from 'react';
import { CloseIcon } from '../../asset/icons/CloseIcon';
import './QuestionRetroModal.css';

const QuestionRetroModal = ({ isOpen, onClose, onConfirm }) => {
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
            <h2 className="Title-T04_B">멤버들이 모두 모였나요?</h2>
            <div className="body-B02_R">
              <p className="modal-text-line">
                지금 시작하면 <span className="highlight-text body-B02_SB">60분 회고 타이머가 바로 시작돼요</span>
              </p>
              <p className="modal-text-line">빠진 멤버가 없는지 다시 한번 확인해 주세요!</p>
            </div>
          </div>
        </div>

        <div className="retro-modal-footer">
          <button className="btn-cancel body-B02_SB" onClick={onClose}>
            준비 안 됐어요
          </button>
          <button className="btn-confirm body-B02_SB" onClick={onConfirm}>
            회고 시작하기
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuestionRetroModal;
