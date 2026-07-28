import { Inbox } from 'lucide-react';
import PostItem from './PostItem';

const PostList = ({ posts, onToggleLike, onDelete, onUpdate }) => {
  if (posts.length === 0) {
    return (
      <div className="card" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
        <Inbox size={48} strokeWidth={1.5} style={{ color: '#d4d4d8', margin: '0 auto 1rem' }} />
        <p style={{ color: 'var(--text-gray)', fontSize: '14px', margin: 0 }}>
          No posts yet. Be the first to post!
        </p>
      </div>
    );
  }

  return (
    <div>
      {posts.map((post) => (
        <PostItem
          key={post._id}
          post={post}
          onToggleLike={onToggleLike}
          onDelete={onDelete}
          onUpdate={onUpdate}
        />
      ))}
    </div>
  );
};

export default PostList;
