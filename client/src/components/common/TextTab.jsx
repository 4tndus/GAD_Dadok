import React from 'react';
import './TextTab.css'; // 방금 만든 CSS 불러오기

// text: 탭에 들어갈 글자 (예: "독서 기록")
// isActive: 현재 선택된 탭인지 여부 (true/false)
// onClick: 탭을 클릭했을 때 실행할 함수
const TextTab = ({ text, isActive = false, onClick }) => {
  return (
    <div 
      // isActive가 true면 'text-tab active' 클래스가 되고, false면 'text-tab'만 적용됩니다.
      className={`text-tab ${isActive ? 'active' : ''}`} 
      onClick={onClick}
    >
      {text}
    </div>
  );
};

export default TextTab;