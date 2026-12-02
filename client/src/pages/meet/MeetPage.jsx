import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import MeetHeader from '../../components/common/MeetHeader';
import illustImg from '../../asset/illustrations/illust.png';
import { PauseIcon } from '../../asset/icons/PauseIcon';
import { PlayIcon } from '../../asset/icons/PlayIcon';
import { RightArrowIcon } from '../../asset/icons/RightArrowIcon';
import './MeetPage.css';

const MeetPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // 💡 [수동 URL 진입 차단 가드] 정식 질문 목록 데이터가 실려있지 않은 비정상적 URL 진입 시 즉시 메인으로 강제 리다이렉트
  if (!location.state || !location.state.questions) {
    return <Navigate to="/main" replace />;
  }

  const passedMode = location.state?.mode || '5min';
  const initialTime = passedMode === '10min' ? 600 : 300;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [timeLeft, setTimeLeft] = useState(initialTime);

  // Audio Recording Refs
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const mockQuestions = [
    {
      question: "여기서 ‘뜨거운 딤섬’이란 어떤 것을 의미할까요?\n말하지 못하고 삭힐 수밖에 없었던 어떠한 일을 의미하는 걸까요?",
      quote: "",
      source: "혼모노 中"
    },
    {
      question: "주인공이 자신의 내면을 마주하게 된 결정적인 계기는 무엇이었나요?",
      quote: "“내 속에서 솟아 나오려는 것, 바로 그것을 나는 살아보려 했다. 왜 그것이 그토록 어려웠을까.“",
      source: "데미안 中"
    },
    {
      question: "싱클레어에게 데미안은 어떤 존재였을까요?",
      quote: "“그는 나 자신이었고, 나의 안내자였으며, 나의 형제였다.“",
      source: "데미안 中"
    },
    {
      question: "알을 깨고 나온다는 것은 어떤 의미일까요?",
      quote: "“새는 알을 깨고 나오려고 투쟁한다. 알은 세계다. 태어나려는 자는 하나의 세계를 깨뜨려야 한다.“",
      source: "데미안 中"
    },
    {
      question: "이 책을 읽으며 가장 공감되었던 문장은 무엇인가요?",
      quote: "",
      source: ""
    },
    {
      question: "저자가 독자에게 전달하고자 하는 핵심 메시지는 무엇이라고 생각하시나요?",
      quote: "",
      source: ""
    }
  ];

  // 전달받은 질문 데이터가 있으면 사용, 없으면 mock 데이터 사용
  const questionData = location.state?.questions || mockQuestions;
  const currentData = questionData[currentIndex] || questionData[0];

  useEffect(() => {
    let timer;
    if (isTimerActive && !isPaused && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isTimerActive, isPaused, timeLeft]);

  // Recording Functions
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // 오디오 압축 코덱 설정 (STT 음성 인식에 무리 없는 24kbps 저비트레이트로 용량 압축)
      let options = {};
      const mimeTypes = [
        'audio/webm;codecs=opus',
        'audio/ogg;codecs=opus',
        'audio/webm',
        'audio/aac',
        'audio/mp4'
      ];
      
      for (const mime of mimeTypes) {
        if (MediaRecorder.isTypeSupported(mime)) {
          options.mimeType = mime;
          break;
        }
      }
      
      // 10분(600초) 기준 약 1.8MB 용량으로 제한하기 위해 24kbps 설정
      options.audioBitsPerSecond = 24000;

      const recorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.start();
      console.log('Recording started');
    } catch (err) {
      console.error('Error accessing microphone:', err);
      alert('마이크 접근 권한이 필요합니다.');
    }
  };

  const stopRecordingAndUpload = (questionText) => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = () => {
        const mimeType = mediaRecorderRef.current.mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        uploadAudio(audioBlob, questionText);
        
        // Stop all tracks
        mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorderRef.current.stop();
      console.log('Recording stopped');
    }
  };

  const uploadAudio = async (blob, questionText) => {
    const userJson = localStorage.getItem('user');
    const meetingId = localStorage.getItem('current_meeting_id');
    
    if (!userJson || !meetingId) {
      console.error('User or meeting info missing');
      return;
    }

    const user = JSON.parse(userJson);
    const formData = new FormData();
    
    let ext = 'webm';
    if (blob.type.includes('mp4')) {
      ext = 'm4a';
    } else if (blob.type.includes('ogg')) {
      ext = 'ogg';
    } else if (blob.type.includes('aac')) {
      ext = 'aac';
    }
    
    formData.append('audio', blob, `recording.${ext}`);
    formData.append('userId', user.id);
    formData.append('meetingId', meetingId);
    formData.append('questionText', questionText);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/discussions/record`, {
        method: 'POST',
        body: formData,
      });
      const result = await response.json();
      console.log('STT Upload result:', result);
    } catch (err) {
      console.error('STT Upload error:', err);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const totalSteps = questionData.length; 
  const currentStep = currentIndex + 1;

  const handleStartTimer = () => {
    setIsTimerActive(true);
    setIsPaused(false);
    startRecording();
  };

  const handleTogglePause = () => {
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    
    if (mediaRecorderRef.current) {
      if (nextPaused) {
        mediaRecorderRef.current.pause();
      } else {
        mediaRecorderRef.current.resume();
      }
    }
  };

  const handleNextQuestion = () => {
    // 현재 질문의 녹음 중지 및 업로드
    stopRecordingAndUpload(currentData.question);

    setIsTimerActive(false);
    setIsPaused(false);
    setTimeLeft(initialTime);

    if (currentIndex < questionData.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      const meetingId = localStorage.getItem('current_meeting_id') || '1';
      navigate(`/review/detail/${meetingId}`);
    }
  };

  return (
    <div className="meet-page">
      <MeetHeader 
        currentStep={currentStep} 
        totalSteps={totalSteps} 
        hideCenter={false} 
      />

      <main className="meet-content">
        <div className="question-section">
          {currentData.source && (
            <div className="meet-book-tag body-B02_SB">
              {`[${currentData.source.replace(' 中', '')}]`}
            </div>
          )}
          
          <h1 className="meet-question">
            {currentData.question}
          </h1>

          {(currentData.context || currentData.quote) && (
            <div className="meet-context-box">
              {currentData.context && (
                <p className="meet-context body-B01_R">
                  {currentData.context}
                </p>
              )}
              {currentData.quote && (
                <div className="quote-section">
                  <div className="quote-bar"></div>
                  <p className="quote-text body-B02_R">
                    {currentData.quote}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {isTimerActive ? (
          <div className="timer-section">
            <div className="timer-display">{formatTime(timeLeft)}</div>
            <div className="active-button-group">
              <button className="nav-button secondary body-B01_B" onClick={handleTogglePause}>
                {isPaused ? <PlayIcon /> : <PauseIcon />}
                {isPaused ? '재개' : '일시정지'}
              </button>
              <button className="record-start-button body-B01_B" onClick={handleNextQuestion}>
                {currentIndex === questionData.length - 1 ? '회고록 생성하기' : '다음 질문으로 넘어가기'}
                <RightArrowIcon />
              </button>
            </div>
          </div>
        ) : (
          <div className="start-section">
            <button className="record-start-button body-B01_B" onClick={handleStartTimer}>
              녹음 및 타이머 시작
            </button>
          </div>
        )}
      </main>

      {!isTimerActive && (
        <div className="meet-illustration">
          <img src={illustImg} alt="illustration" />
        </div>
      )}
    </div>
  );
};

export default MeetPage;
