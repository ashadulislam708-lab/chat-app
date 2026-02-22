# Group Chat Flow

## 1. Initial Load — Joining Group Rooms

When a user logs in and the socket connects, `SocketContext` emits a `join` event. On the backend (`handlers.js`):

```
User logs in → Socket connects → emits 'join'
                                      ↓
                          Backend: onlineUsers.set(userId, socketId)
                                      ↓
                          Backend: Group.find({ members: userId })
                                      ↓
                          For each group → socket.join('group_<groupId>')
```

This is the key difference from DMs. In DMs, the server looks up `onlineUsers.get(receiverId)` to find a single socket. For groups, Socket.IO **rooms** handle the routing — every member's socket is pre-joined to `group_<groupId>`, so `socket.to('group_xxx')` delivers to all of them at once.

Simultaneously on the frontend, `ChatContext` fetches the user's groups via `GET /api/chat/groups` and populates the sidebar's Groups tab.

---

## 2. Creating a Group

```
User clicks "+ Create Group" → fills name + selects members → submits
          ↓
    CreateGroupModal calls createGroupAction()
          ↓
    POST /api/chat/groups { name, members }     ← HTTP API
          ↓
    Backend: auto-adds creator to members, deduplicates, saves to DB
          ↓
    Returns populated group (with member names)
          ↓
    Frontend: adds group to local state
          ↓
    socket.emit('group_created', { group })      ← Socket event
          ↓
    Backend handler:
      1. Creator's socket joins room 'group_<id>'
      2. For each other member:
         - Find their socket via onlineUsers Map
         - Join their socket to the room too
         - Emit 'group_added' to them
          ↓
    Other members' frontends: handleGroupAdded()
      → group appears in their Groups tab instantly
```

The two-step approach (HTTP + socket) is important: the HTTP call creates the group in the database, and the socket event handles the real-time notification + room setup.

---

## 3. Sending a Group Message

```
Alice types in a group chat → hits Send
          ↓
    sendMessageAction() sees activeChat.type === 'group'
          ↓
    1. Creates optimistic message { tempId, senderId, groupId, content }
       → instantly shows in Alice's chat
          ↓
    2. socket.emit('send_message', { groupId, content, tempId })
          ↓
    Backend handler:
      1. Message.create({ senderId, groupId, content })  ← saved to DB
      2. socket.to('group_<id>').emit('receive_group_message', msg)
         → goes to ALL members in the room EXCEPT the sender
      3. socket.emit('message_sent', { ...msg, tempId })
         → goes back to sender only (confirms the optimistic message)
          ↓
    Alice's frontend: handleMessageSent()
      → replaces tempId message with real DB message (_id, timestamp from server)

    Bob/Carol's frontend: handleReceiveGroupMessage()
      → if they have this group open: append message to their chat
      → sender name shown above the bubble (looked up from users array)
```

**Key difference from DMs**: DMs use `io.to(receiverSocketId).emit('receive_message')` targeting one specific socket. Groups use `socket.to('group_<id>').emit('receive_group_message')` which broadcasts to the entire room.

---

## 4. Loading Group History

When a user clicks on a group in the sidebar:

```
Click group → selectChat('group', groupId)
          ↓
    activeChat changes to { type: 'group', id: groupId }
          ↓
    useEffect triggers in ChatContext:
      GET /api/chat/groups/<groupId>/messages?page=1&limit=50
          ↓
    Backend: verifies user is a member, queries Message.find({ groupId }),
             sort by timestamp desc, skip, limit, then reverse
          ↓
    Messages appear in chat area with sender names shown on other people's bubbles
```

Scrolling up triggers `loadMoreMessages()` which fetches page 2, 3, etc — identical pagination pattern to DMs.

---

## 5. Group Typing Indicators

```
Alice starts typing in a group
          ↓
    emitTyping(true) → sees activeChat.type === 'group'
          ↓
    socket.emit('group_typing', { groupId, isTyping: true })
          ↓
    Backend:
      socket.to('group_<id>').emit('group_typing_indicator', {
        userId: Alice's ID,
        groupId,
        isTyping: true
      })
          ↓
    Bob/Carol's frontend: handleGroupTypingIndicator()
      → if viewing this group: add Alice's ID to typingUsers Set
      → TypingIndicator shows "Alice is typing..."
      → If Bob is also typing: "Alice and Bob are typing..."
```

Unlike DMs where only one person can be typing (the other user), groups can have **multiple people typing simultaneously**, so `typingUsers` is a Set that can hold many user IDs.

---

## 6. Leaving a Group

```
User clicks "Members" → "Leave Group"
          ↓
    leaveGroupAction(groupId):
      1. POST /api/chat/groups/<groupId>/leave   ← HTTP: removes from DB
         (if last member: group gets deleted entirely)
      2. Remove group from local state
      3. socket.emit('leave_group', { groupId })  ← Socket event
      4. If viewing this group: clear activeChat
          ↓
    Backend:
      1. socket.leave('group_<id>')   ← leave the Socket.IO room
      2. socket.to('group_<id>').emit('group_member_left', { groupId, userId })
          ↓
    Remaining members' frontends: handleGroupMemberLeft()
      → update that group's members array (remove the user who left)
      → member count updates in real-time
```

---

## 7. Reconnection

When a user refreshes the page or reconnects:

```
Page refresh → Auth validated → Socket reconnects → emits 'join'
          ↓
    Backend 'join' handler re-runs:
      - Group.find({ members: userId }) → socket.join() all group rooms again
          ↓
    Frontend useEffect re-fetches:
      - GET /api/chat/groups → groups list restored
      - activeChat is null → no messages loaded until user clicks a chat
```

The rooms are rebuilt fresh every time, so no stale state survives a reconnect.

---

## 8. DMs vs Groups — Comparison

| Aspect | DMs | Groups |
|---|---|---|
| **Routing** | `onlineUsers.get(receiverId)` → single socket | `socket.to('group_<id>')` → room broadcast |
| **Message field** | `receiverId` set | `groupId` set |
| **DB constraint** | Must have `receiverId`, no `groupId` | Must have `groupId`, no `receiverId` |
| **Typing event** | `typing` / `typing_indicator` | `group_typing` / `group_typing_indicator` |
| **Multiple typers** | No (always 1 person) | Yes (Set of user IDs) |
| **Sender name** | Not shown (only 2 people) | Shown above non-own bubbles |
| **activeChat shape** | `{ type: 'user', id }` | `{ type: 'group', id }` |
| **History endpoint** | `GET /api/chat/messages/:userId` | `GET /api/chat/groups/:groupId/messages` |
| **Room management** | None (point-to-point) | `socket.join/leave('group_<id>')` |

---

## Socket Events Summary

| Event | Direction | Purpose |
|---|---|---|
| `group_typing` | Client → Server | User is typing in a group |
| `group_typing_indicator` | Server → Room | Notify group members someone is typing |
| `send_message` (with `groupId`) | Client → Server | Send a message to a group |
| `receive_group_message` | Server → Room | Deliver group message to members |
| `message_sent` | Server → Sender | Confirm message saved (replace optimistic) |
| `group_created` | Client → Server | Creator notifies server about new group |
| `group_added` | Server → Members | Notify members they were added to a group |
| `leave_group` | Client → Server | User leaves a group |
| `group_member_left` | Server → Room | Notify remaining members someone left |
