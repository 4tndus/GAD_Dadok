import React from 'react';
import { useNavigate } from 'react-router-dom';
import './ErrorPage.css';
import errorIllust from '../../asset/illustrations/illust.png';

function ServerErrorPage() {
  const navigate = useNavigate();

  const handleRefresh = () => {
    const prevPath = sessionStorage.getItem('prevPath') || '/';
    sessionStorage.removeItem('prevPath');
    window.location.replace(prevPath);
  };

  return (
    <div className="error-container">
      <div className="error-content">
        <h1 className="error-title">서버에 일시적인 문제가 발생했습니다</h1>
        <p className="error-subtitle">
          불편을 드려 죄송합니다. 잠시 후 다시 시도해 주세요.<br/>
          문제가 지속될 경우 고객센터로 문의 부탁드립니다.
        </p>
        
        <div className="error-button-group">
          <button className="error-btn secondary" onClick={() => {
            sessionStorage.removeItem('prevPath');
            navigate('/');
          }}>
            홈으로 이동
          </button>
          <button className="error-btn primary" onClick={handleRefresh}>
            새로고침
          </button>
        </div>
      </div>
      <img src={errorIllust} alt="Server Error Illustration" className="error-illust" />
    </div>
  );
}

export default ServerErrorPage;