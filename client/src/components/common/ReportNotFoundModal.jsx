import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './ReportNotFoundModal.css';

function ReportNotFoundModal({ isOpen, onConfirm }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          className="modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{ zIndex: 10000 }} // 최상단 노출
        >
          <motion.div 
            className="report-notfound-modal"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          >
            <div className="modal-content">
              <h2 className="modal-title">회고록 조회 실패</h2>
              <p className="modal-message">
                존재하지 않거나 불러올 수 없는 회고록입니다.
              </p>
            </div>
            <div className="modal-footer">
              <button className="confirm-btn" onClick={onConfirm}>
                확인
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default ReportNotFoundModal;
