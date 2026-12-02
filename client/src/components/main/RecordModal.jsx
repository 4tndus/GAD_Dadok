import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './RecordModal.css';

// 🚩 클라이언트 사이드 이미지 압축 헬퍼 함수 (CORS 및 413 Payload Too Large 문제 방지)
const compressImage = (file, maxWidth = 1200, maxHeight = 1200, quality = 0.8) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // 항상 jpeg 포맷으로 압축하여 크기를 최소화
        const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedBase64);
      };
      img.onerror = (error) => reject(error);
    };
    reader.onerror = (error) => reject(error);
  });
};

function RecordModal({ isOpen, onClose, selectedBook, bookList = [], onRegisterSuccess, mode = 'create', initialData = null }) {
  // 🚩 수정: 여러 권 배열([])에서 단일 선택(null 또는 객체)으로 변경
  const [selectedBookItem, setSelectedBookItem] = useState(null); 
  const [inputType, setInputType] = useState('direct'); // 'direct' 또는 'photo'
  const [recordText, setRecordText] = useState('');
  const [commentText, setCommentText] = useState('');
  const [isOcrLoading, setIsOcrLoading] = useState(false);
  const fileInputRef = useRef(null);

  // 모달이 열릴 때 메인에서 선택한 책 정보를 동기화
  useEffect(() => {
    if (isOpen) {
      if (mode === 'edit' && initialData) {
        // 수정 모드일 때 초기값 세팅
        const book = bookList.find(b => b.id === initialData.book_id || b.title === initialData.book_title);
        setSelectedBookItem(book || null);
        setRecordText(initialData.passage || '');
        setCommentText(initialData.comment_text || '');
        setInputType('direct');
      } else {
        // 등록 모드일 때 초기값 세팅
        const initialBook = selectedBook && selectedBook !== '전체' 
          ? bookList.find(b => b.title === selectedBook) 
          : null;
        setSelectedBookItem(initialBook);
        setRecordText('');
        setCommentText('');
        setInputType('direct');
      }
      setIsOcrLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const processOcrFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('이미지 파일만 업로드할 수 있습니다.');
      return;
    }

    setIsOcrLoading(true);
    setRecordText('이미지에서 텍스트를 분석 중입니다...');

    try {
      // 클라이언트 사이드 이미지 압축 수행
      const compressedBase64 = await compressImage(file, 1200, 1200, 0.8);
      
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/ocr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: compressedBase64, format: 'jpeg' })
      });

      if (response.ok) {
        const data = await response.json();
        setRecordText(data.text);
        setInputType('direct'); // 🚩 추가: 인식이 완료되면 자동으로 직접 입력 칸으로 전환
      } else {
        const error = await response.json();
        alert(`OCR 인식 실패: ${error.error || '알 수 없는 오류'}`);
        setRecordText('');
      }
    } catch (error) {
      console.error('OCR API Error:', error);
      alert('OCR 서버와 통신 중 문제가 발생했습니다.');
      setRecordText('');
    } finally {
      setIsOcrLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    processOcrFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (isOcrLoading) return;
    const file = e.dataTransfer.files[0];
    processOcrFile(file);
  };

  const toggleBook = (book) => {
    // 🚩 수정: 누른 책이 이미 선택된 책이면 선택 해제(null), 아니면 해당 책으로 교체
    setSelectedBookItem(prev => prev && prev.id === book.id ? null : book);
  };

  // 🚩 등록 활성화 조건: 책이 선택되어 있고(null 아님) + 코멘트 작성
  const isReadyToRegister = !!selectedBookItem && commentText.trim().length > 0;

  const handleRegister = async () => {
    if (!isReadyToRegister) return;

    try {
      const user = JSON.parse(localStorage.getItem('user'));
      const meetingId = localStorage.getItem('current_meeting_id');

      if (!user || !user.id || !meetingId) {
        alert('사용자 정보나 모임 정보를 찾을 수 없습니다.');
        return;
      }

      const recordData = {
        meeting_id: meetingId,
        user_id: user.id,
        book_id: selectedBookItem.id,
        passage: recordText,
        comment_text: commentText,
        input_type: inputType
      };

      const url = mode === 'edit' 
        ? `${import.meta.env.VITE_API_URL}/api/records/${initialData.id}`
        : `${import.meta.env.VITE_API_URL}/api/records`;
      
      const method = mode === 'edit' ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(recordData),
      });

      const contentType = response.headers.get("content-type");

      if (response.ok) {
        const result = await response.json();
        onRegisterSuccess(mode === 'edit' ? 'edit' : 'create');
        onClose();
      } else {
        let errorMessage = '알 수 없는 오류';
        try {
          if (contentType && contentType.includes("application/json")) {
            const errorData = await response.json();
            errorMessage = errorData.error || errorData.message || errorMessage;
          } else {
            errorMessage = await response.text();
          }
        } catch (e) {
          console.error('Error parsing error response:', e);
        }
        
        alert(`${mode === 'edit' ? '수정' : '등록'} 실패 (상태 코드 ${response.status}): ${errorMessage}`);
      }
    } catch (error) {
      console.error('API 요청 중 상세 에러 발생:', error);
      alert(`서버와 통신 중 문제가 발생했습니다.\n에러 내용: ${error.message}`);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          className="modal-overlay" 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div 
            className="record-modal-container" 
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          >
            
            <div className="record-modal-header">
              <button className="record-close-btn" onClick={onClose}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M18 6L6 18M6 6L18 18" stroke="#A5A4A4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>

            {mode === 'create' && (
              <>
                <div className="record-title-area">
                  <h2 className="record-title">책을 읽으며 떠오른 생각을 남겨주세요</h2>
                  <p className="record-subtitle">기록하신 내용은 모임 전까지 작성자 본인에게만 공개됩니다</p>
                </div>
                <div className="record-divider"></div>
              </>
            )}

            <div className="modal-scroll-content">
              {/* 1. 선택 독서 */}
              <div className="form-section">
                <div className="label-wrapper">
                  <span className="section-label-text">선택 독서</span>
                  <svg width="7" height="7" viewBox="0 0 7 7" fill="none"><path d="M3.952 2.336L6.128 1.632L6.544 2.944L4.384 3.632L5.792 5.552L4.704 6.4L3.28 4.448L1.84 6.4L0.784 5.536L2.176 3.632L0 2.944L0.432 1.632L2.592 2.336L2.576 0H3.968L3.952 2.336Z" fill="#F8675A"/></svg>
                </div>
                <div className="record-book-tag-grid">
                  {bookList.map(book => (
                    <button 
                      key={book.id} 
                      className={`record-book-chip ${selectedBookItem && selectedBookItem.id === book.id ? 'active' : ''}`} 
                      onClick={() => toggleBook(book)}
                    >
                      {book.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. 독서 구절 (필수 아님) */}
              <div className="form-section">
                <div className="label-wrapper">
                  <span className="section-label-text">독서 구절</span>
                </div>
                <div className="toggle-container-box">
                  <button className={`toggle-btn ${inputType === 'direct' ? 'active' : ''}`} onClick={() => setInputType('direct')}>직접 입력</button>
                  <button className={`toggle-btn ${inputType === 'photo' ? 'active' : ''}`} onClick={() => setInputType('photo')}>사진 인식</button>
                </div>

                {inputType === 'direct' ? (
                  <textarea
                    className="record-textarea small"
                    placeholder="기록하고 싶은 독서 구절을 기록하세요"
                    value={recordText}
                    onChange={(e) => setRecordText(e.target.value)}
                    disabled={isOcrLoading}
                  />
                ) : (
                  <div 
                    className="photo-upload-wrapper"
                    onClick={() => !isOcrLoading && fileInputRef.current.click()}
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      style={{ display: 'none' }} 
                      accept="image/*" 
                      onChange={handleFileChange} 
                    />
                    <div className="upload-icon-container">
                      <svg className="icon-doc" width="30" height="35" viewBox="0 0 30 35" fill="none"><rect width="29.8125" height="34.875" rx="4" fill="#F2F1F1"/><path d="M6.75 7.3125H23.625" stroke="#D7D7D7" strokeWidth="1.4" strokeLinecap="round"/><path d="M6.75 11.8125H23.625" stroke="#D7D7D7" strokeWidth="1.4" strokeLinecap="round"/><path d="M6.75 16.3125H18.5625" stroke="#D7D7D7" strokeWidth="1.4" strokeLinecap="round"/></svg>
                      <svg className="icon-arrow" width="13" height="13" viewBox="0 0 13 13" fill="none"><circle cx="6.1875" cy="6.1875" r="6.1875" fill="#C1C0C0"/><path d="M6.1875 3.375V8.71875M8.4375 5.68125L6.1875 3.375L3.9375 5.68125" stroke="#FAFAFA" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    </div>
                    <p className="upload-text">
                      {isOcrLoading ? '텍스트를 추출하는 중입니다...' : '마우스로 파일을 끌어오거나, 클릭해 업로드하세요'}
                    </p>
                  </div>
                )}
              </div>

              {/* 3. 코멘트 작성 */}
              <div className="form-section">
                <div className="label-wrapper">
                  <span className="section-label-text">코멘트 작성</span>
                  <svg width="7" height="7" viewBox="0 0 7 7" fill="none"><path d="M3.952 2.336L6.128 1.632L6.544 2.944L4.384 3.632L5.792 5.552L4.704 6.4L3.28 4.448L1.84 6.4L0.784 5.536L2.176 3.632L0 2.944L0.432 1.632L2.592 2.336L2.576 0H3.968L3.952 2.336Z" fill="#F8675A"/></svg>
                </div>
                <div className="comment-input-wrapper">
                  <textarea
                    className="record-textarea large"
                    placeholder="기록한 독서 구절에 대한 코멘트를 남겨주세요"
                    maxLength={500}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                  <span className="char-counter">{commentText.length}/500자</span>
                </div>
              </div>
            </div>

            {/* 하단 버튼 */}
            <div className="modal-footer-buttons">
              <button className="btn-cancel" onClick={onClose}>취소</button>
              <button 
                className={`btn-submit ${isReadyToRegister && !isOcrLoading ? 'active' : ''}`}
                disabled={!isReadyToRegister || isOcrLoading}
                onClick={handleRegister}
              >
                {isOcrLoading ? '처리 중...' : mode === 'edit' ? '수정하기' : '등록하기'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default RecordModal;