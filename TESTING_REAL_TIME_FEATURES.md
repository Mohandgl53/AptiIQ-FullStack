# Testing Real-time Features Guide

This guide provides step-by-step instructions to test all Socket.io real-time features in the AptIQ platform.

## Prerequisites

1. **Backend running:** `cd backend && npm run dev`
2. **Frontend running:** `cd "Frontend Apti!Q" && npm run dev`
3. **Database seeded:** `cd backend && npm run prisma:seed`
4. **Two browser windows/tabs** (to simulate multiple users)

## Test Accounts

```
Teacher: teacher@aptiq.com / Teacher@123
Student: student@test.com / Student@123
Admin:   admin@aptiq.com / Admin@123
```

## Test 1: Real-time Notifications

### Setup
1. Open Browser A → Login as **student@test.com**
2. Open Browser B → Login as **teacher@aptiq.com**
3. Open browser console in both (F12)

### Test Steps
1. **In Browser A (Student):**
   - Navigate to "My Classes"
   - Join a class using code (or create one as teacher first)
   - Navigate to "Class Tests"
   - Start and submit a test

2. **In Browser B (Teacher):**
   - Watch the notification bell icon
   - Should see notification badge update instantly (no 60s delay)
   - Click bell to see "New Test Submission" notification
   - Console should show: `🔔 New notification received`

3. **Grade the test (Browser B - Teacher):**
   - Navigate to "Grade Assignments"
   - Grade the student's submission
   - Click "Save Grade"

4. **In Browser A (Student):**
   - Watch the notification bell icon
   - Should see notification badge update instantly
   - Click bell to see "Test Graded" notification
   - Console should show: `🔔 New notification received`

### Expected Results
- ✅ Notifications appear instantly (< 1 second)
- ✅ No 60-second delay
- ✅ Console logs show socket events
- ✅ Notification badge updates in real-time

---

## Test 2: Real-time Leaderboard

### Setup
1. Open Browser A → Login as **student@test.com**
2. Open Browser B → Login as different student (or create new account)
3. Both navigate to "Leaderboard" page

### Test Steps
1. **In Browser A:**
   - Note your current rank
   - Navigate to "Take Test"
   - Complete a test with high score (aim for 90%+)
   - Submit test

2. **In Browser B:**
   - Watch the leaderboard table
   - Should see rankings update automatically
   - Console should show: `🏆 Leaderboard update received`
   - No need to refresh page

### Expected Results
- ✅ Leaderboard updates automatically after test submission
- ✅ Rankings shift in real-time
- ✅ No page refresh needed
- ✅ Console logs show `leaderboard:update` event

---

## Test 3: Tournament Registration Updates

### Setup
1. Open Browser A → Login as **student@test.com**
2. Open Browser B → Login as different student
3. Both navigate to "Tournaments" page

### Test Steps
1. **In Browser A:**
   - Find an "Upcoming" or "Ongoing" tournament
   - Note the participant count (e.g., "24 participants")
   - Click "Register Now"

2. **In Browser B:**
   - Watch the same tournament card
   - Participant count should update automatically
   - Console should show: `🏆 Tournament update received`

3. **Repeat with Browser B:**
   - Register for the same tournament
   - Watch Browser A update automatically

### Expected Results
- ✅ Participant count updates in real-time
- ✅ Both browsers show same count without refresh
- ✅ Console logs show `tournament:update` event
- ✅ Stats banner at top also updates

---

## Test 4: Browser Notifications

### Setup
1. Open Browser A → Login as any user
2. Grant notification permission when prompted

### Test Steps
1. **Trigger a notification:**
   - Have another user perform an action that triggers notification
   - (e.g., teacher grades test, student submits test)

2. **Check browser notification:**
   - Should see OS-level notification popup
   - Title and message should match in-app notification

### Expected Results
- ✅ Browser notification appears
- ✅ Notification shows correct title and message
- ✅ Clicking notification focuses the browser tab

---

## Test 5: Socket Connection & Reconnection

### Setup
1. Open Browser A → Login as any user
2. Open browser console (F12)

### Test Steps
1. **Check initial connection:**
   - Console should show: `✅ Socket connected: {socketId}`
   - No errors in console

