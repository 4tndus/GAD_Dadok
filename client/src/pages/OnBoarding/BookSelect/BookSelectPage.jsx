import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import LoginGNB from '../../../components/common/LoginGNB';
import SearchBar from '../../../components/common/SearchBar';
import BookInfo from '../../../components/common/BookInfo';
import Toast from '../../../components/common/Toast';
import './BookSelectPage.css';

const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
};

const BookSelectPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const meetingId = localStorage.getItem('current_meeting_id');
  const hasMeeting = meetingId && meetingId !== 'null' && meetingId !== 'undefined';
  const urlFlowType = location.state?.flowType;

  // 💡 [수동 URL 진입 차단 가드] 
  // 이미 가입된 모임이 존재함에도 불구하고 재선택(reselect)/가입(join)/생성(create) flow가 아니거나 main에서 온 것이 아니면 메인으로 튕겨냄
  if (hasMeeting && urlFlowType !== 'reselect' && urlFlowType !== 'join' && urlFlowType !== 'create' && location.state?.from !== 'main' && !sessionStorage.getItem('temp_group_name')) {
    return <Navigate to="/main" replace />;
  }

  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const [searchResults, setSearchResults] = useState([]);
  const [selectedBookId, setSelectedBookId] = useState(null);
  const [searchedTerm, setSearchedTerm] = useState(''); // 검색 결과 헤더용
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const scrollRef = useRef(null);

  // flowType에 따른 단계 표시 (참여: 2/2, 생성: 3/3)
  const flowType = location.state?.flowType || 'create'; 
  const progressText = flowType === 'join' ? "2/2" : "3/3"; 

  const handleClear = () => {
    setSearchTerm('');
    setSearchResults([]);
    setSelectedBookId(null);
    setSearchedTerm('');
    setHasSearched(false);
  };

  const handleSearch = async (term) => {
    if (!term.trim()) {
      handleClear();
      return;
    }
    
    setSearchedTerm(term);
    setSelectedBookId(null); 
    setIsLoading(true);
    setHasSearched(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/books/search?keyword=${encodeURIComponent(term)}`);
      const result = await response.json();

      if (result.success && result.data) {
        const mappedBooks = result.data.map((book) => ({
          id: book.isbn, 
          title: book.title,
          author: book.author,
          publisher: book.publisher,
          coverImage: book.cover,
          isbn: book.isbn // 원본 ISBN 유지
        }));
        
        setSearchResults(mappedBooks);
      } else {
        setSearchResults([]);
      }
    } catch (error) {
      console.error('프론트엔드 검색 요청 에러:', error);
      setToastMsg('도서 검색 중 오류가 발생했어요.');
      setSearchResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    handleSearch(debouncedSearchTerm);
  }, [debouncedSearchTerm]);

  // 검색 결과가 바뀔 때마다 스크롤 위치를 맨 앞으로 리셋
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = 0;
    }
  }, [searchResults]);

  const handleBookSelect = (bookId) => {
    setSelectedBookId(prevId => prevId === bookId ? null : bookId);
  };

  const handleScroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = 160 + 18; // 책 너비(160) + 간격(18)
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  // base64 데이터를 File 객체로 변환하는 헬퍼
  const dataURLtoFile = (dataurl, filename) => {
    if (!dataurl || !dataurl.startsWith('data:')) return null;
    let arr = dataurl.split(','), mime = arr[0].match(/:(.*?);/)[1],
        bstr = atob(arr[1]), n = bstr.length, u8arr = new Uint8Array(n);
    while(n--){
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, {type:mime});
  };
  
  // ★ [수정] 모든 정보를 한 번에 서버에 저장하는 함수
  const handleBookSubmit = async () => {
    if (!selectedBookId) return;

    const selectedBook = searchResults.find(b => b.id === selectedBookId);
    if (!selectedBook) return;

    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (!user || !user.id) {
        setToastMsg('사용자 정보를 찾을 수 없어요.');
        return;
      }

      const hasSeenMain = localStorage.getItem('has_seen_main') === 'true';

      // 1. 신규 유저인 경우 모든 정보를 취합하여 원자적 API 호출
      if (!hasSeenMain) {
        // 프로필 정보 (sessionStorage)
        const profilePreview = sessionStorage.getItem('temp_profile_preview');
        const serviceAgreed = sessionStorage.getItem('temp_service_agreed');
        const privacyAgreed = sessionStorage.getItem('temp_privacy_agreed');
        const marketingAgreed = sessionStorage.getItem('temp_marketing_agreed');

        let profile_image = null;
        if (profilePreview && profilePreview.startsWith('data:')) {
          profile_image = profilePreview;
        }

        // 모임 정보
        const flow = location.state?.flowType || 'create';
        let meeting_name = null;
        let max_participants = null;
        let invite_code = null;
        let meeting_image = null;
        let meeting_id = null;

        if (flow === 'create') {
          meeting_name = sessionStorage.getItem('temp_group_name');
          max_participants = sessionStorage.getItem('temp_participant_count');
          invite_code = sessionStorage.getItem('temp_invite_code');
          
          const groupPreview = sessionStorage.getItem('temp_group_preview');
          if (groupPreview && groupPreview.startsWith('data:')) {
            meeting_image = groupPreview;
          }
        } else {
          meeting_id = location.state?.meetingId || sessionStorage.getItem('temp_meeting_id');
        }

        const payload = {
          userId: user.id,
          name: user.name,
          profile_image,
          service_agreed: serviceAgreed === 'true' || serviceAgreed === true,
          privacy_agreed: privacyAgreed === 'true' || privacyAgreed === true,
          marketing_agreed: marketingAgreed === 'true' || marketingAgreed === true,
          flow,
          meeting_name,
          max_participants,
          invite_code,
          meeting_image,
          meeting_id,
          book: {
            isbn: selectedBook.isbn,
            title: selectedBook.title,
            author: selectedBook.author,
            cover: selectedBook.coverImage,
            publisher: selectedBook.publisher
          }
        };

        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/onboarding/complete`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Ignore-Error': 'true'
          },
          body: JSON.stringify(payload),
        });

        if (response.ok) {
          const data = await response.json();
          completeOnboarding(user, data.meeting_id, data.profile_image);
        } else {
          const errorData = await response.json();
          setToastMsg(errorData.message || '가입 처리 중 오류가 발생했어요.');
        }
        return;
      }

      // 2. 기존 유저인 경우 (메인에서 모임 추가)
      const flow = location.state?.flowType || 'create';
      let meeting_name = null;
      let max_participants = null;
      let invite_code = null;
      let meeting_image = null;
      let meeting_id = null;

      if (flow === 'create') {
        meeting_name = sessionStorage.getItem('temp_group_name');
        max_participants = sessionStorage.getItem('temp_participant_count');
        invite_code = sessionStorage.getItem('temp_invite_code');
        const groupPreview = sessionStorage.getItem('temp_group_preview');
        if (groupPreview && groupPreview.startsWith('data:')) {
          meeting_image = groupPreview;
        }
      } else {
        meeting_id = location.state?.meetingId || localStorage.getItem('current_meeting_id') || sessionStorage.getItem('temp_meeting_id');
      }

      const payload = {
        userId: user.id,
        name: user.name,
        flow,
        meeting_name,
        max_participants,
        invite_code,
        meeting_image,
        meeting_id,
        book: {
          isbn: selectedBook.isbn,
          title: selectedBook.title,
          author: selectedBook.author,
          cover: selectedBook.coverImage,
          publisher: selectedBook.publisher
        }
      };

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/onboarding/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Ignore-Error': 'true'
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        completeOnboarding(user, data.meeting_id, data.profile_image);
      } else {
        const errorData = await response.json();
        setToastMsg(errorData.message || '모임 추가 중 오류가 발생했어요.');
      }

    } catch (error) {
      console.error('Onboarding completion error:', error);
      setToastMsg('서버 연결에 실패했어요.');
    }
  };

  const completeOnboarding = (user, meetingId, profileImage) => {
    // 성공 시 세션 데이터 완전 정리
    sessionStorage.removeItem('temp_nickname');
    sessionStorage.removeItem('temp_profile_preview');
    sessionStorage.removeItem('temp_service_agreed');
    sessionStorage.removeItem('temp_privacy_agreed');
    sessionStorage.removeItem('temp_marketing_agreed');
    sessionStorage.removeItem('temp_meeting_id');
    sessionStorage.removeItem('temp_invite_code');
    sessionStorage.removeItem('temp_group_name');
    sessionStorage.removeItem('temp_participant_count');
    sessionStorage.removeItem('temp_group_preview');
    
    // 유저 정보 업데이트
    const finalMeetingId = meetingId || localStorage.getItem('current_meeting_id');
    const updatedUser = { 
      ...user, 
      meeting_id: finalMeetingId,
      profile_image: profileImage || user.profile_image
    };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    if (finalMeetingId) {
      localStorage.setItem('current_meeting_id', finalMeetingId);
    }
    
    const groupName = location.state?.groupName || sessionStorage.getItem('temp_group_name') || localStorage.getItem('current_meeting_name') || '나의 모임';
    localStorage.setItem('current_meeting_name', groupName);
    window.dispatchEvent(new Event('storage'));

    setToastMsg('등록이 완료되었어요!');
    setTimeout(() => navigate('/main', { replace: true }), 1500);
  };

  const isNextActive = selectedBookId !== null;

  return (
    <div className="book-select-container">
      <LoginGNB />

      <main className="book-select-main">
        <div className={`book-select-content-wrapper ${searchResults.length > 0 ? 'has-results' : ''}`}>
          {/* 단계 표시 (재선택 시에는 숨김) */}
          {flowType !== 'reselect' && (
            <div className="onboarding-step-indicator">
              <span className="step-text">{progressText}</span>
            </div>
          )}

          <div className="book-select-body">
            <div className="book-select-header-text">
              <h1 className="book-select-title">교환독서를 시작할 책을 골라볼까요?</h1>
            </div>

            <SearchBar 
              placeholder="도서명/ 작가명을 검색해 책을 추가할 수 있어요."
              value={searchTerm}
              onChange={setSearchTerm}
              onSearch={handleSearch}
              onClear={handleClear}
            />

            {isLoading ? (
              <div className="search-loading-container">
                <div className="loading-spinner"></div>
                <p className="loading-text">책을 찾고 있어요...</p>
              </div>
            ) : searchResults.length > 0 ? (
              <div className="search-results-section">
                <div className="search-results-header">
                  <div className="search-results-title">
                    <span className="searched-term">{searchedTerm}</span>
                    <span className="search-suffix"> 의 검색결과</span>
                  </div>
                  <div className="search-pagination-icons">
                    <button className="pagination-btn" onClick={() => handleScroll('left')}><ChevronLeftIcon /></button>
                    <button className="pagination-btn" onClick={() => handleScroll('right')}><ChevronRightIcon /></button>
                  </div>
                </div>
                <div className="search-results-list" ref={scrollRef}>
                  {searchResults.map((book, index) => (
                    <BookInfo
                      key={`${book.id}-${index}`}
                      {...book}
                      isSelected={selectedBookId === book.id}
                      onClick={() => handleBookSelect(book.id)}
                    />
                  ))}
                </div>
              </div>
            ) : hasSearched && searchedTerm ? (
              <div className="no-results-container">
                <p className="no-results-text">
                  <span>'{searchedTerm}'</span> 에 대한 검색 결과가 없어요.<br />
                  다른 검색어로 다시 시도해 보시겠어요?
                </p>
              </div>
            ) : null}
          </div>

          <div className="book-select-button-group">
            <button
              className={`book-select-start-btn ${isNextActive ? 'active' : 'disabled'}`}
              disabled={!isNextActive}
              onClick={handleBookSubmit}
            >
              시작하기
            </button>
          </div>
        </div>
      </main>
      {toastMsg && (
        <Toast message={toastMsg} onClose={() => setToastMsg('')} />
      )}
    </div>
  );
};

// Chevron 아이콘들
const ChevronLeftIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ChevronRightIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

export default BookSelectPage;
