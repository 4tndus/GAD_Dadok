import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../Error/ErrorPage.css';
import errorIllust from '../../asset/illustrations/illust.png';

function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="error-container">
      <div className="error-content">
        <h1 className="error-title">페이지의 경로를 찾을 수 없습니다</h1>
        <p className="error-subtitle">
          요청하신 페이지가 존재하지 않거나 경로가 잘못되었습니다.<br/>
          입력하신 주소를 다시 한 번 확인해 주세요.
        </p>

        <div className="error-button-group">
          <button className="error-btn secondary" onClick={() => navigate(-1)}>
            이전으로
          </button>
          <button className="error-btn primary" onClick={() => navigate('/')}>
            홈으로 이동
          </button>
        </div>
      </div>
      <img src={errorIllust} alt="Not Found Illustration" className="error-illust" />
    </div>
  );
}

export default NotFoundPage;