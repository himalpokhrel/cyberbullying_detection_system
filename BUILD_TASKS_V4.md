# Build Task List (v4) — Cyberbullying Detection Social App

## What changed from BUILD_TASKS_V3.md

v3 added auth, a moderated feed, and a "SafeNet Analytics"-styled UI. v4 makes the feed **Reddit-like**, based on follow-up answers:

- **Likes (no dislikes)** — a single upvote-style like button per post, toggled on/off, stored per-user so it can't be spammed. No downvote button exists at all.
- **Flat comments** — each post can have comments (one level, no nested replies).
- **No post titles** — posts stay as body-text-only, like before.
- **Reddit-style card layout** — a left-side vote column (like arrow + count) next to each post card, comment count/expand affordance, and a lightweight New/Top sort toggle at the top of the feed (client-side only, no pagination added).
- **Comment moderation** — not explicitly asked for, but since the whole point of this app is catching cyberbullying, comments run through the same ML check and `pending`/`approved`/`rejected` flow as posts. If you'd rather comments post instantly with no moderation, that's a one-line change (see Task 3.9), flagged clearly there.

Still true from earlier versions (do not change):
- No Docker
- No CSS/component frameworks (Tailwind, MUI, Bootstrap, etc.) — hand-written CSS only
- No pagination / search / filtering (the New/Top toggle sorts what's already fetched — it doesn't add pagination)
- No downvotes, no nested/threaded comments, no follows, no profile pictures, no notifications
- No subreddit-style communities/categories — still a single shared feed
- No email verification / password reset flows
- Do not touch `streamlit_dashboard.py`, `visualizations.py`, or other existing root files
- `ml-service` logic (Task 2) is functionally unchanged

Target structure (unchanged):
```
7th_project/
├── frontend/       # React app
├── backend/        # Node + Express + MongoDB
├── ml-service/     # Python FastAPI
├── models/         # unchanged, includes analysis_visualizations.png
└── ...             # unchanged existing files
```

---

## Task 1 — Inspect existing model code

Same as before — **do not skip**:
1. In `text_preprocessing.py`, find the exact function used to clean text before vectorizing.
2. In `cyberbullying_analysis.py`, confirm the order: preprocess → `tfidf_vectorizer.transform()` → `logistic_regression_model.predict()`.
3. Note the **exact label strings** the model outputs (check `cyberbullying_analysis.py` / `metrics.json`). This dataset typically has labels like `not_cyberbullying`, `religion`, `age`, `gender`, `ethnicity`, `other_cyberbullying` — confirm the actual values, since Task 3 uses one specific label to decide auto-approve vs. pending review for both posts and comments.

---

## Task 2 — Build `ml-service/` (FastAPI)

Identical to earlier versions — no changes needed here.

```
ml-service/
├── main.py
├── model_loader.py
├── requirements.txt
```

- `model_loader.py`: loads the `.pkl` model + vectorizer once at import time, replicates the exact preprocessing from Task 1, exposes `predict(text) -> {"label": ..., "confidence": ...}`.
- `main.py`: FastAPI app, CORS enabled for all origins (dev only), `POST /predict`, `GET /health`.
- Test standalone with `uvicorn main:app --reload --port 8000` before moving on.

**Checkpoint: don't proceed until `/predict` returns sensible results.**

---

## Task 3 — Build `backend/` (Node + Express + MongoDB)

```
backend/
├── src/
│   ├── db.js
│   ├── middleware/
│   │   ├── auth.js           # verifies JWT, attaches req.user
│   │   └── isAdmin.js        # blocks if req.user.role !== 'admin'
│   ├── models/
│   │   ├── User.js
│   │   ├── Post.js
│   │   └── Comment.js
│   ├── routes/
│   │   ├── auth.js           # register/login
│   │   ├── posts.js          # feed CRUD + likes + review
│   │   └── comments.js       # comment CRUD + review
│   ├── app.js
│   └── server.js
├── .env
├── package.json
```

### 3.1 Install
```
npm init -y
npm install express mongoose axios cors dotenv bcryptjs jsonwebtoken
npm install --save-dev nodemon
```

