import React from 'react';
import Logo from './Logo';
import './MeetHeader.css';

const MeetHeader = ({ currentStep = 1, totalSteps = 6, hideCenter = false }) => {
  return (
    <header className="meet-header">
      <div className="header-left">
        <span className="body-B02_R text-gray-500">회고 진행 중 ⋯</span>
      </div>
      <div className="header-center">
        {!hideCenter && (
          <span className="meet-header-step">{currentStep}/{totalSteps}</span>
        )}
      </div>
      <div className="header-right">
        <Logo variant="gray" width={98} height={35.64} />
      </div>
    </header>
  );
};

export default MeetHeader;
