import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, CheckCircle, XCircle, PartyPopper } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import * as postsApi from '../api/posts';
import * as commentsApi from '../api/comments';
import StatusBadge from '../components/StatusBadge';

const AdminReview = () => {
  const { token, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('posts'); // 'posts' or 'comments'
  const [pendingPosts, setPendingPosts] = useState([]);
  const [pendingComments, setPendingComments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) {
      navigate('/');
      return;
    }
    loadPendingContent();
  }, [isAdmin]);

  const loadPendingContent = async () => {
    setLoading(true);
    try {
      const [posts, comments] = await Promise.all([
        postsApi.getPending(token),
        commentsApi.getPendingComments(token),
      ]);
      setPendingPosts(posts);
      setPendingComments(comments);
    } catch (error) {
      console.error('Failed to load pending content:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewPost = async (postId, status) => {
    try {
      await postsApi.reviewPost(postId, status, token);
      await loadPendingContent();
    } catch (error) {
      alert(error.message);
    }
  };

  const handleReviewComment = async (commentId, status) => {
    try {
      await commentsApi.reviewComment(commentId, status, token);
      await loadPendingContent();
    } catch (error) {
      alert(error.message);
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div className="card text-center">Loading...</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div className="card">
        <h2 style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Shield size={24} strokeWidth={2} />
          Admin Review Panel
        </h2>

        <div style={styles.tabs}>
          <button
            onClick={() => setActiveTab('posts')}
            style={{
              ...styles.tab,
              ...(activeTab === 'posts' ? styles.tabActive : {}),
            }}
          >
            Posts ({pendingPosts.length})
          </button>
          <button
            onClick={() => setActiveTab('comments')}
            style={{
              ...styles.tab,
              ...(activeTab === 'comments' ? styles.tabActive : {}),
            }}
          >
            Comments ({pendingComments.length})
          </button>
        </div>

        {activeTab === 'posts' && (
          <div>
            {pendingPosts.length === 0 ? (
              <div style={styles.empty}>
                <PartyPopper size={48} strokeWidth={1.5} style={{ color: '#d4d4d8', margin: '0 auto 1rem' }} />
                <p>No posts waiting for review</p>
              </div>
            ) : (
              <div>
                {pendingPosts.map((post) => (
                  <div key={post._id} style={styles.item}>
                    <div style={styles.itemHeader}>
                      <span style={{ fontWeight: '600' }}>@{post.author.username}</span>
                      <span style={{ color: 'var(--text-gray)', fontSize: '13px', fontWeight: '500' }}>
                        {formatTime(post.createdAt)}
                      </span>
                      <StatusBadge status={post.status} label={post.label} />
                    </div>
                    <div style={styles.itemText}>{post.text}</div>
                    <div style={styles.itemFooter}>
                      <div>
                        <span style={{ fontSize: '13px', color: 'var(--text-gray)', fontWeight: '500' }}>
                          Label: <strong>{post.label}</strong> | Confidence:{' '}
                          {(post.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                      <div style={styles.actions}>
                        <button
                          onClick={() => handleReviewPost(post._id, 'approved')}
                          className="btn btn-success"
                        >
                          <CheckCircle size={18} />
                          Approve
                        </button>
                        <button
                          onClick={() => handleReviewPost(post._id, 'rejected')}
                          className="btn btn-danger"
                        >
                          <XCircle size={18} />
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'comments' && (
          <div>
            {pendingComments.length === 0 ? (
              <div style={styles.empty}>
                <PartyPopper size={48} strokeWidth={1.5} style={{ color: '#d4d4d8', margin: '0 auto 1rem' }} />
                <p>No comments waiting for review</p>
              </div>
            ) : (
              <div>
                {pendingComments.map((comment) => (
                  <div key={comment._id} style={styles.item}>
                    <div style={styles.itemHeader}>
                      <span style={{ fontWeight: '600' }}>@{comment.author.username}</span>
                      <span style={{ color: 'var(--text-gray)', fontSize: '13px', fontWeight: '500' }}>
                        {formatTime(comment.createdAt)}
                      </span>
                      <StatusBadge status={comment.status} label={comment.label} />
                    </div>
                    <div style={styles.itemText}>{comment.text}</div>
                    {comment.post && (
                      <div
                        style={{
                          background: 'var(--bg-lighter)',
                          padding: '12px',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '13px',
                          color: 'var(--text-gray)',
                          marginTop: '12px',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <strong>On post:</strong> {comment.post.text.substring(0, 100)}
                        {comment.post.text.length > 100 ? '...' : ''}
                      </div>
                    )}
                    <div style={styles.itemFooter}>
                      <div>
                        <span style={{ fontSize: '13px', color: 'var(--text-gray)', fontWeight: '500' }}>
                          Label: <strong>{comment.label}</strong> | Confidence:{' '}
                          {(comment.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                      <div style={styles.actions}>
                        <button
                          onClick={() => handleReviewComment(comment._id, 'approved')}
                          className="btn btn-success"
                        >
                          <CheckCircle size={18} />
                          Approve
                        </button>
                        <button
                          onClick={() => handleReviewComment(comment._id, 'rejected')}
                          className="btn btn-danger"
                        >
                          <XCircle size={18} />
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const styles = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '2rem 1rem',
  },
  tabs: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '2rem',
    borderBottom: '1px solid var(--border)',
  },
  tab: {
    padding: '12px 24px',
    border: 'none',
    background: 'none',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
    color: 'var(--text-gray)',
    borderBottom: '2px solid transparent',
    marginBottom: '-1px',
    transition: 'all 0.15s ease',
  },
  tabActive: {
    color: 'var(--primary)',
    borderBottomColor: 'var(--primary)',
  },
  empty: {
    textAlign: 'center',
    padding: '4rem 2rem',
    color: 'var(--text-gray)',
    fontSize: '14px',
  },
  item: {
    padding: '1.5rem',
    background: 'var(--bg-lighter)',
    borderRadius: 'var(--radius)',
    marginBottom: '1rem',
    border: '1px solid var(--border)',
  },
  itemHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1rem',
    flexWrap: 'wrap',
    fontSize: '14px',
  },
  itemText: {
    marginBottom: '1rem',
    lineHeight: '1.6',
    fontSize: '14px',
  },
  itemFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  actions: {
    display: 'flex',
    gap: '0.5rem',
  },
};

export default AdminReview;