### 3.2 `.env`
```
MONGO_URI=mongodb://localhost:27017/cyberbullying_app
ML_SERVICE_URL=http://localhost:8000
PORT=5000
JWT_SECRET=replace_with_a_long_random_string
```

### 3.3 `src/models/User.js`
Mongoose schema:
- `username` (String, required, unique)
- `email` (String, required, unique)
- `passwordHash` (String, required)
- `role` (String, enum `["user", "admin"]`, default `"user"`)
- timestamps enabled

### 3.4 `src/routes/auth.js`
- `POST /api/auth/register` — body `{ username, email, password }`.
  - Basic validation: all fields present, password min length (e.g. 8 chars), username/email not already taken.
  - Hash password with `bcryptjs`, save user, return a JWT (payload: `{ id, username, role }`, signed with `JWT_SECRET`, e.g. 7-day expiry).
- `POST /api/auth/login` — body `{ email, password }`.
  - Compare password with `bcrypt.compare`, return JWT on success, 401 on failure.
- Do not return `passwordHash` in any response.

### 3.5 `src/middleware/auth.js`
- **Required mode**: reads `Authorization: Bearer <token>` header, verifies with `JWT_SECRET`, attaches decoded `{ id, username, role }` to `req.user`. Returns 401 if missing/invalid.
- **Optional mode** (small variant used by the public `GET` routes below): same as above, but if the header is missing, just calls `next()` with `req.user` left `undefined` instead of 401ing. Easiest as a second exported function, e.g. `auth.required` and `auth.optional`, sharing the same token-decoding logic.

### 3.6 `src/middleware/isAdmin.js`
- Runs after `auth.required`. Returns 403 if `req.user.role !== 'admin'`.

### 3.7 `src/models/Post.js`
Mongoose schema:
- `author` (ObjectId, ref `User`, required)
- `text` (String, required)
- `label` (String, required) — raw ML output
- `confidence` (Number, required)
- `status` (String, enum `["approved", "pending", "rejected"]`, required)
- `reviewedBy` (ObjectId, ref `User`, optional)
- `reviewedAt` (Date, optional)
- `likedBy` (array of ObjectId, ref `User`, default `[]`) — presence in this array = "liked". Like count is just `likedBy.length`, no separate counter field to keep in sync.
- `commentCount` (Number, default `0`) — denormalized counter, incremented/decremented by the comments routes so the feed list doesn't need a separate query per post to show a comment count.
- timestamps enabled

### 3.8 `src/models/Comment.js`
Mongoose schema:
- `post` (ObjectId, ref `Post`, required)
- `author` (ObjectId, ref `User`, required)
- `text` (String, required)
- `label` (String, required)
- `confidence` (Number, required)
- `status` (String, enum `["approved", "pending", "rejected"]`, required)
- `reviewedBy` (ObjectId, ref `User`, optional)
- `reviewedAt` (Date, optional)
- timestamps enabled

### 3.9 `src/routes/posts.js` (mount at `/api/posts`)

- `POST /` *(auth required)* — body `{ text }`.
  - Calls `POST {ML_SERVICE_URL}/predict`. Return 502 if that call fails.
  - If `label === "not_cyberbullying"` → `status = "approved"`. Otherwise → `status = "pending"`.
  - Save post with `author = req.user.id`, `likedBy = []`, `commentCount = 0`. Return the saved document.
- `GET /` *(auth optional)* — returns posts where `status === "approved"`, plus (if authenticated) the requester's own `pending`/`rejected` posts. Each post should include a `likeCount` (derived from `likedBy.length`) and, if authenticated, a `likedByMe` boolean — easiest done by mapping the Mongoose documents to plain objects before sending the response rather than sending `likedBy` raw to every client.
  - This is the only place sorting matters, and it's still just "what order do we hand back the array in" — default newest-first; the frontend's New/Top toggle re-sorts client-side from this same payload, no query params needed.
