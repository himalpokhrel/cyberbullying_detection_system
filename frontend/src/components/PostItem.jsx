import { useState } from 'react';
import { MessageSquare, Edit2, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import VoteColumn from './VoteColumn';
import StatusBadge from './StatusBadge';
import CommentSection from './CommentSection';

const PostItem = ({ post, onToggleLike, onDelete, onUpdate }) => {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(post.text);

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

  const handleUpdate = async () => {
    try {
      await onUpdate(post._id, editText);
      setEditing(false);
    } catch (error) {
      alert(error.message);
    }
  };

  const isOwner = user?.id === post.author._id;

  return (
    <div className={`post-item ${post.status}`}>
      <VoteColumn
        postId={post._id}
        initialLikeCount={post.likeCount}
        initialLikedByMe={post.likedByMe}
        onToggleLike={onToggleLike}
      />

      <div className="post-content">
        <div className="post-header">
          <span className="post-author">{post.author.username}</span>
          <span className="post-time">{formatTime(post.createdAt)}</span>
          <StatusBadge status={post.status} label={post.label} />
        </div>

        {editing ? (
          <div style={{ margin: '1rem 0' }}>
            <textarea
              className="form-textarea"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              rows={4}
            />
            <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
              <button onClick={handleUpdate} className="btn btn-primary">
                Save
              </button>
              <button
                onClick={() => {
                  setEditing(false);
                  setEditText(post.text);
                }}
                className="btn btn-outline-danger"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="post-text">{post.text}</div>
        )}

        <div className="post-footer">
          <div className="confidence-meter">
            <span style={{ fontSize: '13px', color: 'var(--text-gray)', fontWeight: '500' }}>
              AI Confidence: {(post.confidence * 100).toFixed(0)}%
            </span>
            <div className="meter-bar">
              <div
                className="meter-fill"
                style={{ width: `${post.confidence * 100}%` }}
              />
            </div>
          </div>

          <button
            onClick={() => setExpanded(!expanded)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-gray)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '14px',
              fontWeight: '500',
              padding: '4px 8px',
              borderRadius: '4px',
              transition: 'background 0.15s ease',
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-lighter)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
          >
            <MessageSquare size={16} />
            {post.commentCount}
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {isOwner && !editing && (
            <>
              <button
                onClick={() => setEditing(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-gray)',
                  cursor: 'pointer',
                  fontWeight: '500',
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--bg-lighter)';
                  e.currentTarget.style.color = 'var(--primary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'none';
                  e.currentTarget.style.color = 'var(--text-gray)';
                }}
              >
                <Edit2 size={16} />
                Edit
              </button>
              <button
                onClick={() => onDelete(post._id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-gray)',
                  cursor: 'pointer',
                  fontWeight: '500',
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--danger-bg)';
                  e.currentTarget.style.color = 'var(--danger)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'none';
                  e.currentTarget.style.color = 'var(--text-gray)';
                }}
              >
                <Trash2 size={16} />
                Delete
              </button>
            </>
          )}
        </div>

        {expanded && <CommentSection postId={post._id} />}
      </div>
    </div>
  );
};

export default PostItem;
