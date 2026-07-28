const express = require('express');
const axios = require('axios');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { authRequired, authOptional } = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');

const router = express.Router();

// Helper function to call ML service
async function predictText(text) {
  try {
    const response = await axios.post(`${process.env.ML_SERVICE_URL}/predict`, {
      text,
    });
    return response.data; // { label, confidence }
  } catch (error) {
    console.error('ML service error:', error.message);
    throw new Error('ML service unavailable');
  }
}

// Create a new post
router.post('/', authRequired, async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Post text is required' });
    }

    // Get ML prediction
    let prediction;
    try {
      prediction = await predictText(text);
    } catch (error) {
      return res.status(502).json({ error: 'ML service unavailable' });
    }

    // Determine status based on label
    const status = prediction.label === 'not_cyberbullying' ? 'approved' : 'pending';

    // Create post
    const post = new Post({
      author: req.user.id,
      text,
      label: prediction.label,
      confidence: prediction.confidence,
      status,
      likedBy: [],
      commentCount: 0,
    });

    await post.save();
    await post.populate('author', 'username');

    res.status(201).json(post);
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ error: 'Failed to create post' });
  }
});

// Get feed (public, but auth-aware)
router.get('/', authOptional, async (req, res) => {
  try {
    let query = { status: 'approved' };

    // If authenticated, also include the user's own pending/rejected posts
    if (req.user) {
      query = {
        $or: [
          { status: 'approved' },
          { author: req.user.id, status: { $in: ['pending', 'rejected'] } },
        ],
      };
    }

    const posts = await Post.find(query)
      .sort({ createdAt: -1 })
      .populate('author', 'username')
      .lean();

    // Add likeCount and likedByMe for each post
    const postsWithLikes = posts.map((post) => ({
      ...post,
      likeCount: post.likedBy.length,
      likedByMe: req.user ? post.likedBy.some((id) => id.toString() === req.user.id) : false,
      // Don't send the full likedBy array to clients
      likedBy: undefined,
    }));

    res.json(postsWithLikes);
  } catch (error) {
    console.error('Get feed error:', error);
    res.status(500).json({ error: 'Failed to fetch feed' });
  }
});

// Get my posts
router.get('/mine', authRequired, async (req, res) => {
  try {
    const posts = await Post.find({ author: req.user.id })
      .sort({ createdAt: -1 })
      .populate('author', 'username')
      .lean();

    const postsWithLikes = posts.map((post) => ({
      ...post,
      likeCount: post.likedBy.length,
      likedByMe: post.likedBy.some((id) => id.toString() === req.user.id),
      likedBy: undefined,
    }));

    res.json(postsWithLikes);
  } catch (error) {
    console.error('Get my posts error:', error);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

// Get single post
router.get('/:id', authOptional, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'username')
      .lean();

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Check access: approved posts are public, pending/rejected only for author/admin
    if (post.status !== 'approved') {
      if (!req.user || (req.user.id !== post.author._id.toString() && req.user.role !== 'admin')) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    const postWithLikes = {
      ...post,
      likeCount: post.likedBy.length,
      likedByMe: req.user ? post.likedBy.some((id) => id.toString() === req.user.id) : false,
      likedBy: undefined,
    };

    res.json(postWithLikes);
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ error: 'Failed to fetch post' });
  }
});

// Update post (author only)
router.put('/:id', authRequired, async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Post text is required' });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Check ownership
    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own posts' });
    }

    // Re-run ML prediction
    let prediction;
    try {
      prediction = await predictText(text);
    } catch (error) {
      return res.status(502).json({ error: 'ML service unavailable' });
    }

    // Update post
    post.text = text;
    post.label = prediction.label;
    post.confidence = prediction.confidence;
    post.status = prediction.label === 'not_cyberbullying' ? 'approved' : 'pending';
    post.reviewedBy = undefined;
    post.reviewedAt = undefined;

    await post.save();
    await post.populate('author', 'username');

    res.json(post);
  } catch (error) {
    console.error('Update post error:', error);
    res.status(500).json({ error: 'Failed to update post' });
  }
});

// Delete post (author or admin)
router.delete('/:id', authRequired, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Check ownership or admin
    if (post.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Delete all comments on this post
    await Comment.deleteMany({ post: req.params.id });

    // Delete the post
    await post.deleteOne();

    res.status(204).send();
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ error: 'Failed to delete post' });
  }
});

// Toggle like on a post
router.post('/:id/like', authRequired, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const userId = req.user.id;
    const likeIndex = post.likedBy.indexOf(userId);

    if (likeIndex > -1) {
      // Unlike: remove from array
      post.likedBy.splice(likeIndex, 1);
    } else {
      // Like: add to array
      post.likedBy.push(userId);
    }

    await post.save();

    res.json({
      likeCount: post.likedBy.length,
      likedByMe: post.likedBy.includes(userId),
    });
  } catch (error) {
    console.error('Toggle like error:', error);
    res.status(500).json({ error: 'Failed to toggle like' });
  }
});

// Get pending posts (admin only)
router.get('/admin/pending', authRequired, isAdmin, async (req, res) => {
  try {
    const posts = await Post.find({ status: 'pending' })
      .sort({ createdAt: 1 }) // Oldest first
      .populate('author', 'username');

    res.json(posts);
  } catch (error) {
    console.error('Get pending posts error:', error);
    res.status(500).json({ error: 'Failed to fetch pending posts' });
  }
});

// Review a post (admin only)
router.put('/:id/review', authRequired, isAdmin, async (req, res) => {
  try {
    const { status } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be approved or rejected' });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    post.status = status;
    post.reviewedBy = req.user.id;
    post.reviewedAt = new Date();

    await post.save();
    await post.populate('author', 'username');

    res.json(post);
  } catch (error) {
    console.error('Review post error:', error);
    res.status(500).json({ error: 'Failed to review post' });
  }
});

module.exports = router;