- `GET /mine` *(auth required)* — all of the current user's own posts regardless of status.
- `GET /:id` *(auth optional)* — single post, only if `approved`, or if the requester is the author/admin. Same `likeCount`/`likedByMe` shape as above.
- `PUT /:id` *(auth required, author only)* — updates `text`. Re-run the ML prediction on the new text and reset `label`/`confidence`/`status` the same way as creation (an edited post goes back through moderation). Return 403 if not the author.
- `DELETE /:id` *(auth required, author or admin)* — deletes the post **and its comments** (delete all `Comment` docs where `post === id` first, or the comments become orphaned), returns 204.
- `POST /:id/like` *(auth required)* — toggles like: if `req.user.id` is in `likedBy`, `$pull` it out; otherwise `$addToSet` it in. Return the updated `{ likeCount, likedByMe }`. No downvote route exists.
- `GET /pending` *(auth + isAdmin)* — lists all `status === "pending"` posts, oldest first.
- `PUT /:id/review` *(auth + isAdmin)* — body `{ status: "approved" | "rejected" }`. Sets `status`, `reviewedBy = req.user.id`, `reviewedAt = now`. Returns the updated post.

### 3.10 `src/routes/comments.js` (mount at `/api/posts/:postId/comments` for create/list, and `/api/comments` for the id-based ones)

- `POST /api/posts/:postId/comments` *(auth required)* — body `{ text }`.
  - Same ML-predict + auto-approve/pending logic as posts. Save with `post = postId`, `author = req.user.id`.
  - On success, `$inc` the parent post's `commentCount` by 1.
  - **If you'd rather skip comment moderation** (simplest possible version): just hardcode `status = "approved"` here and skip the predict call for comments — call this out to the user before doing it, since it changes app behavior, not just code structure.
- `GET /api/posts/:postId/comments` *(auth optional)* — returns comments for that post where `status === "approved"`, plus the requester's own `pending`/`rejected` comments on that post, oldest first (natural conversation order).
- `DELETE /api/comments/:id` *(auth required, author or admin)* — deletes the comment, `$inc` the parent post's `commentCount` by -1, returns 204.
- `GET /api/comments/pending` *(auth + isAdmin)* — lists all pending comments, oldest first, each including enough of the parent post (e.g. populate `post` with just `_id` and a short excerpt of `text`) for the admin to see context.
- `PUT /api/comments/:id/review` *(auth + isAdmin)* — same shape as the post review route.

(No comment edit route — keep it simple, matching the "flat comments, no extra complexity" answer. Users can delete and re-post a comment if they want to change it.)

### 3.11 `src/app.js`
- `cors()`, `express.json()`, static mount `app.use('/static', express.static(path.join(__dirname, '../../models')))` (serves `analysis_visualizations.png` for the dashboard), mount `authRouter` at `/api/auth`, `postsRouter` at `/api/posts`, `commentsRouter` at `/api/posts/:postId/comments` and `/api/comments` (an Express router can be mounted at two paths, or split into two small routers sharing the same controller functions — either is fine, keep it simple).

### 3.12 `src/server.js`
- Loads `.env`, connects to DB via `db.js`, starts server on `PORT`.

### 3.13 `package.json` scripts
```json
"scripts": {
  "start": "node src/server.js",
  "dev": "nodemon src/server.js"
}
```

### 3.14 Creating an admin user
No admin-invite flow is in scope. After registering a normal account, manually set its `role` to `"admin"` directly in MongoDB (e.g. via `mongosh` or Compass: `db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })`). Document this one-liner in the backend README.

### 3.15 Test standalone
- Start `ml-service` (Task 2), then `npm run dev`.
- Register/login → confirm you get a JWT.
- Create a post → confirm `approved` for clean text, `pending` for flagged text.
- Like/unlike a post twice with the same user → confirm `likeCount` goes up then back down, and a second like from the same user doesn't double-count.
- Add a comment → confirm it goes through the same moderation split, and the parent post's `commentCount` updates.
- Delete a post that has comments → confirm its comments are gone too.
- Promote your user to admin, confirm `GET /api/posts/pending`, `GET /api/comments/pending`, and both `/review` routes work.

**Checkpoint: don't proceed to Task 4 until likes, comments, and moderation all work end-to-end.**

---

