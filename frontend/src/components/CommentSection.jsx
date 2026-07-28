import { useState, useEffect } from 'react';
import { MessageSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import * as commentsApi from '../api/comments';
import StatusBadge from './StatusBadge';

const CommentSection = ({ postId }) => {
  const { token, user, isAuthenticated } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadComments();
  }, [postId]);

  const loadComments = async () => {
    try {
      const data = await commentsApi.getComments(postId, token);
      setComments(data);
    } catch (error) {
      console.error('Failed to load comments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      await commentsApi.createComment(postId, newComment, token);
      setNewComment('');
      await loadComments();
    } catch (error) {
      console.error('Failed to create comment:', error);
      alert(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId) => {
    if (!confirm('Delete this comment?')) return;

    try {
      await commentsApi.deleteComment(commentId, token);
      await loadComments();
    } catch (error) {
      console.error('Failed to delete comment:', error);
      alert(error.message);
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  if (loading) {
    return <div className="comment-section">Loading comments...</div>;
  }

  return (
    <div className="comment-section">
      <h4 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '14px', fontWeight: '600' }}>
        <MessageSquare size={16} strokeWidth={2} />
        {comments.length} Comments
      </h4>

      {comments.map((comment) => (
        <div key={comment._id} className="comment-item">
          <div className="comment-header">
            <span className="post-author" style={{ fontSize: '14px' }}>{comment.author.username}</span>
            <span className="post-time">{formatTime(comment.createdAt)}</span>
            {comment.status !== 'approved' && user?.id === comment.author._id && (
              <StatusBadge status={comment.status} label={comment.label} />
            )}
          </div>
          <div style={{ fontSize: '14px', lineHeight: '1.6' }}>{comment.text}</div>
          {isAuthenticated && (user?.id === comment.author._id || user?.role === 'admin') && (
            <button
              onClick={() => handleDelete(comment._id)}
              style={{
                marginTop: '8px',
                padding: '6px 12px',
                fontSize: '13px',
                fontWeight: '500',
                background: 'var(--danger)',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                transition: 'background 0.15s ease',
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#c53030'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'var(--danger)'}
            >
              Delete
            </button>
          )}
        </div>
      ))}

      {isAuthenticated && (
        <form onSubmit={handleSubmit} style={{ marginTop: '1rem' }}>
          <textarea
            className="form-textarea"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Write a comment..."
            rows={3}
            disabled={submitting}
            style={{ minHeight: '80px' }}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || !newComment.trim()}
            style={{ marginTop: '8px' }}
          >
            {submitting ? 'Posting...' : 'Post Comment'}
          </button>
        </form>
      )}

      {!isAuthenticated && (
        <p style={{ marginTop: '1rem', color: 'var(--text-gray)', fontSize: '14px' }}>
          Login to post a comment
        </p>
      )}
    </div>
  );
};

export default CommentSection;
