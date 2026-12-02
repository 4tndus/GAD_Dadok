import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import axios from 'axios'; 
import GNB from '../../components/common/GNB';
import CommentCard from '../../components/CommentCard';
import { ChevronLeftIcon } from '../../asset/icons/ChevronLeftIcon';
import { ChevronRightIcon } from '../../asset/icons/ChevronRightIcon';
import Information from '../../asset/icons/Information';
import defaultProfileImg from '../../asset/illustrations/profile_default.png';
import ReportNotFoundModal from '../../components/common/ReportNotFoundModal';
import './ReviewDetailPage.css';

const ReviewDetailPage = () => {
  const navigate = useNavigate();
  // 🔗 URL 파라미터에서 현재 모임방의 ID를 낚아챕니다. (예: /review/1 -> meetingId = 1)
  const { meetingId } = useParams(); 
  const targetMeetingId = meetingId || '1'; // 기본값 1번 지정

  // 🔎 URL 쿼리 스트링에서 reportId를 추출합니다.
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const reportId = queryParams.get('reportId');

  // 📦 백엔드 API 종합 패키지 통째로 담을 통합 상태 관리
  const [loading, setLoading] = useState(true);
  const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);
  const [metaInfo, setMetaInfo] = useState({ meeting_name: '', meeting_date: '', participants: [] });
  const [keywordList, setKeywordList] = useState([]);
  const [bookReviews, setBookReviews] = useState([]); // 책별로 그루핑된 질문/요약 배열
  const [bookComments, setBookComments] = useState({}); // 책별로 분류된 코멘트 피드 맵
  const [baseBooks, setBaseBooks] = useState([]); // 하단 슬라이더용 고유 책 리스트

  const [activeBook, setActiveBook] = useState('전체');
  const [activeTab, setActiveTab] = useState('오늘의 키워드');

  const keywordSectionRef = useRef(null);
  const memoirSectionRef = useRef(null);
  const commentSectionRef = useRef(null);

  // 🚀 [API 통신 및 데이터 가공 엔진 - 디테일 최종 완벽 보정본]
  useEffect(() => {
    const fetchReportData = async () => {
      try {
        setLoading(true);
        
        // 💡 분기 처리: reportId가 있으면 기존 리포트 조회(GET), 없으면 새 리포트 생성(POST)
        let response;
        if (reportId) {
          response = await axios.get(`${import.meta.env.VITE_API_URL}/api/discussions/report-detail/${reportId}`);
        } else {
          response = await axios.post(`${import.meta.env.VITE_API_URL}/api/discussions/${targetMeetingId}/report`);
          
          // 💡 [추가] 성공적으로 생성되었다면 URL을 업데이트하여 새로고침 시 재분석 방지
          if (response.data && response.data.reportId) {
            navigate(`/review/detail/${targetMeetingId}?reportId=${response.data.reportId}`, { replace: true });
          }
        }

        const { meta, report, user_records, cycle } = response.data;

        if (!meta || !report || !report.sections || report.sections.length === 0) {
          console.warn("회고록 데이터가 없거나 불완전합니다. 접근을 차단합니다.");
          setIsErrorModalOpen(true);
          setLoading(false);
          return;
        }

        // 💡 [수동 URL 조작 차단] URL 경로의 meetingId와 실제 회고록의 meeting_id가 다를 경우 비정상 접근 처리
        if (meta && meta.meeting_id && Number(meta.meeting_id) !== Number(targetMeetingId)) {
          console.warn("URL의 모임 ID와 회고록의 실제 모임 ID가 일치하지 않습니다. 접근을 제한합니다.");
          navigate('/forbidden', { replace: true });
          return;
        }

        setMetaInfo({
          meeting_name: `${meta.meeting_name} 회고록 0${cycle}`,
          meeting_date: meta.meeting_date ? new Date(meta.meeting_date).toLocaleDateString('ko-KR').replace(/\.$/, '') : '2026. 05. 26',
          participants: meta.participants
        });
        setKeywordList(report.keywords || []);

        // 1. [독서 회고록 그루핑 키값 및 하드코딩 저자 정보 완벽 보정]
        const reviewGroupMap = {};
        if (report && report.sections) {
          report.sections.forEach((sec, idx) => {
            if (!reviewGroupMap[sec.book_title]) {
              reviewGroupMap[sec.book_title] = {
                title: sec.book_title,
                author: sec.book_author || sec.author || "작가 미상",
                questions: []
              };
            }
            
            const realQuestion = sec.question_text || sec.question_title || sec.title || sec.question || `질문 ${idx + 1}`;

            reviewGroupMap[sec.book_title].questions.push({
              id: idx + 1,
              question: realQuestion, 
              answer: sec.summary
            });
          });
        }
        const groupedReviews = Object.values(reviewGroupMap);

        // 회고가 진행된 시간 순서대로 책 그룹 정렬 (가장 빠른 질문 번호 기준)
        groupedReviews.sort((a, b) => {
          const minA = Math.min(...a.questions.map(q => q.id));
          const minB = Math.min(...b.questions.map(q => q.id));
          return minA - minB;
        });

        // 각 책 그룹 내부에서도 질문 번호 순서대로 정렬
        groupedReviews.forEach(book => {
          book.questions.sort((a, b) => a.id - b.id);
        });

        setBookReviews(groupedReviews);

         if (groupedReviews.length === 0) {
          console.warn("No reviews found for this report.");
          setIsErrorModalOpen(true);
          return;
        }

        // 2. [책 표지 이미지 절대 경로 주소 파싱 체계 완벽 보정]
        const uniqueBooks = groupedReviews.map(br => {
          const sectionWithImage = report.sections.find(s => s.book_title === br.title);
          let finalImgUrl = `${import.meta.env.VITE_API_URL}/uploads/book-default.png`; // 기본 이미지 세팅 (서버 주소 포함)

          if (sectionWithImage && sectionWithImage.cover_image) {
            const rawImg = sectionWithImage.cover_image;
            if (rawImg.startsWith('http') || rawImg.startsWith('data:')) {
              finalImgUrl = rawImg;
            } else {
              finalImgUrl = `${import.meta.env.VITE_API_URL}${rawImg}`;
            }
          }

          return {
            title: br.title,
            img: finalImgUrl
          };
        });
        setBaseBooks(uniqueBooks);

        // 3. [하단 코멘트 피드 프로필 이미지 키 싱크 보정]
        const commentGroupMap = {};
        if (user_records) {
          user_records.forEach(rec => {
            if (!commentGroupMap[rec.book_title]) {
              commentGroupMap[rec.book_title] = [];
            }
            
            let userGroup = commentGroupMap[rec.book_title].find(cg => cg.user === rec.user_name);
            if (!userGroup) {
              userGroup = {
                user: rec.user_name,
                profileImg: rec.profile_image ? (rec.profile_image.startsWith('http') || rec.profile_image.startsWith('data:') ? rec.profile_image : `${import.meta.env.VITE_API_URL}${rec.profile_image}`) : defaultProfileImg,
                questions: []
              };
              commentGroupMap[rec.book_title].push(userGroup);
            }

            userGroup.questions.push({
              title: rec.comment_text || "인상 깊은 한줄평",
              quote: rec.passage || ""
            });
          });
        }
        setBookComments(commentGroupMap);

      } catch (error) {
        console.error("리포트 바인딩 중 치명적 에러 발생:", error);
        if (error.response && error.response.status === 403) {
          navigate('/forbidden', { replace: true });
        } else {
          setIsErrorModalOpen(true);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchReportData();
  }, [targetMeetingId, reportId]);

  const scrollToSection = (section, ref) => {
    setActiveTab(section);
    ref.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const [showControls, setShowControls] = useState(true);
  const sliderWrapperRef = useRef(null);
  const [activeSliderIndex, setActiveSliderIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);

  useEffect(() => {
    const checkOverflow = () => {
      if (sliderWrapperRef.current && baseBooks.length > 0) {
        const clientWidth = sliderWrapperRef.current.clientWidth;
        const singleSetWidth = baseBooks.length * 253 + (baseBooks.length - 1) * 31;
        const overflows = singleSetWidth > clientWidth;
        
        setShowControls(overflows);
        
        setActiveSliderIndex((prev) => {
          if (overflows) {
            const indexInSet = prev % baseBooks.length;
            return baseBooks.length + indexInSet;
          } else {
            return prev % baseBooks.length;
          }
        });
      }
    };

    if (sliderWrapperRef.current && baseBooks.length > 0) {
      const clientWidth = sliderWrapperRef.current.clientWidth;
      const singleSetWidth = baseBooks.length * 253 + (baseBooks.length - 1) * 31;
      const overflows = singleSetWidth > clientWidth;
      
      setShowControls(overflows);
      if (overflows) {
        setActiveSliderIndex(baseBooks.length);
      } else {
        setActiveSliderIndex(0);
      }
    }

    window.addEventListener('resize', checkOverflow);
    return () => {
      window.removeEventListener('resize', checkOverflow);
    };
  }, [baseBooks]);

  const sliderBooks = showControls ? [...baseBooks, ...baseBooks, ...baseBooks] : baseBooks;

  const handlePrevSlider = () => {
    if (!showControls || baseBooks.length === 0) return;
    setIsTransitioning(true);
    setActiveSliderIndex((prev) => prev - 1);
  };

  const handleNextSlider = () => {
    if (!showControls || baseBooks.length === 0) return;
    setIsTransitioning(true);
    setActiveSliderIndex((prev) => prev + 1);
  };

  const handleTransitionEnd = () => {
    if (!showControls || baseBooks.length === 0) return;
    if (activeSliderIndex >= baseBooks.length * 2) {
      setIsTransitioning(false);
      setActiveSliderIndex(baseBooks.length);
    } else if (activeSliderIndex < baseBooks.length) {
      setIsTransitioning(false);
      setActiveSliderIndex(baseBooks.length * 2 - 1);
    }
  };

  const getTranslateX = () => {
    if (!showControls) return 0;
    return activeSliderIndex * (253 + 31);
  };

  if (loading) {
    const isGenerating = !reportId;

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
        {isGenerating ? (
          <>
            <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#5A473D', textAlign: 'center' }}>
              우리 모임의 소중한 대화를 요약하는 중입니다
            </div>
            <div style={{ fontSize: '14px', color: '#888', marginTop: '10px', textAlign: 'center' }}>
              쌓아둔 독서 기록과 사유를 바탕으로 AI가 밀도 있는 회고록을 생성하고 있어요.
            </div>
          </>
        ) : (
          <div className="body-B02_R" style={{ color: '#565454' }}>
            회고록 데이터를 불러오는 중입니다...
          </div>
        )}
      </div>
    );
  }

  if (isErrorModalOpen) {
    return (
      <div style={{ height: '100vh', width: '100vw', backgroundColor: '#F7F7F7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <ReportNotFoundModal 
          isOpen={isErrorModalOpen} 
          onConfirm={() => navigate('/review', { replace: true })} 
        />
      </div>
    );
  }

  const currentBookObj = baseBooks[activeSliderIndex % baseBooks.length];
  const currentBookTitle = currentBookObj ? currentBookObj.title : '';
  const currentComments = bookComments[currentBookTitle] || [];

  return (
    <div className="review-detail-page">
      <GNB />
      
      <div className="detail-top-area">
        <div className="back-link" onClick={() => navigate('/review')}>
          <ChevronLeftIcon />
          <span className="body-B02_R">목록으로 돌아가기</span>
        </div>
        
        <div className="report-info">
          <h1 className="Title-T03_B">{metaInfo.meeting_name}</h1>
          <div className="report-meta">
            <div className="meta-item">
              <span className="label body-B03_R">참여자</span>
              <div className="profile-group">
                {metaInfo.participants && metaInfo.participants.map((p, idx) => (
                  <img 
                    key={idx} 
                    className="profile-img" 
                    src={p.profile_image ? (p.profile_image.startsWith('http') || p.profile_image.startsWith('data:') ? p.profile_image : `${import.meta.env.VITE_API_URL}${p.profile_image}`) : defaultProfileImg} 
                    alt={p.name} 
                    title={p.name} 
                  />
                ))}
              </div>
            </div>
            <div className="meta-item date-meta">
              <span className="label body-B03_R">회고 진행 일시</span>
              <div className="meta-label-divider"></div>
              <span className="value body-B03_R">{metaInfo.meeting_date}</span>
            </div>
          </div>
        </div>
      </div>

      <nav className="index-tab">
        <div className="tab-container">
          <span 
            className={`tab-item ${activeTab === '오늘의 키워드' ? 'active body-B02_SB' : 'body-B02_R'}`}
            onClick={() => scrollToSection('오늘의 키워드', keywordSectionRef)}
          >
            오늘의 키워드
          </span>
          <span 
            className={`tab-item ${activeTab === '독서 회고록' ? 'active body-B02_SB' : 'body-B02_R'}`}
            onClick={() => scrollToSection('독서 회고록', memoirSectionRef)}
          >
            독서 회고록
          </span>
          <span 
            className={`tab-item ${activeTab === '코멘트' ? 'active body-B02_SB' : 'body-B02_R'}`}
            onClick={() => scrollToSection('코멘트', commentSectionRef)}
          >
            코멘트
          </span>
        </div>
      </nav>

      <main className="detail-content">
        <section className="keyword-section" ref={keywordSectionRef}>
          <div className="section-title-area">
            <h2 className="Title-T04_B">오늘의 키워드</h2>
            <div className="keyword-icon-container">
              <div className="keyword-icon">
                <Information />
              </div>
              <div className="keyword-tooltip body-B03_R">
                회고 대화 내용 중 가장 자주 언급되거나 핵심이 되는 문맥적 단어들을 AI가 분석하여 자동 추출한 키워드입니다
              </div>
            </div>
          </div>
          <div className="keyword-list">
            {keywordList && keywordList.map((tag, idx) => (
              <span key={idx} className="keyword-tag body-B01_SB">#{tag}</span>
            ))}
          </div>
        </section>

        <section className="report-section" ref={memoirSectionRef}>
          <div className="section-header">
            <h2 className="Title-T04_B">독서 회고록</h2>
            <div className="chip-group">
              <button 
                className={`chip ${activeBook === '전체' ? 'active' : ''} body-B02_SB`}
                onClick={() => setActiveBook('전체')}
              >
                전체
              </button>
              {bookReviews.map((book, idx) => (
                <button 
                  key={idx}
                  className={`chip ${activeBook === book.title ? 'active' : ''} body-B02_R`}
                  onClick={() => setActiveBook(book.title)}
                >
                  {book.title}
                </button>
              ))}
            </div>
          </div>

          <div className="book-reports">
            {bookReviews.filter(book => activeBook === '전체' || book.title === activeBook).map((book, idx) => (
              <React.Fragment key={idx}>
                <div className="book-report-item">
                  <div className="report-book-info">
                    <h3 className="Title-T05_SB">{book.title}</h3>
                    <span className="author body-B03_R">{book.author}</span>
                  </div>
                  <div className="question-answer-list">
                    {book.questions && book.questions.map((item) => (
                      <div key={item.id} className="qa-item">
                        <div className="qa-number body-B02_SB">{item.id}</div>
                        <div className="qa-content">
                          <p className="question body-B01_SB">{item.question}</p>
                          <p className="answer body-B02_R">{item.answer}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                {idx < bookReviews.length - 1 && <div className="section-divider"></div>}
              </React.Fragment>
            ))}
          </div>
        </section>

        <section className="comment-section" ref={commentSectionRef}>
          <div className="comment-header">
            <div className="comment-title">
              <span className="highlight Title-T04_SB">
                {/* 💡 [안전 가드 교정 완료] currentBookTitle이 null이거나 비어있어도 대기 상태를 유지하며 뻗지 않습니다! */}
                {currentBookTitle?.includes(' [') ? currentBookTitle.split(' [')[1]?.replace(']', '') : (currentBookTitle || '선택 도서')}
              </span>
              <span className="Title-T04_SB">의 코멘트</span>
            </div>
            {showControls && (
              <div className="slider-controls">
                <button className="control-btn" onClick={handlePrevSlider}><ChevronLeftIcon /></button>
                <button className="control-btn" onClick={handleNextSlider}><ChevronRightIcon /></button>
              </div>
            )}
          </div>

          {baseBooks.length > 0 && (
            <div className="book-slider-wrapper" ref={sliderWrapperRef}>
              <div 
                className={`book-slider ${!showControls ? 'no-overflow' : ''}`}
                style={{ 
                  transform: `translateX(-${getTranslateX()}px)`,
                  transition: isTransitioning ? 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)' : 'none'
                }}
                onTransitionEnd={handleTransitionEnd}
              >
                {sliderBooks.map((book, idx) => (
                  <div 
                    key={idx} 
                    className={`slider-item ${idx === activeSliderIndex ? 'active' : ''}`}
                    onClick={() => {
                      setIsTransitioning(true);
                      setActiveSliderIndex(idx);
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <img src={book.img} alt={book.title} />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="user-comments">
            {currentComments.length > 0 ? (
              currentComments.map((comment, idx) => (
                <div key={idx} className="user-comment-group">
                  <div className="user-profile">
                    <img className="profile-img" src={comment.profileImg} alt={comment.user} />
                    <span className="user-name body-B02_SB">{comment.user}</span>
                  </div>
                  <div className="comment-cards">
                    {comment.questions && comment.questions.map((q, qIdx) => (
                      <CommentCard 
                        key={qIdx}
                        title={q.title}
                        quote={q.quote}
                      />
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0', color: '#999' }} className="body-B02_R">
                이 책에 남겨진 멤버들의 한줄평 코멘트가 아직 없습니다.
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default ReviewDetailPage;