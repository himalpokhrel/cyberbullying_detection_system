import { useState, useEffect } from 'react';
import { Clock, TrendingUp, BarChart3 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import * as postsApi from '../api/posts';
import PostForm from '../components/PostForm';
import PostList from '../components/PostList';

const Feed = () => {
  const { token, isAuthenticated } = useAuth();
  const [posts, setPosts] = useState([]);
  const [sortBy, setSortBy] = useState('new'); // 'new' or 'top'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFeed();
  }, [token]);

  const loadFeed = async () => {
    try {
      const data = await postsApi.getFeed(token);
      setPosts(data);
    } catch (error) {
      console.error('Failed to load feed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async (text) => {
    await postsApi.createPost(text, token);
    await loadFeed();
  };

  const handleToggleLike = async (postId) => {
    return await postsApi.toggleLike(postId, token);
  };

  const handleDelete = async (postId) => {
    if (!confirm('Delete this post? This will also delete all comments.')) return;
    
    try {
      await postsApi.deletePost(postId, token);
      await loadFeed();
    } catch (error) {
      alert(error.message);
    }
  };

  const handleUpdate = async (postId, text) => {
    await postsApi.updatePost(postId, text, token);
    await loadFeed();
  };

  // Sort posts
  const sortedPosts = [...posts].sort((a, b) => {
    if (sortBy === 'top') {
      return b.likeCount - a.likeCount;
    }
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  // Calculate stats
  const stats = {
    total: posts.length,
    approved: posts.filter((p) => p.status === 'approved').length,
    pending: posts.filter((p) => p.status === 'pending').length,
  };

  return (
    <div style={styles.container}>
      <div style={styles.mainContent}>
        {isAuthenticated && (
          <div style={{ marginBottom: '2rem' }}>
            <PostForm onSubmit={handleCreatePost} />
          </div>
        )}

        <div style={styles.sortBar}>
          <button
            onClick={() => setSortBy('new')}
            style={{
              ...styles.sortBtn,
              ...(sortBy === 'new' ? styles.sortBtnActive : {}),
            }}
          >
            <Clock size={18} />
            New
          </button>
          <button
            onClick={() => setSortBy('top')}
            style={{
              ...styles.sortBtn,
              ...(sortBy === 'top' ? styles.sortBtnActive : {}),
            }}
          >
            <TrendingUp size={18} />
            Top
          </button>
        </div>

        {loading ? (
          <div className="card text-center">Loading feed...</div>
        ) : (
          <PostList
            posts={sortedPosts}
            onToggleLike={handleToggleLike}
            onDelete={handleDelete}
            onUpdate={handleUpdate}
          />
        )}
      </div>

      <div style={styles.sidebar}>
        <div className="card">
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BarChart3 size={20} strokeWidth={2} style={{ color: 'var(--text-gray)' }} />
            Quick Stats
          </h3>
          <div style={styles.stat}>
            <span style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text-gray)' }}>Total Posts</span>
            <strong>{stats.total}</strong>
          </div>
          <div style={styles.stat}>
            <span style={{ fontSize: '13px', fontWeight: '500', color: 'var(--success)' }}>Approved</span>
            <strong>{stats.approved}</strong>
          </div>
          <div style={styles.stat}>
            <span style={{ fontSize: '13px', fontWeight: '500', color: 'var(--warning)' }}>Pending</span>
            <strong>{stats.pending}</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '2rem 1rem',
    display: 'grid',
    gridTemplateColumns: '1fr 300px',
    gap: '2rem',
  },
  mainContent: {
    minWidth: 0,
  },
  sidebar: {
    position: 'sticky',
    top: '100px',
    height: 'fit-content',
  },
  sortBar: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  sortBtn: {
    padding: '10px 16px',
    border: '1px solid var(--border)',
    background: 'white',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    color: 'var(--text-gray)',
    transition: 'all 0.15s ease',
  },
  sortBtnActive: {
    borderColor: 'var(--primary)',
    color: 'var(--primary)',
    background: 'rgba(99, 102, 241, 0.05)',
  },
  stat: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '12px 0',
    borderBottom: '1px solid var(--border)',
  },
};

// Mobile responsive
if (window.innerWidth < 768) {
  styles.container.gridTemplateColumns = '1fr';
  styles.sidebar.position = 'static';
}

export default Feed;
