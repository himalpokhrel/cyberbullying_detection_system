const express = require('express');
const axios = require('axios');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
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

// Create a comment on a post
router.post('/:postId/comments', authRequired, async (req, res) => {
  try {
    const { text } = req.body;
    const { postId } = req.params;

    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Comment text is required' });
    }

    // Check if post exists
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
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

    // Create comment
    const comment = new Comment({
      post: postId,
      author: req.user.id,
      text,
      label: prediction.label,
      confidence: prediction.confidence,
      status,
    });

    await comment.save();
    await comment.populate('author', 'username');

    // Increment post's comment count
    post.commentCount += 1;
    await post.save();

    res.status(201).json(comment);
  } catch (error) {
    console.error('Create comment error:', error);
    res.status(500).json({ error: 'Failed to create comment' });
  }
});

// Get comments for a post
router.get('/:postId/comments', authOptional, async (req, res) => {
  try {
    const { postId } = req.params;

    let query = { post: postId, status: 'approved' };

    // If authenticated, also include the user's own pending/rejected comments
    if (req.user) {
      query = {
        post: postId,
        $or: [
          { status: 'approved' },
          { author: req.user.id, status: { $in: ['pending', 'rejected'] } },
        ],
      };
    }

    const comments = await Comment.find(query)
      .sort({ createdAt: 1 }) // Oldest first (natural conversation order)
      .populate('author', 'username');

    res.json(comments);
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

// Delete a comment (author or admin)
router.delete('/:id', authRequired, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    // Check ownership or admin
    if (comment.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Decrement post's comment count
    await Post.findByIdAndUpdate(comment.post, { $inc: { commentCount: -1 } });

    // Delete the comment
    await comment.deleteOne();

    res.status(204).send();
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

// Get pending comments (admin only)
router.get('/pending', authRequired, isAdmin, async (req, res) => {
  try {
    const comments = await Comment.find({ status: 'pending' })
      .sort({ createdAt: 1 }) // Oldest first
      .populate('author', 'username')
      .populate('post', 'text'); // Include post excerpt for context

    res.json(comments);
  } catch (error) {
    console.error('Get pending comments error:', error);
    res.status(500).json({ error: 'Failed to fetch pending comments' });
  }
});

// Review a comment (admin only)
router.put('/:id/review', authRequired, isAdmin, async (req, res) => {
  try {
    const { status } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be approved or rejected' });
    }

    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    comment.status = status;
    comment.reviewedBy = req.user.id;
    comment.reviewedAt = new Date();

    await comment.save();
    await comment.populate('author', 'username');

    res.json(comment);
  } catch (error) {
    console.error('Review comment error:', error);
    res.status(500).json({ error: 'Failed to review comment' });
  }
});

module.exports = router;
