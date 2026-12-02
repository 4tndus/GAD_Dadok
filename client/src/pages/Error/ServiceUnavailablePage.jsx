import React from 'react';
import { useNavigate } from 'react-router-dom';
import './ErrorPage.css';
import errorIllust from '../../asset/illustrations/illust.png';

function ServiceUnavailablePage() {
  const navigate = useNavigate();

  const handleRefresh = () => {
    const prevPath = sessionStorage.getItem('prevPath') || '/';
    sessionStorage.removeItem('prevPath');
    window.location.replace(prevPath);
  };

  return (
    <div className="error-container">
      <div className="error-content">
        <h1 className="error-title">더 나은 서비스를 위해 시스템 점검 중입니다</h1>
        <p className="error-subtitle">
          현재 서비스 안정화를 위한 점검이 진행되고 있습니다.<br/>
          잠시 후 다시 접속해 주시면 더욱 원활한 서비스를 이용하실 수 있습니다.
        </p>
        
        <div className="maintenance-info">
          <div className="info-item">
            <span className="info-label">점검 내용</span>
            <span className="info-value">시스템 서버 최적화 및 기능 업데이트</span>
          </div>
        </div>

        <div className="error-button-group">
          <button className="error-btn secondary" onClick={() => {
            sessionStorage.removeItem('prevPath');
            navigate('/');
          }}>
            홈으로 이동
          </button>
          <button className="error-btn primary" onClick={handleRefresh}>
            다시 접속 시도하기
          </button>
        </div>
      </div>
      <img src={errorIllust} alt="Maintenance Illustration" className="error-illust" />
    </div>
  );
}

export default ServiceUnavailablePage;