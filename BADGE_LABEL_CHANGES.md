# Status Badge Label Changes - Cyberbullying Detection

## Overview
Updated the frontend status badge to clearly communicate WHY content is pending review, specifically showing when the AI detected cyberbullying instead of just showing a generic "Pending Review" message.

## Changes Made

### 1. ✅ StatusBadge.jsx
**File:** `frontend/src/components/StatusBadge.jsx`

**Before:**
```javascript
const StatusBadge = ({ status }) => {
  const config = {
    pending: {
      emoji: '⏳',
      label: 'Pending Review',
      className: 'pending',
    },
    // ...
  };
};
```

**After:**
```javascript
const StatusBadge = ({ status, label }) => {
  // If status is pending, check the label to show why it's pending
  if (status === 'pending' && label === 'cyberbullying') {
    return (
      <span className="status-badge pending">
        ⚠️ Cyberbullying Detected
      </span>
    );
  }
  
  // Default status configurations...
};
```

**Changes:**
- ✅ Added `label` prop to component
- ✅ Added conditional check for `status === 'pending' && label === 'cyberbullying'`
- ✅ Shows "⚠️ Cyberbullying Detected" when AI flags content as cyberbullying
- ✅ Keeps "⏳ Pending Review" for other pending cases (fallback)
- ✅ Keeps "✅ Safe / Approved" for approved content (label === 'not_cyberbullying')
- ✅ Keeps "🚫 Rejected" for rejected content

### 2. ✅ PostItem.jsx
**File:** `frontend/src/components/PostItem.jsx`

**Changes:**
```javascript
// Updated badge to pass label prop
<StatusBadge status={post.status} label={post.label} />

// Updated confidence meter label for clarity
<span>AI Confidence: {(post.confidence * 100).toFixed(0)}%</span>
```

**Updates:**
- ✅ Pass `post.label` to StatusBadge component
- ✅ Changed "Confidence" to "AI Confidence" to clarify it's ML model confidence

### 3. ✅ CommentSection.jsx
**File:** `frontend/src/components/CommentSection.jsx`

**Changes:**
```javascript
<StatusBadge status={comment.status} label={comment.label} />
```

**Updates:**
- ✅ Pass `comment.label` to StatusBadge component
- ✅ Comments now show cyberbullying detection badge when flagged

### 4. ✅ AdminReview.jsx
**File:** `frontend/src/pages/AdminReview.jsx`

**Changes:**
```javascript
// For posts
<StatusBadge status={post.status} label={post.label} />

// For comments
<StatusBadge status={comment.status} label={comment.label} />
```

**Updates:**
- ✅ Pass `label` prop to StatusBadge in admin review panel for both posts and comments
- ✅ Admin can see the cyberbullying detection badge in the review queue

## Badge Display Logic

### ML Label Values (from backend)
- `'cyberbullying'` - Content flagged by ML model
- `'not_cyberbullying'` - Content marked as safe by ML model

### Badge Display Rules

| Status | Label | Badge Text | Color | Use Case |
|--------|-------|------------|-------|----------|
| `pending` | `cyberbullying` | ⚠️ Cyberbullying Detected | Orange/Yellow | AI flagged content awaiting admin review |
| `pending` | (other) | ⏳ Pending Review | Orange/Yellow | Generic pending (fallback) |
| `approved` | (any) | ✅ Safe / Approved | Green | Admin approved or AI marked safe |
| `rejected` | (any) | 🚫 Rejected | Red | Admin rejected content |

## User Experience Improvements

### Before:
```
[Post content]
⏳ Pending Review
Confidence: 87%
```
**Problem:** User doesn't know WHY it's pending or what the confidence means.

### After:
```
[Post content]
⚠️ Cyberbullying Detected
AI Confidence: 87%
```
**Benefit:** User clearly understands:
1. The AI detected potential cyberbullying
2. The 87% is the AI's confidence in that detection
3. Content is waiting for admin review

## Backend Status Logic (Unchanged)
The backend logic remains exactly the same:
```javascript
// From backend/src/routes/posts.js
const status = prediction.label === 'not_cyberbullying' ? 'approved' : 'pending';
```

**Status Flow:**
1. User submits content
2. ML service analyzes and returns `{ label, confidence }`
3. Backend sets status:
   - `label === 'not_cyberbullying'` → `status = 'approved'` (auto-approved, visible)
   - `label === 'cyberbullying'` → `status = 'pending'` (requires admin review)
4. Frontend now shows WHY it's pending based on the label

## Testing Checklist
- [ ] Create post with safe content → Should show "✅ Safe / Approved"
- [ ] Create post with flagged content → Should show "⚠️ Cyberbullying Detected"
- [ ] Check confidence label shows "AI Confidence: X%"
- [ ] Verify badge works for comments as well
- [ ] Admin review panel shows correct badges
- [ ] Badge colors remain consistent (orange for warning, green for safe)

## Build Status
✅ **Build successful** - All changes compile without errors

## Benefits
1. **Transparency:** Users understand why their content is flagged
2. **Clarity:** "AI Confidence" label makes it clear what the percentage means
3. **User Education:** Users learn what behavior is being detected
4. **Trust:** Shows the system is actively protecting against cyberbullying
5. **No Backend Changes:** Pure frontend improvement, no API changes needed
