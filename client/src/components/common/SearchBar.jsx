import React, { useState } from 'react';
import './SearchBar.css';

// SVG Assets
const SearchIcon = ({ color = "#FFFFFF" }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="11" cy="11" r="7" stroke={color} strokeWidth="2" />
    <path d="M20 20L17 17" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const SearchBar = ({ value, onChange, placeholder, onSearch, onClear, className = '' }) => {
  const [isFocused, setIsFocused] = useState(false);

  const hasValue = value && value.length > 0;

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      onSearch && onSearch(value);
    }
  };

  return (
    <div className={`search-bar-container ${isFocused ? 'focused' : ''} ${hasValue ? 'has-value' : ''} ${className}`}>
      <div className="search-bar-inner">
        <input
          type="text"
          className="search-input"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onKeyDown={handleKeyDown}
        />
        <button 
          className={`search-action-btn ${(isFocused || hasValue) ? 'active' : ''}`} 
          onClick={() => onSearch && onSearch(value)} 
          type="button"
        >
          <SearchIcon color="white" />
        </button>
      </div>
    </div>
  );
};

export default SearchBar;
