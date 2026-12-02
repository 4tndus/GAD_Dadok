import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import GNB from '../../components/common/GNB';
import SideBar from '../../components/common/SideBar';
import { ChevronRightIcon } from '../../asset/icons/ChevronRightIcon';
import reviewIllust from '../../asset/illustrations/review.svg';
import './ReviewPage.css';

const ReviewPage = () => {
  const navigate = useNavigate();

  // 1. 현재 선택된 모임방 ID 및 이름 상태 관리
  const [selectedMeetingId, setSelectedMeetingId] = useState(localStorage.getItem('current_meeting_id') || '1');
  const [currentMeetingName, setCurrentMeetingName] = useState(localStorage.getItem('current_meeting_name') || '독서 모임');

  // 2. 백엔드에서 받아올 회고록 리스트 데이터 상태
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);

  // 🚀 3. 백엔드 API 연동: selectedMeetingId가 바뀔 때마다 해당 방의 회고록 목록 가져오기
  useEffect(() => {
    const fetchReports = async () => {
      try {
        setLoading(true);
        // 우리가 뚫어놓은 특정 모임 전용 회고록 리스트 API 호출
        const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/discussions/${selectedMeetingId}/reports-list`);
        setReports(response.data);
      } catch (error) {
        console.error("회고록 리스트 로딩 실패:", error);
      } finally {
        setLoading(false);
      }
    };

    if (selectedMeetingId) {
      fetchReports();
    }
  }, [selectedMeetingId]);

  // 🚩 모임명 실시간 변경 감지 리스너 추가
  useEffect(() => {
    const handleMeetingUpdate = () => {
      const savedName = localStorage.getItem('current_meeting_name');
      if (savedName) {
        setCurrentMeetingName(savedName);
      }
    };

    window.addEventListener('storage', handleMeetingUpdate);
    window.addEventListener('meetingUpdate', handleMeetingUpdate);
    return () => {
      window.removeEventListener('storage', handleMeetingUpdate);
      window.removeEventListener('meetingUpdate', handleMeetingUpdate);
    };
  }, []);

  return (
    <div className="review-page">
      <GNB />
      <div className="page-layout">

        {/* 💡 핵심: SideBar에서 모임을 클릭하면 setSelectedMeetingId와 setCurrentMeetingName을 실행해 상태를 바꿔주도록 함수를 넘깁니다 */}
        <SideBar
          onSelectMeeting={(id, name) => {
            setSelectedMeetingId(id);
            if (name) setCurrentMeetingName(name);
          }}
          activeMeetingId={selectedMeetingId}
        />
        
        <main className="main-content">
          <div className="review-container">
            <header className="review-header">
              <div className="header-text-wrapper">
                <h1 className="Title-T04_B">
                  잊기 아까운 오늘의 기록들을 모아<br />
                  나만의 온전한 <span className="highlight">회고록</span>을 완성해보세요
                </h1>
              </div>
              <div className="header-illustration">
                <img src={reviewIllust} alt="review illustration" />
              </div>
            </header>

            <section className="review-list">
              {loading ? (
                <div style={{ padding: '40px 0', color: '#999', textAlign: 'center' }} className="body-B02_R">
                  회고록 데이터를 불러오는 중입니다...
                </div>
              ) : reports.length > 0 ? (
                reports.map((report) => {
                  const formattedDate = report.created_at ? new Date(report.created_at).toLocaleDateString('ko-KR') : '2026. 04. 02';

                  return (              
                    <div 
                      key={report.report_id} 
                     className="review-card"
                      // 💡 모임방 ID 뒤에 쿼리 스트링으로 선택한 카드의 고유 report_id를 명확히 실어서 보냅니다!
                     onClick={() => navigate(`/review/detail/${selectedMeetingId}?reportId=${report.report_id}`)}
                    >
                      <div className="card-content">
                        <div className="card-top">
                          <span className="card-title body-B01_SB">
                            {currentMeetingName} 독서 모임 회고록 0{report.cycle_number}
                          </span>
                          <span className="card-date body-B03_R">{formattedDate}</span>
                        </div>
                        <div className="card-bottom">
                          {/* 기존 더미 데이터의 책 제목 대신, 제미니가 뽑아준 해시태그 키워드로 바인딩! */}
                          {report.keywords.map((keyword, index) => (
                            <div key={index} className="book-tag body-B02_R">
                              #{keyword}
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="card-icon">
                        <ChevronRightIcon />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div style={{ padding: '40px 0', color: '#999', textAlign: 'center' }} className="body-B02_R">
                  아직 이 모임에서 생성된 AI 회고록이 없습니다.
                </div>
              )}
            </section>
          </div>
        </main>
      </div>
    </div>
  );
};

export default ReviewPage;