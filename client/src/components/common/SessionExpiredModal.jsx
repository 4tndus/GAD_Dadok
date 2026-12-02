import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './SessionExpiredModal.css';

function SessionExpiredModal({ isOpen, onConfirm }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          className="modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{ zIndex: 10000 }} // 최상단에 노출
        >
          <motion.div 
            className="session-expired-modal"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          >
            <div className="modal-content">
              <h2 className="modal-title">로그인 세션 만료</h2>
              <p className="modal-message">
                로그인 세션이 만료되었습니다.<br/>
                안전한 이용을 위해 다시 로그인해 주세요.
              </p>
            </div>
            <div className="modal-footer">
              <button className="confirm-btn" onClick={onConfirm}>
                로그인하러 가기
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default SessionExpiredModal;