## Task 4 — Build `frontend/` (React)

Create with `npx create-react-app frontend` (or Vite) from the project root. Add `react-router-dom` (`npm install react-router-dom`).

```
frontend/src/
├── styles/theme.css
├── api/auth.js
├── api/posts.js
├── api/comments.js
├── context/AuthContext.jsx
├── components/Navbar.jsx
├── components/PostForm.jsx
├── components/PostList.jsx
├── components/PostItem.jsx
├── components/VoteColumn.jsx
├── components/CommentSection.jsx
├── components/StatusBadge.jsx
├── pages/Login.jsx
├── pages/Register.jsx
├── pages/Feed.jsx
├── pages/Dashboard.jsx
├── pages/AdminReview.jsx
├── App.jsx
```

### 4.0 Design System — `styles/theme.css`

Unchanged from v3 — still the "SafeNet Analytics" palette carried over from `streamlit_dashboard.py` (purple gradient header, white cards with soft shadows, color-coded status). One addition for the Reddit-style layout:

- **Vote column**: a narrow fixed-width strip on the left edge of each post card, background `var(--text-gray)`-on-transparent (subtle, not a filled block, so it reads like Reddit's minimal vote gutter), containing the like arrow (▲) and count stacked vertically, centered.
- **Liked state**: like arrow fills solid `var(--primary)` when `likedByMe` is true, outline/gray otherwise — the only visual state needed since there's no downvote.

```css
--primary: #667eea;
--primary-dark: #764ba2;
--accent-pink: #f093fb;
--accent-blue: #4facfe;
--danger: #e53e3e;      --danger-bg: #fff5f5;
--warning: #ed8936;     --warning-bg: #fffaf0;
--caution: #ecc94b;     --caution-bg: #fffff0;
--success: #48bb78;     --success-bg: #f0fff4;
--text-dark: #1a202c;   --text-gray: #718096;
--card-shadow: 0 2px 8px rgba(0,0,0,0.1);
--radius: 10px;
```

### 4.1 Components

1. **`context/AuthContext.jsx`** — holds `{ user, token }`, exposes `login()`, `register()`, `logout()`. JWT in `localStorage`, attached as `Authorization: Bearer <token>` on relevant requests.

2. **`api/auth.js`** — `register(username, email, password)`, `login(email, password)`. Base `http://localhost:5000/api/auth`.

3. **`api/posts.js`** — `createPost(text, token)`, `getFeed(token?)`, `getMyPosts(token)`, `updatePost(id, text, token)`, `deletePost(id, token)`, `toggleLike(id, token)`, `getPending(token)`, `reviewPost(id, status, token)`. Base `http://localhost:5000/api/posts`.

4. **`api/comments.js`** — `getComments(postId, token?)`, `createComment(postId, text, token)`, `deleteComment(id, token)`, `getPendingComments(token)`, `reviewComment(id, status, token)`. Base `http://localhost:5000/api/posts` (nested) and `http://localhost:5000/api/comments` (by-id routes).

5. **`components/Navbar.jsx`** — gradient brand bar, sticky top. Left: shield icon + "SafeNet Analytics". Right: `Feed`, `Dashboard`, `Admin` (if admin) links, plus auth-dependent Login/Register vs. `@username` + Logout.

6. **`pages/Register.jsx`** / **`pages/Login.jsx`** — centered card, shield icon, labeled inputs, gradient submit button, red alert box for errors.

7. **`pages/Feed.jsx`**:
   - Two-column layout: form + feed on the left, a slim "Quick Stats" card on the right (total posts, pending count, approved count, computed client-side from the fetched array).
   - A small **New / Top** toggle above the post list — "New" sorts by `createdAt` desc (the default order from the API), "Top" sorts the already-fetched array by `likeCount` desc, client-side only.
   - Loads the feed on mount (works logged-out too). If logged in, shows `PostForm` at the top.
   - Renders `PostList`; edit/delete only show for the post's own author.

8. **`components/PostForm.jsx`** — card-styled `<textarea>`, character count, gradient "🔍 Analyze & Post" submit button with a loading state.

9. **`components/VoteColumn.jsx`** — the like arrow + count strip described in the Design System. Click calls `toggleLike`; disabled/prompts login if the user isn't authenticated (e.g. redirect to `/login`, or just disable with a tooltip — either is fine).

10. **`components/StatusBadge.jsx`** — reusable pill: `status` prop → emoji + label + color. Used on posts and comments alike.

11. **`components/PostList.jsx`** / **`components/PostItem.jsx`** — each post is a card with `VoteColumn` on the left, and on the right: author + relative timestamp, the `StatusBadge`, post text, a footer row with confidence (%) + meter bar, a "💬 N comments" toggle that expands `CommentSection`, and (if owned) Edit/Delete.

12. **`components/CommentSection.jsx`** — shown when a post is expanded. Fetches comments for that post, renders a flat list (author, timestamp, text, `StatusBadge` if not approved and it's the viewer's own comment, delete button if owned/admin), plus a small comment input + submit at the bottom for logged-in users.

13. **`pages/Dashboard.jsx`** — centered card frame around `<img src="http://localhost:5000/static/analysis_visualizations.png" />`, styled consistently with the rest of the app. Unchanged from v3.

14. **`pages/AdminReview.jsx`** — visible only if `user.role === 'admin'`. Two sections/tabs: **Pending Posts** and **Pending Comments** (comments show a short excerpt of their parent post for context), each with green "✅ Approve" / red "🚫 Reject" buttons. Empty state per tab: "🎉 Nothing waiting for review."

15. **`App.jsx`** — `AuthProvider` wrapper, imports `styles/theme.css` once, `react-router-dom` routes: `/` → `Feed`, `/login`, `/register`, `/dashboard`, `/admin`, `Navbar` on every route.

### Test it
With `ml-service` (8000), `backend` (5000), and `frontend` running:
- Register two users, log in as each separately.
- Post clean text → appears immediately; post flagged text → shows "pending" only to its author.
- Like a post as user B, confirm the arrow fills and count updates; click again to unlike.
- Comment on a post as user B; confirm a clean comment shows immediately and a flagged one shows "pending" only to user B until approved.
- Promote a user to admin, approve/reject from `/admin` across both tabs, confirm the feed and comment sections update accordingly.
- Toggle New/Top sort on the feed and confirm order changes.
- Edit/delete your own post and comment; confirm you can't touch someone else's.
- Refresh the browser — login state, likes, and comments all persist (from JWT + MongoDB, not React state).
- Visit `/dashboard`, confirm the image loads.

---

## Task 5 — Final integration check

1. Start all three services in order: `ml-service` → `backend` → `frontend`.
2. Register at least 2 users. Submit at least 3 posts (including one obviously non-bullying and one obviously bullying example pulled from `cyberbullying_tweets.csv`), and a few comments across them, including at least one flagged comment.
3. Confirm the full moderation flow for both posts and comments: flagged → pending → admin review → approved/rejected → feed/comment section updates accordingly.
4. Confirm likes toggle correctly and can't be double-counted by the same user.
5. Confirm edit/delete are restricted to the content's own author (or admin, for delete).
6. Confirm refreshing the browser still shows the feed, likes, and comments correctly (all persisted in MongoDB, not just React state).
7. Confirm `/dashboard` shows the existing static image.

---

## Task 6 — `.gitignore`

Add to the existing `.gitignore` at project root:
```
backend/node_modules/
backend/.env
frontend/node_modules/
frontend/build/
ml-service/__pycache__/
ml-service/venv/
```

---

## Explicitly out of scope (do not build)

- Docker / docker-compose
- Deployment configuration
- Styling frameworks (Tailwind, MUI, etc.)
- Pagination, filtering, search
- Downvotes, nested/threaded comment replies, comment editing
- Follows, profile pictures, notifications, subreddit-style communities/categories
- Email verification, password reset, OAuth/social login
- Admin invite flow (admins are promoted manually in MongoDB, see Task 3.14)
- Live/dynamic charts — the dashboard only displays the existing static `analysis_visualizations.png`
- Any change to `streamlit_dashboard.py`, `visualizations.py`, or other existing root files
