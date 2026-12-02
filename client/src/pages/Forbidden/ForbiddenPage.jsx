import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../Error/ErrorPage.css';
import errorIllust from '../../asset/illustrations/illust.png';

function ForbiddenPage() {
  const navigate = useNavigate();

  return (
    <div className="error-container">
      <div className="error-content">
        <h1 className="error-title">이 페이지에 접근할 권한이 없습니다</h1>
        <p className="error-subtitle">요청하신 페이지에 접근하기 위한 권한이 부족하거나,<br/>로그인이 필요할 수 있습니다.</p>
        
        <div className="error-button-group">
          <button className="error-btn secondary" onClick={() => navigate('/')}>
            로그인하러 가기
          </button>
          <button className="error-btn primary" onClick={() => navigate('/main')}>
            메인으로 이동
          </button>
        </div>
      </div>
      <img src={errorIllust} alt="Forbidden Illustration" className="error-illust" />
    </div>
  );
}

export default ForbiddenPage;