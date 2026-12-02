import React from 'react';
import { useNavigate } from 'react-router-dom';
import './ErrorPage.css';
import errorIllust from '../../asset/illustrations/illust.png';

function OfflinePage() {
  const navigate = useNavigate();

  const handleRetry = () => {
    if (navigator.onLine) {
      const prevPath = sessionStorage.getItem('prevPath') || '/';
      sessionStorage.removeItem('prevPath');
      window.location.replace(prevPath);
    } else {
      alert('아직 인터넷에 연결되지 않았습니다. 연결 상태를 확인 후 다시 시도해 주세요.');
    }
  };

  return (
    <div className="error-container">
      <div className="error-content">
        <h1 className="error-title">인터넷 연결 상태를 확인해 주세요</h1>
        <p className="error-subtitle">
          네트워크 연결이 끊어져 페이지를 불러올 수 없습니다.<br/>
          와이파이나 데이터 연결 상태를 확인한 뒤 다시 시도해 주세요.
        </p>

        <div className="error-button-group">
          <button className="error-btn secondary" onClick={() => {
            sessionStorage.removeItem('prevPath');
            navigate('/');
          }}>
            홈으로 이동
          </button>
          <button className="error-btn primary" onClick={handleRetry}>
            다시 시도하기
          </button>
        </div>
      </div>
      <img src={errorIllust} alt="Offline Illustration" className="error-illust" />
    </div>
  );
}

export default OfflinePage;