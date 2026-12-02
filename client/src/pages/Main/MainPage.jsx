import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import './MainPage.css';
import BookList from '../../components/main/BookList';
import Comment from '../../components/main/Comment'; 
import ActionButtons from '../../components/main/ActionButtons'; 
import GNB from '../../components/common/GNB';
import SideBar from '../../components/common/SideBar';
import Toast from '../../components/common/Toast';
import RetrospectiveModal from '../../components/common/RetrospectiveModal';
import RecordModal from '../../components/main/RecordModal'; 
import DeleteConfirmModal from '../../components/common/DeleteConfirmModal';

// PNG 이미지 Import
import emptyIllustrationPng from '../../asset/illustrations/empty.png';
import recycleBooksPng from '../../asset/illustrations/recycle_books.png';

function MainPage() {
  const navigate = useNavigate();
  
  // 상태 관리
  const [isCycleFinished, setIsCycleFinished] = useState(false); // 🚩 한 사이클이 끝난 상태 여부 (기본값 false로 원복)
  const [isWaiting, setIsWaiting] = useState(true); // 기본적으로 대기 상태로 시작 (깜빡임 방지)

  const [comments, setComments] = useState([]);
  const [isRetroModalOpen, setIsRetroModalOpen] = useState(false);
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState(null);
  const [modalMode, setModalMode] = useState('create'); // 'create' or 'edit'
  const [editingRecord, setEditingRecord] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false); // AI 생성 중 로딩 상태
  const [isAiErrorModalOpen, setIsAiErrorModalOpen] = useState(false); // AI 에러 모달 상태
  const [currentSelectedBook, setCurrentSelectedBook] = useState('전체');
  const [bookList, setBookList] = useState([]);
  const [maxCount, setMaxCount] = useState(0);
  const [inviteCode, setInviteCode] = useState(['-', '-', '-', '-', '-']);
  const [meetingOwnerId, setMeetingOwnerId] = useState(null);
  const [meetingStatus, setMeetingStatus] = useState('RECORDING');
  const [memberCount, setMemberCount] = useState(0); // 🚩 실시간 멤버 수 감지용 상태 추가

  // 토스트 상태 관리
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState(""); 
  
  const user = JSON.parse(localStorage.getItem('user'));
  const currentUserId = user?.id;
  const meetingId = localStorage.getItem('current_meeting_id');

  // 🚩 뒤로가기 차단 로직: 메인 진입 후 온보딩 단계로 돌아가는 것 방지
  useEffect(() => {
    // 메인 페이지 진입 성공을 표시 (가입 완료 여부 판단용)
    localStorage.setItem('has_seen_main', 'true');

    // 현재 페이지를 히스토리에 한 번 더 밀어넣음
    window.history.pushState(null, null, window.location.href);
    
    const handlePopState = () => {
      // 뒤로가기 감지 시 다시 현재 페이지를 밀어넣어 이동을 막음
      window.history.pushState(null, null, window.location.href);
    };

    window.addEventListener('popstate', handlePopState);

    // 🚩 모임 삭제 후 토스트 표시 체크
    const shouldShowToast = localStorage.getItem('show_deleted_toast');
    if (shouldShowToast === 'true') {
      setToastMessage('모임이 삭제되었어요');
      setShowToast(true);
      localStorage.removeItem('show_deleted_toast');
    }

    // 🚩 모임 탈퇴 후 토스트 표시 체크
    const shouldShowLeftToast = localStorage.getItem('show_left_toast');
    if (shouldShowLeftToast === 'true') {
      setToastMessage('모임을 탈퇴했어요');
      setShowToast(true);
      localStorage.removeItem('show_left_toast');
    }
    
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  useEffect(() => {
    // 🚩 가입 완료 및 모임 소속 여부 체크
    // 모임 ID가 없으면 메인 페이지를 보여주지 않고 온보딩(역할 선택)으로 튕겨냄
    if (!meetingId) {
      navigate('/onboarding/role-select');
    }
  }, [meetingId, navigate]);

  const fetchMeetingData = useCallback(async () => {
    if (!meetingId) return;

    try {
      // 1. 모임 상세 정보 가져오기 (인원 수 및 초대코드 확인용)
      const meetingResponse = await fetch(`${import.meta.env.VITE_API_URL}/api/meetings/${meetingId}`);
      let currentCount = 0;
      let maxCountVal = 0;
      let meetingData = null;

      if (meetingResponse.ok) {
        meetingData = await meetingResponse.json();
        
        // 🚩 [새로고침/튕김 방지] 만약 서버 상태가 'PREPARING'인데 로컬 스토리지에 임시 질문(pending)이 없다면
        // 비정상적인 종료 상황이므로 클라이언트 진입 즉시 'RECORDING' 상태로 자동 복구합니다.
        const pendingKey = `pending_questions_${meetingId}`;
        if (meetingData.status === 'PREPARING' && !localStorage.getItem(pendingKey)) {
          console.log('[MainPage] 비정상적인 PREPARING 상태 및 질문 임시 데이터 유실 감지. 자동 복구 요청.');
          try {
            await axios.post(`${import.meta.env.VITE_API_URL}/api/questions/rollback-status`, {
              meeting_id: Number(meetingId)
            });
            meetingData.status = 'RECORDING';
          } catch (rollbackErr) {
            console.error('[MainPage] Status rollback failed:', rollbackErr);
          }
        }

        currentCount = meetingData.members?.length || 0;
        maxCountVal = meetingData.max_participants || 0;
        
        setMaxCount(maxCountVal);
        setMeetingOwnerId(meetingData.owner_id);
        setMeetingStatus(meetingData.status || 'RECORDING');
        setMemberCount(currentCount); // 🚩 초기 멤버 수 설정
        
        if (meetingData.invite_code) {
          setInviteCode(meetingData.invite_code.split(''));
        }

        // 🚩 [사이클 종료 체크] 회고록이 생성되었고, 내가 아직 이번 회차 책을 고르지 않았다면 종료 화면 노출
        const myMemberInfo = meetingData.members?.find(m => Number(m.id) === Number(currentUserId));
        if (meetingData.report_count > 0 && (!myMemberInfo || !myMemberInfo.book_id)) {
          setIsCycleFinished(true);
        } else {
          setIsCycleFinished(false);
        }
      }

      // 2. 코멘트 목록 가져오기 (백엔드에서 현재 활성 사이클 것만 필터링해서 줌)
      const recordsResponse = await fetch(`${import.meta.env.VITE_API_URL}/api/records/${meetingId}`);
      let hasCommentsVal = false;
      if (recordsResponse.ok) {
        const data = await recordsResponse.json();
        setComments(data);
        hasCommentsVal = data.length > 0;
      }

      // 🚩 [대기 상태 판단] 인원이 다 채워지지 않았더라도 현재 사이클에 기록(코멘트)이 존재하면 계속 진행 허용
      if (meetingData) {
        if (currentCount < maxCountVal) {
          setIsWaiting(!hasCommentsVal);
        } else {
          setIsWaiting(false);
        }
      }

      // 3. 모임 멤버들의 도서 목록 가져오기
      const booksResponse = await fetch(`${import.meta.env.VITE_API_URL}/api/meetings/${meetingId}/books`);
      if (booksResponse.ok) {
        const data = await booksResponse.json();
        setBookList(data); // Store full objects [{id, title, isbn, cover_image}, ...]
      }
    } catch (error) {
      console.error('Failed to fetch meeting data:', error);
    }
  }, [meetingId, currentUserId]);

  const fetchCommentsOnly = useCallback(async () => {
    if (!meetingId) return;
    try {
      const [recordsResponse, meetingResponse, booksResponse] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/api/records/${meetingId}`, { headers: { 'X-Ignore-Error': 'true' } }),
        fetch(`${import.meta.env.VITE_API_URL}/api/meetings/${meetingId}`, { headers: { 'X-Ignore-Error': 'true' } }),
        fetch(`${import.meta.env.VITE_API_URL}/api/meetings/${meetingId}/books`, { headers: { 'X-Ignore-Error': 'true' } }) // 🚩 실시간 책 목록 조회 추가
      ]);
      let hasCommentsVal = false;
      if (recordsResponse.ok) {
        const data = await recordsResponse.json();
        setComments(data);
        hasCommentsVal = data.length > 0;
      }
      if (booksResponse.ok) {
        const booksData = await booksResponse.json();
        setBookList(booksData); // 🚩 실시간 책 목록 업데이트
      }
      if (meetingResponse.ok) {
        const meetingData = await meetingResponse.json();
        setMeetingStatus(meetingData.status || 'RECORDING');
        
        const currentCount = meetingData.members?.length || 0;
        const maxCountVal = meetingData.max_participants || 0;

        // 🚩 [사이클 종료 체크] 회고록이 생성되었고, 내가 아직 이번 회차 책을 고르지 않았다면 종료 화면 노출
        const myMemberInfo = meetingData.members?.find(m => Number(m.id) === Number(currentUserId));
        if (meetingData.report_count > 0 && (!myMemberInfo || !myMemberInfo.book_id)) {
          setIsCycleFinished(true);
        } else {
          setIsCycleFinished(false);
        }

        // 🚩 [대기 상태 판단] 인원이 다 채워지지 않았더라도 현재 사이클에 기록(코멘트)이 존재하면 계속 진행 허용
        if (currentCount < maxCountVal) {
          setIsWaiting(!hasCommentsVal);
        } else {
          setIsWaiting(false);
        }

        // 🚩 멤버 수의 변경이 감지되면 이벤트를 발생시켜 GNB 및 SideBar 동기화 유도
        setMemberCount(prevCount => {
          if (prevCount > 0 && prevCount !== currentCount) {
            window.dispatchEvent(new CustomEvent('meetingUpdate', { detail: { type: 'memberChange' } }));
          }
          return currentCount;
        });
      }
    } catch (error) {
      console.error('Failed to fetch comments and status:', error);
    }
  }, [meetingId, currentUserId]);

  useEffect(() => {
    fetchMeetingData();

    // 코멘트 작성/수정 모달이 열려있지 않을 때만 실시간 코멘트만 3초 간격으로 폴링(Polling) 수행
    let intervalId = null;
    if (!isRecordModalOpen) {
      intervalId = setInterval(() => {
        fetchCommentsOnly();
      }, 3000);
    }

    // 사이드바에서 모임 변경 및 모임 수정 완료 시 재로딩
    const handleStorage = () => {
      fetchMeetingData();
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('meetingUpdate', handleStorage);
    
    return () => {
      if (intervalId) clearInterval(intervalId);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('meetingUpdate', handleStorage);
    };
  }, [fetchMeetingData, fetchCommentsOnly, isRecordModalOpen]);

  // 🚩 시간 표시 변환 함수 추가
  const formatTime = (dateStr) => {
    const now = new Date();
    const past = new Date(dateStr);
    const diffMs = now - past;
    const diffMin = Math.floor(diffMs / (1000 * 60));
    const diffHour = Math.floor(diffMs / (1000 * 60 * 60));

    if (diffMin < 1) return '방금 전';
    if (diffMin < 60) return `${diffMin}분 전`;
    if (diffHour < 5) return `${diffHour}시간 전`;
    
    // 5시간 이상이면 날짜 표시 (예: 6/07)
    const month = past.getMonth() + 1;
    const day = String(past.getDate()).padStart(2, '0');
    return `${month}/${day}`;
  };

  // 데이터를 유저와 책별로 그룹화 (연속된 경우만 그룹화)
  const groupComments = (records) => {
    if (!records || records.length === 0) return [];

    // 최신순 정렬 (내림차순)
    const sortedRecords = [...records].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    const groups = [];
    let currentGroup = null;

    sortedRecords.forEach((record, index) => {
      const timeStr = formatTime(record.created_at);
      
      const log = {
        id: record.id,
        text: record.comment_text,
        passage: record.passage,
        charCount: record.comment_text.length,
        time: timeStr,
        originalIndex: index + 1 // 전체에서의 순서 (넘버)
      };

      // 이전 기록과 같은 유저 & 같은 책인 경우에만 같은 그룹으로 묶음
      if (currentGroup && 
          currentGroup.user.id === record.user_id && 
          currentGroup.book.title === record.book_title) {
        currentGroup.logs.push(log);
      } else {
        currentGroup = {
          user: {
            nickname: record.user_name || '익명',
            id: record.user_id,
            profile_image: record.profile_image
          },
          book: {
            title: record.book_title,
            status: '독서 중',
            id: record.book_id
          },
          logs: [log]
        };
        groups.push(currentGroup);
      }
    });
    return groups;
  };

  const groupedComments = groupComments(comments);
  
  const filteredComments = currentSelectedBook === '전체' 
    ? groupedComments 
    : groupedComments.filter(group => group.book.title === currentSelectedBook);
  const hasComments = filteredComments.length > 0;

  const handleCopyCode = () => {
    const codeString = inviteCode.join('');
    navigator.clipboard.writeText(codeString).then(() => {
      setToastMessage("초대 코드를 복사했어요");
      setShowToast(true);
    });
  };

  const handleRetroClick = () => setIsRetroModalOpen(true);

  const handleEditClick = (log, book) => {
    setModalMode('edit');
    setEditingRecord({
      id: log.id,
      passage: log.passage,
      comment_text: log.text, // RecordModal은 comment_text를 사용함
      book_id: book.id,
      book_title: book.title
    });
    setIsRecordModalOpen(true);
  };

  const handleOpenRecordModal = () => {
    setModalMode('create');
    setEditingRecord(null);
    setIsRecordModalOpen(true);
  };

  const handleDeleteClick = (id) => {
    setRecordToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!recordToDelete) return;
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/records/${recordToDelete}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        setIsDeleteModalOpen(false);
        setRecordToDelete(null);
        setToastMessage("기록을 삭제했어요");
        setShowToast(true);
        fetchMeetingData();
      } else {
        alert('삭제 실패');
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('서버와 통신 중 문제가 발생했습니다.');
    }
  };

  // 🚩 AI 질문 생성 후 미선택 상태라면 질문 페이지로 강제 이동 (선택 유도)
  useEffect(() => {
    if (!meetingId) return;
    const pendingKey = `pending_questions_${meetingId}`;
    const pending = localStorage.getItem(pendingKey);
    if (pending) {
      console.log('[MainPage] 미선택 질문 발견, 질문 리스트 페이지로 이동합니다.');
      navigate('/questions', {
        state: {
          apiData: JSON.parse(pending),
          meeting_id: Number(meetingId)
        }
      });
    }
  }, [navigate, meetingId]);

  // 💡 [수정 완료] [네, 시작할게요] 최종 확인 시 백엔드 제미나이 API를 호출하고 데이터를 넘겨줍니다.
  const handleRetroConfirm = async () => {
    setIsRetroModalOpen(false);
    
    if (!meetingId) {
      alert("모임방 식별자(meeting_id)를 찾을 수 없습니다.");
      return;
    }

    try {
      setIsGenerating(true); // 로딩 시작
      console.log(`[MainPage] 백엔드 질문 추출 API 호출 시작. meeting_id: ${meetingId}`);
      
      // 5001번 포트 백엔드 서버로 AI 질문 추출 요청
      const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/questions/generate`, {
        meeting_id: Number(meetingId)
      });

      // 🚩 생성된 질문을 로컬 스토리지에 저장 (GNB 탭 전환 시 유도 목적)
      const pendingKey = `pending_questions_${meetingId}`;
      localStorage.setItem(pendingKey, JSON.stringify(response.data));

      // 추출된 데이터(response.data)와 meeting_id를 state에 정확히 바인딩하여 질문 리스트 페이지로 이동
      navigate('/questions', {
        state: {
          apiData: response.data,
          meeting_id: Number(meetingId)
        }
      });

    } catch (error) {
      console.error('[MainPage] AI 질문 생성 실패:', error);
      setIsAiErrorModalOpen(true);
      fetchMeetingData(); // 🚩 추가: 백엔드에서 롤백된 RECORDING 상태를 즉시 클라이언트에 동기화하여 버튼 활성화
    } finally {
      setIsGenerating(false); // 로딩 종료
    }
  };

  // 🚩 기록 완료 시 실행 핸들러
  const handleRecordSuccess = (mode) => {
    setIsRecordModalOpen(false);
    setToastMessage(mode === 'edit' ? "기록 수정을 완료했어요" : "독서 기록을 완료했어요");
    setShowToast(true);
    fetchMeetingData(); 
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', overflow: 'hidden', backgroundColor: '#F7F7F7', margin: 0 }}>
      
      <div style={{ flexShrink: 0 }}>
        <GNB />
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <div style={{ flexShrink: 0, height: '100%' }}>
          <SideBar />
        </div>

        <main style={{ flex: 1, backgroundColor: '#F7F7F7', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          <div style={{ width: '100%', flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div className="main-page-container">
              
              <div className="main-sticky-header">
                <section className="main-top-section">
                  <div className="title-and-buttons-wrapper">
                    <div className="title-wrapper">
                      {meetingStatus === 'PREPARING' ? (
                        <>
                          <div className="title-highlight-row">
                            <span className="title-highlight">모임장</span>
                            <span className="title-normal">이 회고 질문을 추출하고 있어요</span>
                          </div>
                          <div className="title-normal">잠시만 기다려 주세요</div>
                        </>
                      ) : meetingStatus === 'RETROSPECTIVE' ? (
                        <>
                          <div className="title-highlight-row">
                            <span className="title-highlight">모임장</span>
                            <span className="title-normal">의 화면을 보고 함께 회고를 진행해 주세요</span>
                          </div>
                          <div className="title-normal">회고 중에는 독서 기록을 작성할 수 없어요</div>
                        </>
                      ) : (
                        <>
                          <div className="title-highlight-row">
                            <span className="title-highlight">다독다독</span>
                            <span className="title-normal">에서</span>
                          </div>
                          <div className="title-normal">오늘의 독서를 기록해 보세요</div>
                        </>
                      )}
                    </div>

                    {!isWaiting && !isCycleFinished && (
                      <div className="action-buttons-container">
                         <ActionButtons 
                           isRetroActive={meetingStatus === 'RECORDING'} 
                           isOwner={Number(currentUserId) === Number(meetingOwnerId)}
                           meetingStatus={meetingStatus}
                           onRetroClick={handleRetroClick} 
                           onRecordClick={handleOpenRecordModal} 
                         /> 
                      </div>
                    )}
                  </div>
                </section>
                
                <section className="book-list-wrapper">
                   <BookList 
                     books={isCycleFinished ? [] : bookList} 
                     maxCount={maxCount}
                     activeTab={currentSelectedBook} 
                     onTabChange={setCurrentSelectedBook} 
                   />
                </section>
              </div>

              {isCycleFinished ? (
                <section className="cycle-finished-wrapper">
                  <div className="congrats-text">성공적인 회고를 축하드려요!</div>
                  <div className="next-step-text">다음 교환독서를 위해 함께 읽을 도서를 등록해 주세요</div>
                  <div className="cycle-illustration">
                    <img src={recycleBooksPng} alt="cycle-illustration" />
                  </div>
                  <button className="go-select-book-btn" onClick={() => navigate('/onboarding/book-select', { state: { flowType: 'reselect', meetingId: meetingId } })}>
                    책 고르러 가기
                  </button>
                </section>
              ) : isWaiting ? (
                <section className="waiting-wrapper">
                  <div className="waiting-title">
                    함께 교환 독서를 진행할 친구들에게 공유해요<br/>
                    멤버가 모두 들어오면 독서 기록이 시작돼요
                  </div>
                  <div className="invite-section">
                    <div className="invite-code-container" onClick={handleCopyCode}>
                      {inviteCode.map((char, index) => (
                        <div key={index} className="code-box">{char}</div>
                      ))}
                    </div>
                    <div className="copy-helper-text">코드를 누르면 복사할 수 있어요</div>
                  </div>
                </section>
              ) : !hasComments ? (
                <section className="empty-wrapper">
                  <div className="empty-illustration">
                    <img src={emptyIllustrationPng} alt="아직 남겨진 독서 기록이 없습니다." />
                  </div>
                  <div className="empty-text" style={{ whiteSpace: 'pre-wrap' }}>
                    {currentSelectedBook === '전체' 
                      ? '아직 남겨진 독서 기록이 없어요\n독서 중 회고하고 싶은 내용을 기록해 보세요'
                      : `‘${currentSelectedBook}’에 대한 기록이 아직 없어요\n첫 번째 기록을 남겨보세요`}
                  </div>
                </section>
              ) : (
                <section className="comment-list-wrapper">
                   {filteredComments.map((group, idx) => (
                     <Comment 
                       key={idx}
                       user={group.user}
                       book={group.book}
                       logs={group.logs}
                       isLocked={group.user.id !== currentUserId} // 내 글이 아니면 잠금
                       isRetroActive={meetingStatus === 'RECORDING'} // 회고 시작 시 수정/삭제 메뉴 숨김
                       onRefresh={fetchMeetingData}
                       onEditClick={handleEditClick}
                       onDeleteClick={handleDeleteClick}
                     />
                   ))}
                </section>
              )}
            </div>
          </div>
        </main>
      </div>

      <RetrospectiveModal 
        isOpen={isRetroModalOpen} 
        onClose={() => setIsRetroModalOpen(false)} 
        onConfirm={handleRetroConfirm}
      />

      <RecordModal 
        isOpen={isRecordModalOpen} 
        onClose={() => setIsRecordModalOpen(false)} 
        selectedBook={currentSelectedBook === '전체' ? '' : currentSelectedBook} 
        bookList={bookList}
        onRegisterSuccess={handleRecordSuccess}
        mode={modalMode}
        initialData={editingRecord}
      />

      <DeleteConfirmModal 
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      <AnimatePresence>
        {isAiErrorModalOpen && (
          <motion.div 
            className="ai-error-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsAiErrorModalOpen(false)}
          >
            <motion.div 
              className="ai-error-modal"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-content">
                <h2 className="modal-title">AI 오류 발생</h2>
                <p className="modal-message">
                  AI 오류가 발생하였습니다.<br/>
                  다시 시도해주세요.
                </p>
              </div>
              <div className="modal-footer">
                <button className="confirm-btn" onClick={() => setIsAiErrorModalOpen(false)}>
                  확인
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {isGenerating && (
        <div className="loading-overlay" style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(255, 255, 255, 0.8)', display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', zIndex: 9999
        }}>
          <div className="spinner" style={{
            width: '50px', height: '50px', border: '5px solid #F3F3F3',
            borderTop: '5px solid #5A473D', borderRadius: '50%',
            animation: 'spin 1s linear infinite', marginBottom: '20px'
          }} />
          <style>{`
            @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
          `}</style>
          <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#5A473D' }}>
            AI가 멤버들의 기록을 분석하여 질문을 생성하고 있어요
          </div>
          <div style={{ fontSize: '14px', color: '#888', marginTop: '10px' }}>
            잠시만 기다려 주세요 (약 30~60초 소요)
          </div>
        </div>
      )}

      {showToast && (
        <Toast 
          message={toastMessage} 
          onClose={() => setShowToast(false)} 
        />
      )}
    </div>
  );
}

export default MainPage;
