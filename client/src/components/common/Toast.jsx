import React, { useEffect, useState } from 'react';
import './Toast.css';

function Toast({ message, onClose }) {
  const [isFadingOut, setIsFadingOut] = useState(false);

  // 🚩 2.7초 뒤에 퇴장 애니메이션 시작 (총 3초 유지)
  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setIsFadingOut(true);
    }, 2700);
    return () => clearTimeout(fadeTimer);
  }, []);

  const handleClose = () => {
    setIsFadingOut(true);
  };

  // 애니메이션이 완전히 끝났을 때 부모의 onClose를 호출해 완전히 언마운트
  const handleAnimationEnd = (e) => {
    if (isFadingOut && e.animationName === 'slideDownToast') {
      onClose();
    }
  };

  return (
    <div 
      className={`toast-container ${isFadingOut ? 'fade-out' : ''}`}
      onAnimationEnd={handleAnimationEnd}
    >
      <div className="toast-left">
        {/* ✅ 수현님의 주황색 체크 아이콘 */}
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
          <rect width="20" height="20" rx="10" fill="#F8675A"/>
          <path d="M5.38525 9.59284L9.01163 13.077L14.616 7.69238" stroke="#FAFAFA" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        
        {/* 텍스트 (props로 전달받음) */}
        <span className="toast-text">{message}</span>
      </div>
      
      {/* ❌ 수현님의 닫기 버튼 아이콘 */}
      <button className="toast-close-btn" onClick={handleClose}>
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M0.260185 11.7415C0.145474 11.6319 0.0672622 11.4963 0.0255492 11.3345C-0.0109497 11.178 -0.00834259 11.0241 0.0333704 10.8728C0.0750833 10.7163 0.150688 10.5832 0.260185 10.4737L4.72608 5.99702L0.260185 1.52821C0.150688 1.41864 0.0750833 1.28821 0.0333704 1.1369C-0.00312847 0.980372 -0.00312847 0.823847 0.0333704 0.667321C0.0750833 0.510795 0.150688 0.37514 0.260185 0.260354C0.374895 0.140351 0.510462 0.0620885 0.666886 0.0255659C0.82331 -0.0109568 0.977126 -0.00834803 1.12834 0.0333921C1.28476 0.0699148 1.42033 0.14296 1.53504 0.252528L6.00093 4.72916L10.4746 0.252528C10.6415 0.0855673 10.8501 0.00208701 11.1003 0.00208701C11.3506 0.00208701 11.5644 0.0881761 11.7417 0.260354C11.919 0.432532 12.005 0.646451 11.9998 0.902109C11.9998 1.15255 11.9164 1.36125 11.7495 1.52821L7.27578 5.99702L11.7495 10.4737C11.9164 10.6406 11.9998 10.8493 11.9998 11.0998C11.9998 11.3502 11.9137 11.5641 11.7417 11.7415C11.5644 11.9189 11.3506 12.005 11.1003 11.9998C10.8501 11.9998 10.6415 11.9163 10.4746 11.7493L6.00093 7.2727L1.53504 11.7493C1.42033 11.8589 1.28476 11.9319 1.12834 11.9685C0.977126 12.0102 0.82331 12.0102 0.666886 11.9685C0.510462 11.9319 0.374895 11.8563 0.260185 11.7415Z" fill="#949292"/>
        </svg>
      </button>
    </div>
  );
}

export default Toast;