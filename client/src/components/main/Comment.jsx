import React, { useState, useEffect, useRef } from 'react';
import './Comment.css';
import EllipsisVerticalIcon from '../../asset/icons/EllipsisVerticalIcon';
import defaultProfileImg from '../../asset/illustrations/profile_default.png';

// 1. 자물쇠 아이콘 SVG (회고 전 상태)
const LockIcon = () => (
  <svg className="lock-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M8.1416 20.2441C7.52051 20.2441 7.04883 20.0742 6.72656 19.7344C6.41016 19.4004 6.25195 18.8994 6.25195 18.2314V12.4131C6.25195 11.751 6.41016 11.2529 6.72656 10.9189C7.04883 10.585 7.52051 10.418 8.1416 10.418H15.8496C16.4707 10.418 16.9424 10.585 17.2646 10.9189C17.5869 11.2529 17.748 11.751 17.748 12.4131V18.2314C17.748 18.8994 17.5869 19.4004 17.2646 19.7344C16.9424 20.0742 16.4707 20.2441 15.8496 20.2441H8.1416ZM7.74609 11.0859V8.44922C7.74609 7.41797 7.94531 6.55957 8.34375 5.87402C8.74219 5.18262 9.2666 4.66406 9.91699 4.31836C10.5674 3.97266 11.2617 3.7998 12 3.7998C12.7441 3.7998 13.4385 3.97266 14.083 4.31836C14.7334 4.66406 15.2578 5.18262 15.6562 5.87402C16.0605 6.55957 16.2627 7.41797 16.2627 8.44922V11.0859H14.8213V8.29102C14.8213 7.61719 14.6895 7.04883 14.4258 6.58594C14.168 6.12305 13.8252 5.77441 13.3975 5.54004C12.9756 5.30566 12.5098 5.18848 12 5.18848C11.4961 5.18848 11.0303 5.30566 10.6025 5.54004C10.1748 5.77441 9.83203 6.12305 9.57422 6.58594C9.31641 7.04883 9.1875 7.61719 9.1875 8.29102V11.0859H7.74609Z" fill="#333232"/>
  </svg>
);

function Comment({ user, book, logs, isLocked = false, isRetroActive = true, onRefresh, onEditClick, onDeleteClick }) {
  const profileImageUrl = user.profile_image 
    ? (user.profile_image.startsWith('http') || user.profile_image.startsWith('data:') ? user.profile_image : `${import.meta.env.VITE_API_URL}${user.profile_image}`) 
    : null;

  const [activeMenuId, setActiveMenuId] = useState(null);
  const menuRef = useRef(null);

  // 메뉴 외부 클릭 시 닫기
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setActiveMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMenuToggle = (id) => {
    setActiveMenuId(activeMenuId === id ? null : id);
  };

  return (
    <div className={`comment-container ${isLocked ? 'locked' : ''}`}>
      
      {/* 1. 헤더 영역 */}
      <div className="comment-header">
        <div 
          className="comment-profile-img" 
          style={{ 
            backgroundImage: profileImageUrl ? `url(${profileImageUrl})` : `url(${defaultProfileImg})`,
            backgroundColor: 'transparent',
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }} 
        />
        
        {isLocked ? (
          /* 🔒 자물쇠 상태 헤더 */
          <div className="locked-header-content">
            <LockIcon />
            <span className="comment-nickname">
              {user.nickname}님의 기록은 회고 진행 후에 볼 수 있어요
            </span>
          </div>
        ) : (
          /* ✅ 일반 상태 헤더 */
          <span className="comment-nickname">{user.nickname}</span>
        )}

        {/* 책 정보 (상태와 무관하게 동일) */}
        <div className="comment-book-info">
          <span className="comment-book-title">'{book.title}'</span>
          <span className="comment-reading-status">{book.status}</span>
        </div>
      </div>

      {/* 2. 본문 영역 */}
      <div className="comment-body-wrapper">
        <div className="comment-body-content">
          {logs.map((log, index) => (
            <div className="comment-row" key={log.id || index}>
              
              {/* 📖 일반 모드 (수정 모달 방식으로 변경됨) */}
              <>
                <div className="comment-content-row">
                  <div className="comment-text">
                    {isLocked ? `${user.nickname}님이 ${log.charCount}자의 코멘트를 남겼어요` : log.text}
                  </div>
                  
                  <div className="comment-time-wrapper">
                    <div className="comment-time">{log.time}</div>
                    
                    {/* 내 글이고 잠금 상태가 아니며 회고가 시작되기 전(isRetroActive)일 때만 메뉴 노출 */}
                    <div className="comment-menu-container" ref={activeMenuId === log.id ? menuRef : null}>
                      {!isLocked && isRetroActive && (
                        <>
                          <EllipsisVerticalIcon onClick={() => handleMenuToggle(log.id)} />
                          {activeMenuId === log.id && (
                            <div className="comment-menu-dropdown">
                              <div className="comment-menu-item" onClick={() => {
                                onEditClick(log, book);
                                setActiveMenuId(null);
                              }}>수정하기</div>
                              <div className="comment-menu-item delete" onClick={() => {
                                onDeleteClick(log.id);
                                setActiveMenuId(null);
                              }}>삭제하기</div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

export default Comment;
