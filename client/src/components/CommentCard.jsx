import React from 'react';
import './CommentCard.css';

const CommentCard = ({ title, quote }) => {
  return (
    <div className={`comment-card-container ${!quote ? 'title-only' : ''}`}>
      <div className="comment-card-title body-B02_SB">
        {title}
      </div>
      {quote && (
        <div className="comment-card-quote-section">
          <div className="comment-card-quote-bar" />
          <div className="comment-card-quote-text body-B03_R">
            {quote}
          </div>
        </div>
      )}
    </div>
  );
};

export default CommentCard;
