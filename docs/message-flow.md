# Chat Express — Message Flow Documentation

## 1. Sending a Message (User A → User B)

```
User A sends "Hello"
    │
    ├─► A's browser INSTANTLY shows "Hello" (optimistic update, uses temporary tempId)
    │
    └─► Socket emits 'send_message' to server
            { receiverId: B_id, content: "Hello", tempId: "temp-123" }
            │
            ▼
        SERVER receives 'send_message'
            │
            ├─► 1. Saves message to MongoDB → gets real _id
            │
            ├─► 2. Looks up B's socketId from onlineUsers Map
            │      If B is online:
            │      Emits 'receive_message' to B's socket
            │      { _id, senderId: A_id, content: "Hello", timestamp, isRead: false }
            │         │
            │         ▼
            │      B's browser receives 'receive_message'
            │      If B has A's chat open → message appears instantly
            │      If B has another chat open → message is ignored in UI
            │      (but it's saved in DB, so B sees it when opening A's chat later)
            │
            └─► 3. Emits 'message_sent' back to A's socket
                   { _id, senderId, content, tempId: "temp-123", ... }
                      │
                      ▼
                   A's browser replaces the optimistic message
                   (matches by tempId) with the real DB message (now has real _id)
```

### Key Points:
- Message is saved to DB FIRST, then emitted to sockets
- User A sees the message instantly (before server processes it) via optimistic update
- If User B is offline, the message is still saved — B will see it from DB when they open the chat


## 2. Loading Message History (Opening a Conversation)

```
User clicks on a contact
    │
    └─► HTTP GET /api/chat/messages/:userId?page=1&limit=50
            │
            ▼
        SERVER queries MongoDB:
            - Find messages where (senderId=A AND receiverId=B) OR (senderId=B AND receiverId=A)
            - Sort by timestamp descending (newest first)
            - Skip and limit for pagination
            - Reverse the result (so oldest appears at top, newest at bottom)
            - Returns { messages: [...] }
            │
            ▼
        Browser displays all messages from the DB response

        Scrolling up triggers:
            HTTP GET /api/chat/messages/:userId?page=2&limit=50
            (loads older messages, prepended to the top)
```

### Key Points:
- First load always comes from database via HTTP API
- Pagination: page 1 = newest 50 messages, page 2 = next 50 older, etc.
- After initial load, new messages arrive via Socket.IO events (not API calls)


## 3. Online Status Flow

```
User connects and logs in
    │
    └─► Socket connects with JWT token in handshake
        Server verifies JWT, attaches userId to socket
            │
            └─► Client emits 'join' with userId
                    │
                    ▼
                SERVER:
                    ├─► Stores userId → socketId in onlineUsers Map (in-memory)
                    ├─► Broadcasts 'user_online' (userId) to ALL other connected sockets
                    └─► Sends existing online userIds to the new user
                        (so they see who's already online)

User disconnects (closes tab, loses internet)
    │
    └─► Socket 'disconnect' event fires automatically
            │
            ▼
        SERVER:
            ├─► Removes userId from onlineUsers Map
            └─► Broadcasts 'user_offline' (userId) to all other sockets
```


## 4. Typing Indicator Flow

```
User A starts typing in B's chat
    │
    └─► Socket emits 'typing' { receiverId: B_id, isTyping: true }
            │
            ▼
        SERVER looks up B's socketId in onlineUsers Map
        Emits 'typing_indicator' { userId: A_id, isTyping: true } to B's socket
            │
            ▼
        B's browser shows "A is typing..." with animated dots

User A stops typing (1 second of inactivity, debounced)
    │
    └─► Socket emits 'typing' { receiverId: B_id, isTyping: false }
            │
            ▼
        Same flow → B's browser hides the typing indicator
```

### Key Points:
- Typing is debounced on the frontend (1 second delay before sending "stopped typing")
- Typing status is NOT saved to database — it's purely real-time


## 5. How the onlineUsers Map Works

The `onlineUsers` Map lives in **server memory** (not in the database). It maps userId → socketId.

```
onlineUsers Map (in RAM)
┌──────────────────────────┬──────────────────────┐
│ Key (userId)             │ Value (socketId)     │
├──────────────────────────┼──────────────────────┤
│ "64a1b2c3d4e5f6..."      │ "socket_abc123"      │  ← User A
│ "64f7e8d9c0b1a2..."      │ "socket_xyz789"      │  ← User B
└──────────────────────────┴──────────────────────┘
```

**Populated on 'join':**
```js
onlineUsers.set(userId, socket.id);
```

**Used for targeted messaging:**
```js
const receiverSocketId = onlineUsers.get(receiverId);
// Returns the specific socket connection ID for that user
// io.to(socketId) sends ONLY to that one browser tab
if (receiverSocketId) {
  io.to(receiverSocketId).emit('receive_message', message);
}
```

**Cleaned up on 'disconnect':**
```js
onlineUsers.delete(userId);
```

### Key Points:
- It's NOT in the database — it resets when the server restarts
- Each connected browser tab gets a unique socketId from Socket.IO
- If a user is not in the Map → they're offline → messages still save to DB for later


## 6. Summary Table

| Scenario                  | Data Source      | Transport     | Visible in DevTools          |
|---------------------------|------------------|---------------|------------------------------|
| Open a conversation       | MongoDB (DB)     | HTTP GET      | Network tab → XHR filter     |
| Scroll up for older msgs  | MongoDB (DB)     | HTTP GET      | Network tab → XHR filter     |
| Send a new message        | Optimistic (RAM) | Socket.IO     | Network tab → WS filter      |
| Receive a new message     | Socket event     | Socket.IO     | Network tab → WS filter      |
| Message saved to DB       | Server-side      | Internal      | Not visible in browser       |
| Online/offline status     | In-memory Map    | Socket.IO     | Network tab → WS filter      |
| Typing indicator          | In-memory        | Socket.IO     | Network tab → WS filter      |
| Login/Signup              | MongoDB (DB)     | HTTP POST     | Network tab → XHR filter     |

### How to see Socket.IO in browser DevTools:
1. Open DevTools → Network tab
2. Filter by **WS** (WebSocket)
3. Click the socket.io connection → Messages tab
4. Green arrows (↑) = sent from browser, Red arrows (↓) = received from server
5. Each frame shows: `42["event_name", { payload }]`
