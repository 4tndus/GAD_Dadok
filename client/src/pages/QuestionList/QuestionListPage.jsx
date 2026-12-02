import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import axios from 'axios';
import Gnb from '../../components/common/GNB';
import SideBar from '../../components/common/SideBar';
import QuestionCard from '../../components/QuestionCard';
import QuestionRetroModal from '../../components/common/QuestionRetroModal';
import './QuestionListPage.css';

const QuestionListPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const targetMeetingId = location.state?.meeting_id || localStorage.getItem('current_meeting_id');
  const pendingKey = targetMeetingId ? `pending_questions_${targetMeetingId}` : 'pending_questions';
  
  let hasApiData = false;
  try {
    const saved = localStorage.getItem(pendingKey);
    hasApiData = (location.state?.apiData && location.state.apiData.length > 0) || 
                 (saved && JSON.parse(saved) && JSON.parse(saved).length > 0);
  } catch (e) {
    hasApiData = false;
  }

  // 💡 [수동 URL 진입 차단 가드] 정식 질문 추출 데이터가 없거나 로컬 캐시도 없는 비정상적 URL 진입 시 즉시 메인으로 리다이렉트
  if (!hasApiData) {
    return <Navigate to="/main" replace />;
  }
  
  // 🚩 이전 페이지에서 넘어온 데이터 수신 혹은 로컬 스토리지에서 복구
  const [apiData, setApiData] = useState(location.state?.apiData || []);
  const [meetingId, setMeetingId] = useState(targetMeetingId);

  useEffect(() => {
    if (!meetingId) return;
    const pendingKey = `pending_questions_${meetingId}`;
    if ((!apiData || apiData.length === 0) && localStorage.getItem(pendingKey)) {
      const savedData = JSON.parse(localStorage.getItem(pendingKey));
      setApiData(savedData);
    }
  }, [apiData, meetingId]);

  const [selectedMode, setSelectedMode] = useState('5min'); // Default to '5min'
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [bookQuestions, setBookQuestions] = useState([]);

  // 백엔드 응답 데이터를 프론트엔드 상태 구조로 매핑하는 함수
  const mapApiDataToState = (data) => {
    if (!data || data.length === 0) return [];
    return data.map((bookEntry, bookIdx) => {
      return {
        id: bookIdx + 1, // 고유 가상 ID
        bookInfo: {
          title: bookEntry.book_title || '제목 없음',
          author: bookEntry.author || '작가 미상',
          thumbnail: bookEntry.thumbnail || 'https://via.placeholder.com/150?text=No+Image'
        },
        questions: (bookEntry.questions || []).map((q, qIdx) => ({
          id: (bookIdx + 1) * 1000 + qIdx, // 고유 가상 ID
          question: q.question,
          context: q.context || '',
          description: q.passage || '',
          tags: Array.isArray(q.participants) ? q.participants : [],
          isChecked: false
        }))
      };
    });
  };

  // 💡 [안전장치] 넘어온 apiData가 변경되거나 로드될 때만 동적으로 세팅 + 알라딘 API 보정
  useEffect(() => {
    const fetchAndMapData = async () => {
      if (!apiData || apiData.length === 0) return;
      
      const initialMapped = mapApiDataToState(apiData);
      setBookQuestions(initialMapped); // 일단 매핑된 데이터로 기본 렌더링

      // 알라딘 API를 이용해 책 상세 정보(작가, 썸네일) 보정
      try {
        const updatedBooks = await Promise.all(
          initialMapped.map(async (book) => {
            try {
              const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/books/search`, {
                params: { keyword: book.bookInfo.title }
              });
              if (res.data.success && res.data.data.length > 0) {
                const info = res.data.data[0];
                return {
                  ...book,
                  bookInfo: {
                    ...book.bookInfo,
                    author: info.author || book.bookInfo.author,
                    thumbnail: info.cover || book.bookInfo.thumbnail
                  }
                };
              }
            } catch (err) {
              console.error(`[Aladin API] "${book.bookInfo.title}" 정보 조회 실패:`, err);
            }
            return book;
          })
        );
        setBookQuestions(updatedBooks);
      } catch (globalErr) {
        console.error('도서 정보 보정 중 에러 발생:', globalErr);
      }
    };

    fetchAndMapData();
  }, [apiData]);

  // 선택 모드에 따른 목표 개수
  const targetCount = selectedMode === '5min' ? 12 : 6;
  
  // 현재 선택된 총 질문 개수 계산
  const selectedCount = bookQuestions.reduce((total, book) => {
    return total + book.questions.filter(q => q.isChecked).length;
  }, 0);

  // 질문 선택/해제 토글 핸들러
  const handleToggleQuestion = (bookId, questionId) => {
    setBookQuestions(prev => prev.map(book => {
      if (book.id === bookId) {
        return {
          ...book,
          questions: book.questions.map(q => {
            if (q.id === questionId) {
              // 이미 선택된 것을 해제하는 것은 항상 허용
              if (q.isChecked) {
                return { ...q, isChecked: false };
              }
              // 새로 선택하려는 경우, 현재 선택된 개수가 목표 개수보다 적을 때만 허용
              if (selectedCount < targetCount) {
                return { ...q, isChecked: true };
              }
            }
            return q;
          })
        };
      }
      return book;
    }));
  };

  const progressPercentage = Math.min((selectedCount / targetCount) * 100, 100);
  const isReady = selectedCount >= targetCount;

  // 모드 변경 핸들러
  const handleModeChange = (mode) => {
    setSelectedMode(mode);
    // 모드 변경 시 모든 질문 선택 해제
    setBookQuestions(prev => prev.map(book => ({
      ...book,
      questions: book.questions.map(q => ({ ...q, isChecked: false }))
    })));
  };

  // 회고 시작하기 핸들러
  const handleStartRetrospective = () => {
    if (!isReady) return;
    setIsModalOpen(true);
  };

  // 최종 확인 시 백엔드 저장 API 호출 후 페이지 이동
  const handleConfirmStartRetrospective = async () => {
    setIsModalOpen(false);

    // 1. 체크된 질문들만 골라내어 백엔드 규격으로 재가공
    const selectedQuestionsData = bookQuestions.flatMap(book => 
      book.questions
        .filter(q => q.isChecked)
        .map(q => ({
          book_title: book.bookInfo.title,
          question: q.question,
          context: q.context,
          passage: q.description,
          participants: q.tags
        }))
    );

    try {
      // 2. 백엔드 저장 API 호출
      await axios.post(`${import.meta.env.VITE_API_URL}/api/questions/save`, {
        meeting_id: Number(meetingId),
        selectedQuestions: selectedQuestionsData
      });

      // 🚩 성공 시 대기 중인 질문 상태 제거 (MainPage 리다이렉트 방지)
      if (meetingId) {
        localStorage.removeItem(`pending_questions_${meetingId}`);
      }

      // 3. 성공 시 다음 페이지로 이동 (기존 로직 유지)
      const navigationQuestions = selectedQuestionsData.map(q => ({
        question: q.question,
        context: q.context,
        quote: q.passage || "",
        source: q.book_title + " 中"
      }));

      navigate('/meet', { 
        state: { 
          questions: navigationQuestions,
          mode: selectedMode 
        } 
      });

    } catch (error) {
      console.error('질문 저장 중 에러 발생:', error);
      alert('질문을 저장하는 중 문제가 발생했습니다. 다시 시도해 주세요.');
    }
  };

  // 💡 데이터가 매핑되어 로드되는 동안 로딩 스피너 표시
  if (bookQuestions.length === 0) {
    return (
      <div className="loading-overlay" style={{
        position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
        backgroundColor: '#F7F7F7', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', zIndex: 9999
      }}>
        <div className="spinner" style={{
          width: '50px', height: '50px', border: '5px solid #E6E5E5',
          borderTop: '5px solid #F8675A', borderRadius: '50%',
          animation: 'spin 1s linear infinite', marginBottom: '20px'
        }} />
        <style>{`
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        `}</style>
        <div className="body-B02_R" style={{ color: '#565454' }}>
          아젠다를 구성하고 있습니다...
        </div>
      </div>
    );
  }

  return (
    <div className="question-list-page">
      <Gnb />
      <div className="page-layout">
        <SideBar />
        <main className="main-content">
          <div className="toolbar-section">
            <div className="toolbar-top">
              <div className="toolbar-info">
                <h1 className="Title-T04_B">AI 맞춤형 아젠다 준비 완료!</h1>
                <p className="body-B01_R text-gray-600">멤버들의 독서 기록을 바탕으로 질문들을 추출했어요. 총 60분의 회고를 어떤 방식으로 진행할까요?</p>
              </div>
              <button 
                className={`start-button ${isReady ? 'active' : ''} body-B02_SB`} 
                disabled={!isReady}
                onClick={handleStartRetrospective}
              >
                회고 시작하기
              </button>
            </div>

            <div className="toggle-wrapper">
              <div className="toggle-container">
                <button 
                  className={`toggle-item ${selectedMode === '5min' ? 'active' : ''}`}
                  onClick={() => handleModeChange('5min')}
                >
                  <span className="body-B03_SB">질문당 5분 (12개)</span>
                </button>
                <button 
                  className={`toggle-item ${selectedMode === '10min' ? 'active' : ''}`}
                  onClick={() => handleModeChange('10min')}
                >
                  <span className="body-B03_SB">질문당 10분 (6개)</span>
                </button>
              </div>
            </div>

            <div className="progress-section">
              <div className="progress-count body-B02_SB">
                <span className="current">{selectedCount}</span>
                <span className="total">/{targetCount}개</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${progressPercentage}%` }}></div>
              </div>
            </div>
          </div>

          <div className="questions-grid">
            {bookQuestions.map((book) => (
              <div key={book.id} className="book-question-group">
                <div className="book-header-card">
                  <div className="book-thumbnail-overlay">
                    <img src={book.bookInfo.thumbnail} alt={book.bookInfo.title} />
                  </div>
                  <div className="book-meta">
                    <h2 className="Title-T05_SB">{book.bookInfo.title}</h2>
                    <p className="body-B02_R text-gray-600">{book.bookInfo.author}</p>
                  </div>
                </div>
                <div className="question-cards-list">
                  {book.questions.map((q) => (
                    <QuestionCard 
                      key={q.id}
                      question={q.question}
                      context={q.context}
                      description={q.description}
                      tags={q.tags}
                      isChecked={q.isChecked}
                      onClick={() => handleToggleQuestion(book.id, q.id)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
      <QuestionRetroModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onConfirm={handleConfirmStartRetrospective} 
      />
    </div>
  );
};

export default QuestionListPage;