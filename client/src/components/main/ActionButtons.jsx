import React from 'react';
import './ActionButtons.css';

// ➕ 기록하기 버튼 안의 플러스 아이콘
const PlusIcon = ({ fill = "#565454" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M12.0049 5C12.2419 5.0001 12.4405 5.08601 12.6006 5.25781C12.7667 5.42988 12.8496 5.62902 12.8496 5.85449V11.1504H18.1543C18.3798 11.1504 18.5761 11.2333 18.7422 11.3994C18.9141 11.5655 19 11.7677 19 12.0049C18.9999 12.2419 18.914 12.4434 18.7422 12.6094C18.5761 12.7755 18.3798 12.8584 18.1543 12.8584H12.8496V18.1543C12.8496 18.3857 12.7667 18.5848 12.6006 18.751C12.4405 18.9169 12.2419 18.9999 12.0049 19C11.7676 19 11.5655 18.917 11.3994 18.751C11.2333 18.5848 11.1504 18.3857 11.1504 18.1543V12.8584H5.85449C5.62309 12.8584 5.42109 12.7755 5.24902 12.6094C5.08314 12.4434 5.0001 12.2419 5 12.0049C5 11.7676 5.08301 11.5655 5.24902 11.3994C5.42109 11.2333 5.62309 11.1504 5.85449 11.1504H11.1504V5.85449C11.1504 5.62902 11.2333 5.42988 11.3994 5.25781C11.5655 5.0859 11.7677 5 12.0049 5Z" fill={fill}/>
  </svg>
);

const ActionButtons = ({ isRetroActive = true, isOwner = false, meetingStatus = 'RECORDING', onRetroClick, onRecordClick }) => {
  const isRecordDisabled = meetingStatus !== 'RECORDING';
  const showTooltip = meetingStatus === 'RETROSPECTIVE';

  return (
    <div className="action-buttons-wrapper">

      {/* 버튼 묶음 영역 */}
      <div className="action-button-group">
        
        {/* 1. 기록하기 버튼 (비활성화 상태 및 툴팁 래핑) */}
        <div className="btn-record-wrapper">
          <button 
            className="btn-record" 
            disabled={isRecordDisabled}
            onClick={onRecordClick}
          >
            <PlusIcon fill={isRecordDisabled ? "#C1C0C0" : "#565454"} />
            <span>기록하기</span>
          </button>
          {showTooltip && (
            <div className="record-tooltip body-B03_R">
              회고가 시작되어 새로운 기록을 남길 수 없어요.
            </div>
          )}
        </div>

        {/* 2. 회고 시작하기 버튼 (모임장에게만 노출) */}
        {isOwner && (
          <button 
            className={`btn-retro ${!isRetroActive ? 'inactive' : ''}`}
            disabled={!isRetroActive}
            onClick={onRetroClick}
          >
            회고 시작하기
          </button>
        )}
      </div>
    </div>
  );
};

export default ActionButtons;