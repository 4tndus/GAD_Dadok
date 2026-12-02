import React, { useState, useEffect } from 'react';
import './BookInfo.css';

// 영문/숫자/공백은 0.5글자, 한글/특수문자는 1글자로 가중치를 주어 실제 가로 픽셀 폭을 예측하는 헬퍼 함수
const getTextWidth = (text, charWidth) => {
  if (!text) return 0;
  let len = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code > 127) {
      len += 1.0;
    } else {
      len += 0.5;
    }
  }
  return len * charWidth;
};

const BookInfo = ({ title, author, publisher, coverImage, isSelected, onClick }) => {
  const [titleDuration, setTitleDuration] = useState('0s');
  const [authorDuration, setAuthorDuration] = useState('0s');
  const [publisherDuration, setPublisherDuration] = useState('0s');

  const [hasTitleScroll, setHasTitleScroll] = useState(false);
  const [hasAuthorScroll, setHasAuthorScroll] = useState(false);
  const [hasPublisherScroll, setHasPublisherScroll] = useState(false);

  useEffect(() => {
    const speed = 40; // 초당 40px 이동
    
    // 1. 책 제목 (가중치 1글자당 13.5px 너비 예측, 한계 너비 160px)
    const titleWidth = getTextWidth(title, 13.5);
    const titleExceeds = titleWidth > 160;
    setHasTitleScroll(titleExceeds);
    if (titleExceeds) {
      const durationVal = (titleWidth - 160 + 30) / speed;
      setTitleDuration(`${durationVal * 1.5 + 1}s`);
    } else {
      setTitleDuration('0s');
    }

    // 2. 저자 (가중치 1글자당 11px 너비 예측, 한계 너비 130px)
    const authorWidth = getTextWidth(author, 11);
    const authorExceeds = authorWidth > 130;
    setHasAuthorScroll(authorExceeds);
    if (authorExceeds) {
      const durationVal = (authorWidth - 130 + 30) / speed;
      setAuthorDuration(`${durationVal * 1.5 + 1}s`);
    } else {
      setAuthorDuration('0s');
    }

    // 3. 출판사 (가중치 1글자당 11px 너비 예측, 한계 너비 130px)
    const publisherWidth = getTextWidth(publisher, 11);
    const publisherExceeds = publisherWidth > 130;
    setHasPublisherScroll(publisherExceeds);
    if (publisherExceeds) {
      const durationVal = (publisherWidth - 130 + 30) / speed;
      setPublisherDuration(`${durationVal * 1.5 + 1}s`);
    } else {
      setPublisherDuration('0s');
    }
  }, [title, author, publisher]);

  return (
    <div 
      className={`book-info ${isSelected ? 'selected' : ''}`} 
      onClick={onClick}
    >
      <div className="book-info-cover-wrapper">
        <div className="book-info-cover">
          <img src={coverImage} alt={title} />
        </div>
      </div>
      <div className="book-info-content">
        <h3 className={`book-info-title text-base body-B02_B ${hasTitleScroll ? 'has-scroll' : ''}`}>
          <span className="marquee-span" style={{ '--scroll-duration': titleDuration }}>{title}</span>
        </h3>
        <div className="book-info-details">
          <div className="book-info-detail-item">
            <span className="detail-label text-base body-B03_R">저자</span>
            <span className={`detail-value text-base body-B03_R ${hasAuthorScroll ? 'has-scroll' : ''}`}>
              <span className="marquee-span" style={{ '--scroll-duration': authorDuration }}>{author}</span>
            </span>
          </div>
          <div className="book-info-detail-item">
            <span className="detail-label text-base body-B03_R">출판</span>
            <span className={`detail-value text-base body-B03_R ${hasPublisherScroll ? 'has-scroll' : ''}`}>
              <span className="marquee-span" style={{ '--scroll-duration': publisherDuration }}>{publisher}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookInfo;