import React, { useState, useRef } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import LoginGNB from '../../../components/common/LoginGNB';
import LimitModal from '../../../components/common/LimitModal';
import './JoinGroupPage.css';

const JoinGroupPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const meetingId = localStorage.getItem('current_meeting_id');
  const hasMeeting = meetingId && meetingId !== 'null' && meetingId !== 'undefined';

  // 💡 [수동 URL 진입 차단 가드] 
  // 이미 가입된 모임이 존재함에도 불구하고 GNB/사이드바 등 정식 경로(from: 'main')가 아니면 리다이렉트
  if (hasMeeting && location.state?.from !== 'main') {
    return <Navigate to="/main" replace />;
  }

  const [code, setCode] = useState(['', '', '', '', '']);
  const inputRefs = useRef([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);

  const handleChange = (index, value) => {
    const sanitizedValue = value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (sanitizedValue.length > 1) return;

    setError('');
    const newCode = [...code];
    newCode[index] = sanitizedValue;
    setCode(newCode);

    if (sanitizedValue && index < 4) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleNext = async () => {
    if (!isComplete) return;

    setIsLoading(true);
    setError('');
    const inviteCode = code.join('');

    // 로컬스토리지에서 유저 정보 가져오기
    const userStr = localStorage.getItem('user');
    let userId = null;
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        userId = user.id;
      } catch (e) {
        console.error('유저 정보 파싱 에러:', e);
      }
    }

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/meetings/invite/${inviteCode}${userId ? `?userId=${userId}` : ''}`);
      if (response.ok) {
        const meetingData = await response.json();
        navigate('/onboarding/join-group/confirm', { 
          state: { 
            meeting: meetingData 
          } 
        });
      } else {
        const errorData = await response.json();
        if (errorData.isLimitExceeded) {
          setIsLimitModalOpen(true);
        } else {
          setError(errorData.message || '유효하지 않은 초대 코드입니다.');
        }
      }
    } catch (err) {
      console.error('초대 코드 확인 중 에러:', err);
      setError('서버와 통신 중 문제가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text');
    const sanitizedData = pasteData.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 5);

    if (sanitizedData) {
      const newCode = [...code];
      const dataArray = sanitizedData.split('');
      dataArray.forEach((char, idx) => {
        if (idx < 5) newCode[idx] = char;
      });
      setCode(newCode);
      const nextFocusIndex = Math.min(dataArray.length, 4);
      inputRefs.current[nextFocusIndex].focus();
    }
  };

  const handlePrev = () => {
    if (location.state?.from === 'main') {
      navigate('/main');
    } else {
      navigate(-1);
    }
  };

  const isComplete = code.every(char => char !== '');

  return (
    <div className="join-group-container">
      <LoginGNB />
      <main className="join-group-main">
        <div className="join-group-content-wrapper">
          <div className="onboarding-step-indicator">
            <span className="step-text">1/2</span>
          </div>

          <div className="join-group-body">
            <div className="join-header-text">
              <h1 className="join-group-title text-base Title-T03_B">모임에 참여해 볼까요?</h1>
              <p className="join-group-subtitle text-base body-B02_R">
                모임장에게 받은 초대 코드를 입력해 주세요
              </p>
            </div>

            <div className="code-inputs-container">
              {code.map((char, index) => (
                <input
                  key={index}
                  type="text"
                  maxLength={1}
                  value={char}
                  ref={(el) => (inputRefs.current[index] = el)}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  className={`code-input-box ${char ? 'has-value' : ''} ${error ? 'error' : ''}`}
                  autoFocus={index === 0}
                />
              ))}
            </div>
            {error && <p className="code-error-message body-B03_R" style={{ color: '#F8675A', marginTop: '12px' }}>{error}</p>}
          </div>

          <div className="join-group-button-group">
            <button
              className="join-group-prev-btn text-base body-B01_SB"
              onClick={handlePrev}
            >
              이전
            </button>
            <button
              className={`join-group-next-btn text-base body-B01_SB ${isComplete && !isLoading ? 'active' : 'disabled'}`}
              disabled={!isComplete || isLoading}
              onClick={handleNext}
            >
              {isLoading ? '확인 중...' : '다음'}
            </button>
          </div>
        </div>
      </main>
      
      <LimitModal 
        isOpen={isLimitModalOpen} 
        onClose={() => setIsLimitModalOpen(false)} 
      />
    </div>
  );
};

export default JoinGroupPage;
