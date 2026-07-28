# Backend - SafeNet Analytics

## Setup

1. Install dependencies:
```bash
npm install
```

2. Make sure MongoDB is running locally on port 27017

3. Make sure ML service is running on port 8000

4. Start the backend:
```bash
npm run dev
```

The backend will run on http://localhost:5000

## Creating an Admin User

There is no admin invite flow in the application. To create an admin user:

1. Register a normal account via the API or frontend
2. Connect to MongoDB using mongosh or MongoDB Compass
3. Run this command to promote the user to admin:

```javascript
db.users.updateOne(
  { email: "your@email.com" },
  { $set: { role: "admin" } }
)
```

Replace `your@email.com` with the email of the account you want to promote.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Posts
- `POST /api/posts` - Create post (auth required)
- `GET /api/posts` - Get feed (public, auth-aware)
- `GET /api/posts/mine` - Get my posts (auth required)
- `GET /api/posts/:id` - Get single post
- `PUT /api/posts/:id` - Update post (author only)
- `DELETE /api/posts/:id` - Delete post (author or admin)
- `POST /api/posts/:id/like` - Toggle like (auth required)
- `GET /api/posts/admin/pending` - Get pending posts (admin only)
- `PUT /api/posts/:id/review` - Review post (admin only)

### Comments
- `POST /api/posts/:postId/comments` - Create comment (auth required)
- `GET /api/posts/:postId/comments` - Get comments for a post
- `DELETE /api/comments/:id` - Delete comment (author or admin)
- `GET /api/comments/pending` - Get pending comments (admin only)
- `PUT /api/comments/:id/review` - Review comment (admin only)
