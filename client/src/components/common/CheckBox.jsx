import React from 'react';
import './CheckBox.css';

const CheckBox = ({ checked, onChange, label, id }) => {
  return (
    <div className="checkbox-container" onClick={() => onChange(!checked)}>
      <div className={`checkbox-box ${checked ? 'checked' : ''}`} id={id}>
        {checked && (
          <svg width="12" height="9" viewBox="0 0 12 9" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M1 4.5L4.5 8L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </div>
      {label && <span className="checkbox-label">{label}</span>}
    </div>
  );
};

export default CheckBox;
