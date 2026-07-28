import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const VoteColumn = ({ postId, initialLikeCount, initialLikedByMe, onToggleLike }) => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [likedByMe, setLikedByMe] = useState(initialLikedByMe);
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (loading) return;

    setLoading(true);
    try {
      const result = await onToggleLike(postId);
      setLikeCount(result.likeCount);
      setLikedByMe(result.likedByMe);
    } catch (error) {
      console.error('Failed to toggle like:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="vote-column">
      <div
        className={`vote-arrow ${likedByMe ? 'liked' : ''}`}
        onClick={handleClick}
        style={{ opacity: loading ? 0.5 : 1 }}
      >
        ▲
      </div>
      <div className="vote-count">{likeCount}</div>
    </div>
  );
};

export default VoteColumn;
