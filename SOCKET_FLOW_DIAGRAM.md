# Socket.io Real-time Flow Diagram

## Connection Flow

```
┌─────────────┐                    ┌─────────────┐
│   Frontend  │                    │   Backend   │
│   (React)   │                    │  (Express)  │
└──────┬──────┘                    └──────┬──────┘
       │                                  │
       │  1. User logs in                 │
       ├─────────────────────────────────>│
       │                                  │
       │  2. Socket.io connection         │
       ├─────────────────────────────────>│
       │                                  │
       │  3. emit('join', userId)         │
       ├─────────────────────────────────>│
       │                                  │
       │  4. Join room: user:{userId}     │
       │<─────────────────────────────────┤
       │                                  │
       │  ✅ Connected & Ready            │
       │                                  │
```

## Notification Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Student   │     │   Backend   │     │   Teacher   │
│  (Browser)  │     │   Service   │     │  (Browser)  │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                    │
       │ Submit Test       │                    │
       ├──────────────────>│                    │
       │                   │                    │
       │                   │ emit('test:submission')
       │                   ├───────────────────>│
       │                   │                    │
       │                   │ emit('notification:new')
       │                   ├───────────────────>│
       │                   │                    │
       │                   │                    │ 🔔 Alert!
       │                   │                    │
       │                   │ Grade Test         │
       │                   │<───────────────────┤
       │                   │                    │
       │ emit('test:graded')                    │
       │<──────────────────┤                    │
       │                   │                    │
       │ emit('notification:new')               │
       │<──────────────────┤                    │
       │                   │                    │
  🔔 Alert!                │                    │
       │                   │                    │
```

## Leaderboard Update Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   User A    │     │   Backend   │     │   User B    │
│  (Browser)  │     │   Service   │     │  (Browser)  │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                    │
       │ Complete Test     │                    │
       ├──────────────────>│                    │
       │                   │                    │
       │                   │ Calculate Score    │
       │                   │ Update Leaderboard │
       │                   │                    │
       │ emit('leaderboard:update')             │
       │<──────────────────┼───────────────────>│
       │                   │                    │
  📊 Rank Updated     │                   📊 Rank Updated
       │                   │                    │
```

## Tournament Registration Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   User A    │     │   Backend   │     │   User B    │
│  (Browser)  │     │   Service   │     │  (Browser)  │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                    │
       │ Register for      │                    │
       │ Tournament        │                    │
       ├──────────────────>│                    │
       │                   │                    │
       │                   │ Update DB          │
       │                   │ Count Participants │
       │                   │                    │
       │ emit('tournament:update')              │
       │<──────────────────┼───────────────────>│
       │                   │                    │
  🏆 Count: 25        │                   🏆 Count: 25
       │                   │                    │
```

## Socket Rooms Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Socket.io Server                  │
├─────────────────────────────────────────────────────┤
│                                                      │
│  ┌──────────────────┐  ┌──────────────────┐        │
│  │  user:student123 │  │  user:teacher456 │        │
│  │                  │  │                  │        │
│  │  Socket A        │  │  Socket B        │        │
│  │  Socket C        │  │  Socket D        │        │
│  └──────────────────┘  └──────────────────┘        │
│                                                      │
│  ┌──────────────────┐  ┌──────────────────┐        │
│  │ tournament:abc   │  │ leaderboard:     │        │
│  │                  │  │ global           │        │
│  │  Socket A        │  │                  │        │
│  │  Socket E        │  │  Socket A        │        │
│  │  Socket F        │  │  Socket B        │        │
│  └──────────────────┘  │  Socket C        │        │
│                        │  Socket D        │        │
│                        └──────────────────┘        │
│                                                      │
└─────────────────────────────────────────────────────┘
```

## Event Types & Handlers

### Backend → Frontend Events

| Event | Room | Trigger | Data |
|-------|------|---------|------|
| `notification:new` | `user:{userId}` | New notification created | `{ id, title, message, type, icon, read, createdAt }` |
| `notification:count` | `user:{userId}` | Notification read/deleted | `{ unreadCount }` |
| `leaderboard:update` | `tournament:{id}` | Test submitted in tournament | `[{ rank, userId, name, score, ... }]` |
| `leaderboard:global` | `leaderboard:global` | Test submitted | `[{ rank, userId, name, score, ... }]` |
| `test:submission` | `user:{teacherId}` | Student submits test | `{ id, studentId, testId, testTitle, score, ... }` |
| `test:graded` | `user:{studentId}` | Teacher grades test | `{ id, testTitle, score, totalMarks, feedback }` |
| `tournament:update` | `tournament:{id}` | Registration/status change | `{ type, participantCount }` |

### Frontend → Backend Events

| Event | Purpose | Data |
|-------|---------|------|
| `join` | Join user-specific room | `userId` or `tournament:{id}` or `leaderboard:global` |
| `disconnect` | Clean up connection | (automatic) |

## React Query Integration

```
┌─────────────────────────────────────────────────────┐
│                   React Component                    │
├─────────────────────────────────────────────────────┤
│                                                      │
│  useQuery(['notifications'])                         │
│       ↓                                              │
│  Fetch initial data from API                         │
│       ↓                                              │
│  useNotificationSocket(onNewNotification)            │
│       ↓                                              │
│  Socket event received                               │
│       ↓                                              │
│  queryClient.invalidateQueries(['notifications'])    │
│       ↓                                              │
│  React Query refetches data                          │
│       ↓                                              │
│  Component re-renders with new data                  │
│                                                      │
└─────────────────────────────────────────────────────┘
```

## Error Handling & Reconnection

```
┌─────────────┐                    ┌─────────────┐
│   Frontend  │                    │   Backend   │
└──────┬──────┘                    └──────┬──────┘
       │                                  │
       │  Connected                       │
       ├─────────────────────────────────>│
       │                                  │
       │  ❌ Connection Lost              │
       │  (network issue)                 │
       │                                  │
       │  Attempt 1 (1s delay)            │
       ├─────────────────────────────────>│
       │  ❌ Failed                        │
       │                                  │
       │  Attempt 2 (1s delay)            │
       ├─────────────────────────────────>│
       │  ❌ Failed                        │
       │                                  │
       │  Attempt 3 (1s delay)            │
       ├─────────────────────────────────>│
       │  ✅ Reconnected                  │
       │                                  │
       │  emit('join', userId)            │
       ├─────────────────────────────────>│
       │                                  │
       │  ✅ Back in room                 │
       │                                  │
```

## Performance Considerations

### Targeted Messaging (Rooms)
```
❌ BAD: Broadcast to all users
io.emit('notification:new', data)  // 10,000 users receive

✅ GOOD: Send to specific user
io.to('user:123').emit('notification:new', data)  // 1 user receives
```

### Smart Refetching (React Query)
```
❌ BAD: Refetch on every socket event
socket.on('notification:new', () => {
  refetch();  // Immediate API call
});

✅ GOOD: Invalidate and let React Query decide
socket.on('notification:new', () => {
  queryClient.invalidateQueries(['notifications']);
  // React Query refetches only if component is mounted
});
```

### Connection Pooling
```
✅ One socket per user session (not per component)
- useSocket() hook creates singleton connection
- All components share the same socket instance
- Automatic cleanup on logout
```

---

**Legend:**
- `├─>` Request/Emit
- `<─┤` Response/Event
- `🔔` Notification Alert
- `📊` UI Update
- `🏆` Tournament Update
- `✅` Success
- `❌` Error/Failure
