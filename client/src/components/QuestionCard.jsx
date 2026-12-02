import React from 'react';
import './QuestionCard.css';

const QuestionCard = ({ question, context, description, tags, isChecked, onClick }) => {
  return (
    <button 
      className={`question-card ${isChecked ? 'checked' : ''}`}
      onClick={onClick}
    >
      <div className="question-layout">
        <div className="question-main-container">
          <span className="question-q body-B02_SB">Q.</span>
          <div className="question-stack">
            <div className="question-text-area">
              <p className="question-text body-B02_SB">{question}</p>
              {context && <p className="question-context body-B03_R">{context}</p>}
              
              {description && (
                <div className="quote-section">
                  <div className="quote-bar"></div>
                  <p className="quote-text body-B03_R">{description.replace('| ', '')}</p>
                </div>
              )}
            </div>
            
            {tags && tags.length > 0 && (
              <div className="question-footer">
                <div className="divider-line"></div>
                <div className="tag-section caption-C01_R">
                  {tags.map((tag, index) => (
                    <React.Fragment key={index}>
                      <span>{tag}</span>
                      {index < tags.length - 1 && <span className="tag-separator">·</span>}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        
        <div className="check-icon">
           {isChecked ? (
             <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
               <circle cx="14" cy="14" r="14" fill="#F8675A"/>
               <path d="M8.5 14L12.5 18L19.5 10" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
             </svg>
           ) : (
             <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
               <circle cx="14" cy="14" r="13" stroke="#E6E5E5" strokeWidth="2"/>
               <path d="M8.5 14L12.5 18L19.5 10" stroke="#E6E5E5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
             </svg>
           )}
        </div>
      </div>
    </button>
  );
};

export default QuestionCard;
