# SafeNet Analytics - Cyberbullying Detection Social App

A Reddit-style social media platform with AI-powered cyberbullying detection, content moderation, and admin review system.

## Features

- **User Authentication**: JWT-based registration and login
- **AI Content Moderation**: Automatic cyberbullying detection using trained ML model
- **Reddit-style Interface**: 
  - Upvote system (likes, no downvotes)
  - Flat comments on posts
  - New/Top sorting
- **Content Review System**: Posts and comments flagged by AI go to pending status for admin review
- **Admin Panel**: Review and approve/reject flagged content
- **Analytics Dashboard**: View model performance metrics and visualizations
- **SafeNet Analytics Design**: Consistent purple gradient branding across the app

## Tech Stack

### Frontend
- React (with Vite)
- React Router DOM
- Custom CSS (no frameworks - hand-written SafeNet theme)

### Backend
- Node.js + Express
- MongoDB (Mongoose)
- JWT Authentication
- bcryptjs for password hashing

### ML Service
- Python + FastAPI
- Scikit-learn (Logistic Regression)
- TF-IDF Vectorization
- Custom preprocessing pipeline

## Project Structure

```
7th_project/
├── frontend/          # React app (Vite)
├── backend/           # Node.js Express API
├── ml-service/        # Python FastAPI ML service
├── models/            # Trained model files and visualizations
├── text_preprocessing.py
├── cyberbullying_analysis.py
├── logistic_regression_scratch.py
└── cyberbullying_tweets.csv
```

## Setup Instructions

### Prerequisites
- Node.js (v16+)
- Python (3.8+)
- MongoDB (running on localhost:27017)

### 1. Train the ML Model (if not already trained)

```bash
python cyberbullying_analysis.py
```

This generates:
- `models/logistic_regression_model.pkl`
- `models/tfidf_vectorizer.pkl`
- `models/metrics.json`
- `models/analysis_visualizations.png`

### 2. Start ML Service

```bash
cd ml-service
python -m venv venv
.\venv\Scripts\activate  # Windows
source venv/bin/activate  # Mac/Linux
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

ML Service runs on: **http://localhost:8000**

### 3. Start Backend

```bash
cd backend
npm install
npm run dev
```

Backend runs on: **http://localhost:5000**

**Note**: Make sure MongoDB is running before starting the backend.

### 4. Start Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on: **http://localhost:5173**

## Usage

### 1. Register an Account
- Go to http://localhost:5173/register
- Create a new account with username, email, and password (min 8 characters)

### 2. Create Posts
- Write a post in the feed
- The ML model automatically analyzes the content
- Safe content is approved immediately
- Flagged content goes to "pending" status

### 3. Interact with Posts
- **Like posts**: Click the upvote arrow (requires login)
- **Comment on posts**: Expand comments and add your thoughts
- **Sort feed**: Toggle between "New" (chronological) and "Top" (most liked)

### 4. View Analytics
- Navigate to `/dashboard` to see model performance visualizations

### 5. Admin Functions

To create an admin user:

1. Register a normal account
2. Connect to MongoDB:
   ```bash
   mongosh
   use cyberbullying_app
   db.users.updateOne(
     { email: "your@email.com" },
     { $set: { role: "admin" } }
   )
   ```
3. Log in again to get admin access
4. Navigate to `/admin` to review pending posts and comments

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Posts
- `POST /api/posts` - Create post
- `GET /api/posts` - Get feed (public)
- `POST /api/posts/:id/like` - Toggle like
- `PUT /api/posts/:id` - Update post
- `DELETE /api/posts/:id` - Delete post
- `GET /api/posts/admin/pending` - Get pending posts (admin)
- `PUT /api/posts/:id/review` - Review post (admin)

### Comments
- `POST /api/posts/:postId/comments` - Create comment
- `GET /api/posts/:postId/comments` - Get comments
- `DELETE /api/comments/:id` - Delete comment
- `GET /api/comments/pending` - Get pending comments (admin)
- `PUT /api/comments/:id/review` - Review comment (admin)

### ML Service
- `POST /predict` - Predict cyberbullying label
- `GET /health` - Health check

## Key Features Implemented

✅ Task 1: Inspected existing model code and preprocessing  
✅ Task 2: Built FastAPI ML service  
✅ Task 3: Built Express backend with MongoDB  
✅ Task 4: Built React frontend with Vite  
✅ Task 5: Integrated all services  
✅ Task 6: Updated .gitignore  

### Reddit-Style Features (v4)
✅ Like system (upvotes only, no downvotes)  
✅ Flat comments (one level, no nesting)  
✅ Vote column layout (Reddit-style)  
✅ Comment count and expand/collapse  
✅ New/Top sorting (client-side)  
✅ Comment moderation (same ML pipeline as posts)

### SafeNet Analytics Design System
✅ Purple gradient header and branding  
✅ Card-based layout with consistent shadows  
✅ Color-coded status badges (green/orange/red)  
✅ Hand-written CSS (no frameworks)  
✅ Consistent with existing Streamlit dashboard

## Out of Scope (Intentionally Not Implemented)

- Docker / docker-compose
- CSS frameworks (Tailwind, MUI, Bootstrap)
- Pagination, filtering, search
- Downvotes
- Nested/threaded comment replies
- Comment editing
- Follows, profile pictures, notifications
- Subreddit-style communities
- Email verification, password reset
- OAuth/social login
- Admin invite flow (manual MongoDB promotion)
- Live/dynamic charts (static visualization only)

## Testing

### Manual Testing Checklist

1. **Authentication**
   - ✅ Register new user
   - ✅ Login with correct credentials
   - ✅ Logout

2. **Posts**
   - ✅ Create safe post (auto-approved)
   - ✅ Create flagged post (goes to pending)
   - ✅ Edit own post
   - ✅ Delete own post
   - ✅ Like/unlike posts

3. **Comments**
   - ✅ Add comment to post
   - ✅ View comments
   - ✅ Delete own comment

4. **Admin**
   - ✅ Review pending posts
   - ✅ Review pending comments
   - ✅ Approve/reject content

5. **Sorting**
   - ✅ Sort by New (chronological)
   - ✅ Sort by Top (most liked)

6. **Persistence**
   - ✅ Refresh browser (login state persists)
   - ✅ Posts persist in MongoDB
   - ✅ Likes persist

## Notes

- The ML model is a binary classifier (cyberbullying vs. not_cyberbullying)
- Model confidence is displayed for transparency
- All flagged content requires admin review before appearing in the feed
- Users can see their own pending/rejected posts
- Comment moderation follows the same flow as posts

## License

This project is for educational purposes.
