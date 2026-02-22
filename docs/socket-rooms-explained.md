# Socket.IO Rooms & DM vs Group Chat Routing

## What is a Room?

A **room** is a Socket.IO feature — think of it as a **named channel** that sockets can join and leave. It exists only in the server's memory (not in the database).

### Without Rooms (how DMs work)

In DMs, you have to manually find the target socket:

```
Alice wants to send to Bob
          ↓
Server looks up: onlineUsers.get(bobId) → "socket_abc123"
          ↓
io.to("socket_abc123").emit('receive_message', msg)
          ↓
Only Bob gets it ✓
```

This is **point-to-point** — you need to know exactly which socket to target.

### With Rooms (how Group Chat works)

Imagine a group called "Team Alpha" with Alice, Bob, and Carol:

```
Server memory:

  Room: "group_64f8a1b..."
  ┌────────────────────────────────────────┐
  │  Alice's socket  (sock_1)              │
  │  Bob's socket    (sock_2)              │
  │  Carol's socket  (sock_3)              │
  └────────────────────────────────────────┘
```

When Alice sends a message:

```
socket.to("group_64f8a1b...").emit('receive_group_message', msg)
          ↓
    Socket.IO automatically sends to EVERYONE in the room
    EXCEPT the sender (Alice)
          ↓
    Bob gets it ✓
    Carol gets it ✓
    Alice doesn't get it (she already has it via optimistic update)
```

### Key Points About Rooms

**Rooms are not stored in the database.** They only exist in server memory. That's why when a user reconnects, the `join` handler re-queries `Group.find({ members: userId })` and re-joins all rooms:

```js
// backend/src/socket/handlers.js — on 'join' event
const groups = await Group.find({ members: userId }).select('_id').lean();
for (const group of groups) {
  socket.join(`group_${group._id}`);    // re-join every room
}
```

**A socket can be in many rooms at once.** If a user is in 5 groups, their socket joins 5 rooms simultaneously. When a message comes to any of those rooms, they receive it.

**`socket.to(room)` vs `io.to(room)`:**

| Method | Who receives? |
|---|---|
| `socket.to(room).emit(...)` | Everyone in the room **except** the sender |
| `io.to(room).emit(...)` | **Everyone** in the room, including the sender |

We use `socket.to()` for group messages because the sender already has the message (via optimistic update + `message_sent` confirmation).

---

## Socket Connection: DMs vs Group Chat

The socket **connection itself is identical** — there's only one socket per user in both cases. The difference is what happens **after** the connection, and how messages are **routed**.

### The Connection (same for both)

```
User logs in
      ↓
SocketContext connects: connectSocket(token)
      ↓
Server verifies JWT in handshake → sets socket.userId
      ↓
Client emits 'join' → Server stores in onlineUsers Map
      ↓
One socket connection, used for EVERYTHING (DMs + Groups)
```

There is **no separate connection** for groups. The same single WebSocket carries all traffic.

### After Connection — What's Different

**For DMs** — no extra setup needed:

```
Connection established
      ↓
onlineUsers.set(userId, socketId)    ← that's it
      ↓
Ready to send/receive DMs
```

The `onlineUsers` Map is all you need. To send a DM to Bob, look up his socket ID and emit directly.

**For Groups** — rooms must be set up:

```
Connection established
      ↓
onlineUsers.set(userId, socketId)    ← same as DMs
      ↓
Group.find({ members: userId })      ← extra step
      ↓
socket.join('group_aaa')
socket.join('group_bbb')             ← join all group rooms
socket.join('group_ccc')
      ↓
Ready to send/receive DMs AND group messages
```

### How Message Routing Differs

```
┌──────────────────────────────────────────────────────────┐
│                    SENDING A DM                           │
│                                                           │
│  Alice → server → find Bob's socketId → send to Bob       │
│                                                           │
│  Server does: onlineUsers.get(bobId) → "sock_2"          │
│  Server does: io.to("sock_2").emit(...)                   │
│                                                           │
│  If Bob is OFFLINE → nothing happens (message is          │
│  still in DB, Bob sees it when he loads history)          │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│              SENDING A GROUP MESSAGE                      │
│                                                           │
│  Alice → server → broadcast to room → all members         │
│                                                           │
│  Server does: socket.to("group_xxx").emit(...)            │
│                                                           │
│  Socket.IO handles WHO is in the room automatically       │
│  If Bob is OFFLINE → he's not in the room, so he         │
│  doesn't receive it (sees it when he loads history)       │
│  If Carol is ONLINE → she IS in the room, gets it        │
└──────────────────────────────────────────────────────────┘
```

### Visual Summary

```
           Alice's Browser
          ┌──────────────┐
          │  ONE socket   │──── WebSocket connection ────┐
          │  connection   │                               │
          └──────────────┘                               │
                                                          ▼
                                                    ┌──────────┐
                                                    │  Server   │
                                                    │           │
                        DM to Bob ──────────────►   │ onlineUsers│
                        { receiverId: bobId }       │  .get()   │──► Bob's socket
                                                    │           │
                        Group msg ──────────────►   │  Room:    │
                        { groupId: xxx }            │ group_xxx │──► Bob's socket
                                                    │           │──► Carol's socket
                                                    │           │──► Dave's socket
                                                    └──────────┘
```

### Summary

| | DMs | Groups |
|---|---|---|
| **Connection** | Same single socket | Same single socket |
| **Setup on join** | Just `onlineUsers.set()` | `onlineUsers.set()` + join all group rooms |
| **Routing** | Manual: look up one socket ID | Automatic: Socket.IO room broadcast |
| **Offline users** | Not in `onlineUsers` Map → skip | Not in room → automatically skipped |
| **Scaling** | O(1) — one lookup | O(1) — Socket.IO handles room internally |

The socket connection is the same pipe — rooms are just a server-side organizational concept that makes group delivery effortless.
