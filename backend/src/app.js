const express = require('express');
const cors = require('cors');
const path = require('path');
const authRouter = require('./routes/auth');
const postsRouter = require('./routes/posts');
const commentsRouter = require('./routes/comments');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Static files - serve models directory for dashboard image
app.use('/static', express.static(path.join(__dirname, '../../models')));

// Routes
app.use('/api/auth', authRouter);
app.use('/api/posts', postsRouter);

// Comments routes - nested under posts and standalone
app.use('/api/posts', commentsRouter); // For POST /:postId/comments and GET /:postId/comments
app.use('/api/comments', commentsRouter); // For DELETE /:id, GET /pending, PUT /:id/review

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'backend' });
});

module.exports = app;
