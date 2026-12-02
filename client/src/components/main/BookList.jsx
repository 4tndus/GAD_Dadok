import React, { useState } from 'react';
import './BookList.css';

function BookList({ books = [], maxCount = 0, activeTab, onTabChange }) {
  // '전체'를 포함한 탭 리스트 생성
  // books가 객체 배열 [{id, title, ...}] 이므로 title만 추출
  const tabs = ['전체', ...books.map(b => b.title)];

  // 대기 중인 자리 계산
  const waitingCount = Math.max(0, maxCount - books.length);
  const waitingTabs = Array(waitingCount).fill('대기중 ⋯');

  return (
    <nav className="tab-container">
      {tabs.map((tab, index) => {
        const displayTab = tab.length > 15 ? tab.slice(0, 15) + '...' : tab;
        return (
          <div
            key={`${tab}-${index}`}
            className={`tab-item ${activeTab === tab ? 'active' : 'inactive'}`}
            onClick={() => onTabChange(tab)}
          >
            {displayTab}
          </div>
        );
      })}
      {waitingTabs.map((tab, index) => (
        <div
          key={`waiting-${index}`}
          className="tab-item waiting"
          style={{ cursor: 'default' }}
        >
          {tab}
        </div>
      ))}
    </nav>
  );
}

export default BookList;