2. **Test reconnection:**
   - Open Network tab in DevTools
   - Throttle network to "Offline"
   - Wait 2 seconds
   - Console should show: `❌ Socket disconnected`
   - Set network back to "Online"
   - Console should show: `✅ Socket connected: {socketId}`

3. **Verify functionality after reconnect:**
   - Trigger a notification (have another user perform action)
   - Should receive notification normally

### Expected Results
- ✅ Initial connection successful
- ✅ Disconnection detected
- ✅ Automatic reconnection works
- ✅ Events work after reconnection

---

## Test 6: Multiple Tabs (Same User)

### Setup
1. Open Browser A → Login as **student@test.com**
2. Open Browser B (new tab) → Same browser, same user

### Test Steps
1. **In Browser A:**
   - Navigate to "Notifications"
   - Mark a notification as read

2. **In Browser B:**
   - Should see notification badge update
   - Notification should show as read

### Expected Results
- ✅ Both tabs stay in sync
- ✅ Notification state updates across tabs
- ✅ No duplicate notifications

---

## Test 7: Teacher Dashboard Live Updates

### Setup
1. Open Browser A → Login as **teacher@aptiq.com**
2. Open Browser B → Login as **student@test.com**
3. Browser A on "Teacher Dashboard"

### Test Steps
1. **In Browser B (Student):**
   - Submit a test in teacher's class

2. **In Browser A (Teacher):**
   - Watch "Recent Activity" section
   - Should see new submission appear
   - Console should show: `🔔 New notification received`

### Expected Results
- ✅ Dashboard updates automatically
- ✅ Submission count increases
- ✅ Recent activity shows new submission

---

## Debugging Tips

### Check Socket Connection
```javascript
// In browser console
window.io  // Should show socket.io client library
```

### Monitor Socket Events
```javascript
// In browser console (after connection)
// This is already logged by the app, but you can add more:
socket.on('*', (event, data) => {
  console.log('Socket event:', event, data);
});
```

### Check Backend Logs
```bash
# Backend console should show:
Socket connected { socketId: 'abc123' }
Socket joined user room { socketId: 'abc123', userId: 'user123' }
Notification emitted { userId: 'user123', notificationId: 'notif123' }
```

### Common Issues

**Issue:** Notifications not appearing
- **Check:** Browser console for connection errors
- **Fix:** Ensure backend is running on port 3000
- **Fix:** Check CORS settings in backend `.env`

**Issue:** Socket disconnects immediately
- **Check:** CORS_ORIGIN in backend `.env` matches frontend URL
- **Fix:** Set `CORS_ORIGIN=http://localhost:5173`

**Issue:** Events not received
- **Check:** User is logged in (socket joins room on login)
- **Fix:** Logout and login again to establish connection

**Issue:** Browser notifications not showing
- **Check:** Notification permission granted
- **Fix:** Click "Allow" when prompted, or check browser settings

---

## Performance Testing

### Load Test (Optional)
1. Open 10+ browser tabs with different users
2. Have all users submit tests simultaneously
3. Check that:
   - All notifications arrive
   - No duplicate events
   - Server doesn't crash
   - Response time stays < 1 second

### Network Test
1. Throttle network to "Slow 3G"
2. Trigger notifications
3. Check that:
   - Events still arrive (may be delayed)
   - No errors in console
   - Reconnection works when network improves

---

## Success Criteria

All tests should pass with:
- ✅ Zero TypeScript errors
- ✅ Zero console errors
- ✅ Events arrive in < 1 second
- ✅ Automatic reconnection works
- ✅ No duplicate events
- ✅ UI updates without page refresh
- ✅ Multiple tabs stay in sync

---

## Cleanup

After testing:
1. Close all browser tabs
2. Stop backend: `Ctrl+C` in terminal
3. Stop frontend: `Ctrl+C` in terminal
4. (Optional) Reset database: `cd backend && npx prisma migrate reset`

---

**Happy Testing!** 🎉

If you encounter any issues, check:
1. Backend console for errors
2. Frontend console for socket connection status
3. Network tab for WebSocket connection
4. `PROJECT_TRACKER.md` for configuration details
