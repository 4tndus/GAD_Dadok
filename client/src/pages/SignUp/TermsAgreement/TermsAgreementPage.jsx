import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LoginGNB from '../../../components/common/LoginGNB'; // 🔥 ../ 하나 더 추가 완료
import CheckBox from '../../../components/common/CheckBox'; // 🔥 ../ 하나 더 추가 완료
import './TermsAgreementPage.css';

const TermsDetailModal = ({ isOpen, onClose, type }) => {
  if (!isOpen) return null;

  const content = {
    service: {
      title: '이용약관 동의',
      sections: [
        { title: '제1조 (목적)', content: "본 약관은 '다독다독'(이하 '회사')이 제공하는 교환 독서 매니징 및 AI 회고록 서비스의 이용과 관련하여, 회사와 회원 간의 권리, 의무 및 책임 사항을 규정함을 목적으로 합니다." },
        { title: '제2조 (서비스의 내용)', content: "회사는 회원에게 아래와 같은 서비스를 제공합니다.", list: ["독서 모임(파티) 개설 및 멤버 초대 기능", "도서별 메모 기록 및 보관 기능", "회원의 기록을 바탕으로 한 AI 맞춤형 대화 아젠다 생성", "모임 진행 중 음성 녹음 및 타이머 기능", "녹음된 음성 데이터를 텍스트로 변환하여 제공하는 AI 회고록 기능"], listType: 'decimal' },
        { title: '제3조 (회원가입 및 계정 관리)', list: ["회원가입은 카카오 소셜 로그인 계정 연동을 통해 이루어집니다.", "회원은 설정한 닉네임과 프로필 사진을 서비스 내에서 사용하게 되며, 타인에게 불쾌감을 주거나 제3자의 권리를 침해하는 닉네임/프로필은 회사의 권한으로 변경 또는 이용이 제한될 수 있습니다."], listType: 'decimal' },
        { title: '제4조 (음성 데이터 및 AI 처리 동의)', list: ["본 서비스는 대화 내용을 회고록으로 변환하기 위해 모임 중 회원의 음성을 녹음합니다.", "회원은 회고 시작 시 음성 녹음이 진행됨을 인지하고 이에 동의해야 서비스를 이용할 수 있습니다.", "수집된 음성 데이터는 텍스트 변환(STT) 및 AI 회고록 요약을 위한 목적으로만 일시적으로 사용되며, 처리 완료 후 서버에서 안전하게 파기 또는 비식별화됩니다.", "회원이 작성한 독서 기록(사유)은 AI 아젠다 생성을 위한 데이터로 활용될 수 있습니다."], listType: 'decimal' },
        { title: '제5조 (게시물의 저작권 및 책임)', list: ["회원이 서비스 내에 작성한 기록(메모) 및 대화 내용의 저작권은 해당 회원에게 있습니다.", "단, 회원이 타인의 저작물(책 내용 등)을 인용할 경우 발생하는 저작권 침해 등의 법적 책임은 전적으로 회원 본인에게 있습니다.", "욕설, 비방, 불법적인 내용이 포함된 기록이나 음성 대화는 서비스 운영 정책에 따라 경고 없이 삭제될 수 있습니다."], listType: 'decimal' },
        { title: '제6조 (서비스의 변경 및 중단)', content: "회사는 운영상, 기술상의 필요에 따라 제공하고 있는 서비스의 전부 또는 일부를 변경하거나 중단할 수 있으며, 이 경우 사전에 공지합니다. 단, 무료로 제공되는 서비스의 경우 관련 법령에 특별한 규정이 없는 한 별도의 보상을 하지 않습니다." }
      ]
    },
    privacy: {
      title: '개인정보 처리 방침',
      sections: [
        { title: '1. 수집하는 개인정보 항목', content: "회사는 서비스 제공을 위해 아래의 개인정보를 수집하고 이용합니다.\n필수항목: 로그인 계정 정보(카카오 등 간편 로그인 식별값), 닉네임, 프로필 이미지\n서비스 이용 중 수집 항목: 독서 기록, 모임 중 발생한 음성 데이터, 접속 로그" },
        { title: '2. 개인정보의 수집 및 이용 목적', content: "수집된 정보는 오직 아래의 목적을 위해서만 사용됩니다.\n이용자 식별: 회원 가입, 파티(모임) 결성 및 참여 관리\nAI 맞춤형 아젠다 생성: 회원이 작성한 독서 기록(사유)을 분석하여 대화 질문지 도출\n[핵심] AI 회고록 생성: 모임 중 수집된 '음성 데이터'를 텍스트로 변환(STT)하여 최종 회고록 작성 및 제공" },
        { title: '3. 개인정보의 보유 및 이용 기간', list: ["원칙적으로 회원의 탈퇴 시점 또는 서비스 종료 시까지 개인정보를 안전하게 보관합니다.", "단, 모임 중 수집된 '음성 데이터 원본'은 텍스트 변환(STT) 및 회고록 생성이 완료된 즉시 서버에서 완전하게 영구 삭제됩니다. *변환된 텍스트 데이터(회고록 내용)는 회원이 삭제를 요청하거나 탈퇴하기 전까지 보관됩니다"], listType: 'decimal' },
        { title: '4. 동의를 거부할 권리 및 불이익 안내', content: "이용자는 본 개인정보 수집 및 이용 동의를 거부할 권리가 있습니다. 단, 필수항목에 동의하지 않으실 경우, '다독다독'의 서비스 이용이 불가능합니다." }
      ]
    },
    marketing: {
      title: '마케팅 정보 수집',
      sections: [
        { title: '1. 수집 및 이용 목적', content: "회사는 수집한 개인정보를 다음의 마케팅 목적으로 활용합니다.", list: ["다독다독 신규 기능 및 업데이트 소식 안내", "이벤트, 프로모션 혜택 안내 및 당첨자 알림", "회원의 독서 기록을 바탕으로 한 맞춤형 도서 및 모임 추천"], listType: 'disc' },
        { title: '2. 수집하는 항목', list: ["이메일 주소, 닉네임, 서비스 내 활동 및 참여 기록"], listType: 'disc' },
        { title: '3. 보유 및 이용 기간', content: "회원 탈퇴 시 또는 마케팅 정보 수신 동의 철회 시까지 (단, 관련 법령에 의해 보존할 의무가 있는 경우 해당 법령에서 정한 기간 동안 안전하게 보관됩니다.))" },
        { title: '4. 동의를 거부할 권리 및 불이익 안내', content: "이용자는 본 개인정보 수집 및 이용 동의를 거부할 권리가 있습니다. 본 항목에 동의하지 않으셔도 '다독다독'의 핵심 서비스(모임 생성, 음성 녹음, 회고 진행 등)는 아무런 제한 없이 동일하게 이용하실 수 있습니다. 단, 동의를 거부하실 경우 맞춤형 이벤트 및 유용한 혜택 안내를 받으실 수 없습니다." }
      ]
    }
  };

  const currentContent = content[type] || content.service;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal-container ${type}`} onClick={(e) => e.stopPropagation()}>
        <header className="modal-header">
          <h2 className="modal-title">{currentContent.title}</h2>
          <button className="close-button" onClick={onClose}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M1 1L11 11M1 11L11 1" stroke="#565454" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
        </header>
        <div className="modal-divider" />
        <div className="modal-body">
          {currentContent.sections.map((section, idx) => (
            <div className="terms-section" key={idx}>
              <p className="section-title">{section.title}</p>
              {section.content && <p className="section-content" style={{ whiteSpace: 'pre-line' }}>{section.content}</p>}
              {section.list && (
                <ul className={`modal-list ${section.listType || 'decimal'}`}>
                  {section.list.map((item, lIdx) => (
                    <li key={lIdx}>{item}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const TermsAgreementPage = () => {
  const navigate = useNavigate();
  
  // 초기 상태 로드: sessionStorage에 저장된 값이 있으면 사용
  const [agreements, setAgreements] = useState(() => {
    const savedService = sessionStorage.getItem('temp_service_agreed') === 'true';
    const savedPrivacy = sessionStorage.getItem('temp_privacy_agreed') === 'true';
    const savedMarketing = sessionStorage.getItem('temp_marketing_agreed') === 'true';
    
    return {
      all: savedService && savedPrivacy && savedMarketing,
      service: savedService,
      privacy: savedPrivacy,
      marketing: savedMarketing,
    };
  });
  
  const [modalType, setModalType] = useState(null);

  // 상태가 바뀔 때마다 sessionStorage에 저장
  useEffect(() => {
    sessionStorage.setItem('temp_service_agreed', agreements.service);
    sessionStorage.setItem('temp_privacy_agreed', agreements.privacy);
    sessionStorage.setItem('temp_marketing_agreed', agreements.marketing);
  }, [agreements]);

  const handleAllChange = (checked) => {
    setAgreements({
      all: checked,
      service: checked,
      privacy: checked,
      marketing: checked,
    });
  };

  const handleIndividualChange = (name, checked) => {
    const newAgreements = { ...agreements, [name]: checked };
    const allChecked = newAgreements.service && newAgreements.privacy && newAgreements.marketing;
    setAgreements({ ...newAgreements, all: allChecked });
  };

  const isNextDisabled = !(agreements.service && agreements.privacy);

  const handleNext = () => {
    navigate('/profile');
  };

  return (
    <div className="terms-page-container">
      <LoginGNB />
      
      <main className="terms-main">
        <div className="terms-content-wrapper">
          <div className="terms-header-and-body">
            <h1 className="terms-title">이용약관</h1>
            
            <div className="terms-agreement-section">
              <div className="terms-all-group">
                <div className="terms-all-agreement">
                  <CheckBox 
                    checked={agreements.all} 
                    onChange={handleAllChange} 
                    label={<span className="body-B01_SB">전체 동의</span>}
                  />
                </div>
                <div className="terms-divider" />
              </div>
              
              <div className="terms-individual-agreements">
                <div className="terms-item">
                  <CheckBox 
                    checked={agreements.service} 
                    onChange={(checked) => handleIndividualChange('service', checked)} 
                  />
                  <div className="terms-label-group">
                    <div className="terms-text-content">
                      <span className="required">(필수)</span>
                      <span className="individual-label">서비스 이용약관 동의</span>
                    </div>
                    <button className="view-link" onClick={() => setModalType('service')}>보기</button>
                  </div>
                </div>
                
                <div className="terms-item">
                  <CheckBox 
                    checked={agreements.privacy} 
                    onChange={(checked) => handleIndividualChange('privacy', checked)} 
                  />
                  <div className="terms-label-group">
                    <div className="terms-text-content">
                      <span className="required">(필수)</span>
                      <span className="individual-label">개인정보 수집 동의</span>
                    </div>
                    <button className="view-link" onClick={() => setModalType('privacy')}>보기</button>
                  </div>
                </div>
                
                <div className="terms-item">
                  <CheckBox 
                    checked={agreements.marketing} 
                    onChange={(checked) => handleIndividualChange('marketing', checked)} 
                  />
                  <div className="terms-label-group">
                    <div className="terms-text-content">
                      <span className="optional">(선택)</span>
                      <span className="optional-label">마케팅 정보 수집</span>
                    </div>
                    <button className="view-link" onClick={() => setModalType('marketing')}>보기</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <button 
            className={`next-button ${isNextDisabled ? 'disabled' : 'active'}`}
            disabled={isNextDisabled}
            onClick={handleNext}
          >
            다음
          </button>
        </div>
      </main>

      <TermsDetailModal 
        isOpen={!!modalType} 
        type={modalType} 
        onClose={() => setModalType(null)} 
      />
    </div>
  );
};

export default TermsAgreementPage;