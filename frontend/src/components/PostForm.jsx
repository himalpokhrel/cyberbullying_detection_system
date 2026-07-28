import { useState } from 'react';
import { Search } from 'lucide-react';

const PostForm = ({ onSubmit }) => {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const maxLength = 500;

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!text.trim()) {
      setError('Post text cannot be empty');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await onSubmit(text);
      setText('');
    } catch (err) {
      setError(err.message || 'Failed to create post');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Create a Post</label>
          <textarea
            className="form-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What's on your mind?"
            maxLength={maxLength}
            disabled={loading}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-gray)' }}>
              {text.length} / {maxLength}
            </span>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading && <div className="spinner" />}
          <Search size={18} />
          Analyze & Post
        </button>
      </form>
    </div>
  );
};

export default PostForm;
