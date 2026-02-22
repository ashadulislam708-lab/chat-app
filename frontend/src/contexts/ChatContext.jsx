import { createContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import {
  getUsers,
  getMessages,
  getGroups as fetchGroups,
  getGroupMessages,
  createGroup as createGroupAPI,
  leaveGroup as leaveGroupAPI,
} from '../api/chat';
import { SOCKET_EVENTS, MESSAGES_PER_PAGE } from '../utils/constants';

export const ChatContext = createContext(null);

export function ChatProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const { socket, isConnected } = useSocket();

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());

  // Group state
  const [groups, setGroups] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dms'); // 'dms' | 'groups'

  // activeChat: { type: 'user' | 'group', id: string } | null
  const [activeChat, setActiveChat] = useState(null);

  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [typingUsers, setTypingUsers] = useState(new Set());

  // Fetch users list on auth
  useEffect(() => {
    if (!isAuthenticated) {
      setUsers([]);
      return;
    }
    setUsersLoading(true);
    getUsers()
      .then((res) => setUsers(res.data))
      .catch(console.error)
      .finally(() => setUsersLoading(false));
  }, [isAuthenticated]);

  // Fetch groups on auth
  useEffect(() => {
    if (!isAuthenticated) {
      setGroups([]);
      return;
    }
    setGroupsLoading(true);
    fetchGroups()
      .then((res) => setGroups(res.data))
      .catch(console.error)
      .finally(() => setGroupsLoading(false));
  }, [isAuthenticated]);

  // Fetch messages when activeChat changes
  useEffect(() => {
    if (!activeChat) {
      setMessages([]);
      setCurrentPage(1);
      setHasMoreMessages(true);
      return;
    }
    setMessagesLoading(true);
    setCurrentPage(1);
    setHasMoreMessages(true);
    setTypingUsers(new Set());

    const fetchFn =
      activeChat.type === 'group'
        ? getGroupMessages(activeChat.id, 1, MESSAGES_PER_PAGE)
        : getMessages(activeChat.id, 1, MESSAGES_PER_PAGE);

    fetchFn
      .then((res) => {
        const msgs = res.data.messages ?? res.data;
        setMessages(Array.isArray(msgs) ? msgs : []);
        setHasMoreMessages(Array.isArray(msgs) && msgs.length >= MESSAGES_PER_PAGE);
      })
      .catch(console.error)
      .finally(() => setMessagesLoading(false));
  }, [activeChat?.type, activeChat?.id]);

  // Load more messages (pagination)
  const loadMoreMessages = useCallback(async () => {
    if (!activeChat || messagesLoading || !hasMoreMessages) return;
    const nextPage = currentPage + 1;
    setMessagesLoading(true);
    try {
      const res =
        activeChat.type === 'group'
          ? await getGroupMessages(activeChat.id, nextPage, MESSAGES_PER_PAGE)
          : await getMessages(activeChat.id, nextPage, MESSAGES_PER_PAGE);
      const older = res.data.messages ?? res.data;
      setMessages((prev) => [...(Array.isArray(older) ? older : []), ...prev]);
      setCurrentPage(nextPage);
      setHasMoreMessages(Array.isArray(older) && older.length >= MESSAGES_PER_PAGE);
    } catch (err) {
      console.error(err);
    } finally {
      setMessagesLoading(false);
    }
  }, [activeChat, currentPage, messagesLoading, hasMoreMessages]);

  // Socket event listeners
  useEffect(() => {
    if (!socket || !isConnected) return;

    // DM: incoming message from another user
    const handleReceiveMessage = (message) => {
      if (
        activeChat?.type === 'user' &&
        ((message.senderId === activeChat.id && message.receiverId === user._id) ||
          (message.senderId === user._id && message.receiverId === activeChat.id))
      ) {
        setMessages((prev) => [...prev, message]);
      }
    };

    // Group: incoming message
    const handleReceiveGroupMessage = (message) => {
      if (activeChat?.type === 'group' && message.groupId === activeChat.id) {
        setMessages((prev) => [...prev, message]);
      }
    };

    // Confirm sent message (replace optimistic)
    const handleMessageSent = (message) => {
      setMessages((prev) =>
        prev.map((m) => (m.tempId && m.tempId === message.tempId ? message : m))
      );
    };

    const handleUserOnline = (userId) => {
      setOnlineUserIds((prev) => new Set(prev).add(userId));
    };

    const handleUserOffline = (userId) => {
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    };

    // DM typing
    const handleTypingIndicator = ({ userId: typerId, isTyping }) => {
      if (activeChat?.type === 'user' && typerId === activeChat.id) {
        setTypingUsers((prev) => {
          const next = new Set(prev);
          isTyping ? next.add(typerId) : next.delete(typerId);
          return next;
        });
      }
    };

    // Group typing
    const handleGroupTypingIndicator = ({ userId: typerId, groupId, isTyping }) => {
      if (activeChat?.type === 'group' && groupId === activeChat.id) {
        setTypingUsers((prev) => {
          const next = new Set(prev);
          isTyping ? next.add(typerId) : next.delete(typerId);
          return next;
        });
      }
    };

    // Another user created a group that includes us
    const handleGroupAdded = (group) => {
      setGroups((prev) => [group, ...prev]);
    };

    // A member left a group
    const handleGroupMemberLeft = ({ groupId, userId: leftUserId }) => {
      setGroups((prev) =>
        prev.map((g) => {
          if (g._id !== groupId) return g;
          return {
            ...g,
            members: g.members.filter((m) => {
              const mid = typeof m === 'object' ? m._id : m;
              return String(mid) !== String(leftUserId);
            }),
          };
        })
      );
    };

    socket.on(SOCKET_EVENTS.RECEIVE_MESSAGE, handleReceiveMessage);
    socket.on(SOCKET_EVENTS.RECEIVE_GROUP_MESSAGE, handleReceiveGroupMessage);
    socket.on(SOCKET_EVENTS.MESSAGE_SENT, handleMessageSent);
    socket.on(SOCKET_EVENTS.USER_ONLINE, handleUserOnline);
    socket.on(SOCKET_EVENTS.USER_OFFLINE, handleUserOffline);
    socket.on(SOCKET_EVENTS.TYPING_INDICATOR, handleTypingIndicator);
    socket.on(SOCKET_EVENTS.GROUP_TYPING_INDICATOR, handleGroupTypingIndicator);
    socket.on(SOCKET_EVENTS.GROUP_ADDED, handleGroupAdded);
    socket.on(SOCKET_EVENTS.GROUP_MEMBER_LEFT, handleGroupMemberLeft);

    return () => {
      socket.off(SOCKET_EVENTS.RECEIVE_MESSAGE, handleReceiveMessage);
      socket.off(SOCKET_EVENTS.RECEIVE_GROUP_MESSAGE, handleReceiveGroupMessage);
      socket.off(SOCKET_EVENTS.MESSAGE_SENT, handleMessageSent);
      socket.off(SOCKET_EVENTS.USER_ONLINE, handleUserOnline);
      socket.off(SOCKET_EVENTS.USER_OFFLINE, handleUserOffline);
      socket.off(SOCKET_EVENTS.TYPING_INDICATOR, handleTypingIndicator);
      socket.off(SOCKET_EVENTS.GROUP_TYPING_INDICATOR, handleGroupTypingIndicator);
      socket.off(SOCKET_EVENTS.GROUP_ADDED, handleGroupAdded);
      socket.off(SOCKET_EVENTS.GROUP_MEMBER_LEFT, handleGroupMemberLeft);
    };
  }, [socket, isConnected, activeChat?.type, activeChat?.id, user]);

  const selectChat = useCallback((type, id) => {
    setActiveChat({ type, id });
    setTypingUsers(new Set());
  }, []);

  const sendMessageAction = useCallback(
    (content) => {
      if (!socket || !activeChat || !content.trim()) return;
      const tempId = `temp-${Date.now()}`;
      const trimmed = content.trim();

      if (activeChat.type === 'group') {
        const optimisticMsg = {
          tempId,
          senderId: user._id,
          groupId: activeChat.id,
          content: trimmed,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, optimisticMsg]);
        socket.emit(SOCKET_EVENTS.SEND_MESSAGE, {
          groupId: activeChat.id,
          content: trimmed,
          tempId,
        });
      } else {
        const optimisticMsg = {
          tempId,
          senderId: user._id,
          receiverId: activeChat.id,
          content: trimmed,
          timestamp: new Date().toISOString(),
          isRead: false,
        };
        setMessages((prev) => [...prev, optimisticMsg]);
        socket.emit(SOCKET_EVENTS.SEND_MESSAGE, {
          receiverId: activeChat.id,
          content: trimmed,
          tempId,
        });
      }
    },
    [socket, activeChat, user]
  );

  const emitTyping = useCallback(
    (isTyping) => {
      if (!socket || !activeChat) return;
      if (activeChat.type === 'group') {
        socket.emit(SOCKET_EVENTS.GROUP_TYPING, { groupId: activeChat.id, isTyping });
      } else {
        socket.emit(SOCKET_EVENTS.TYPING, { receiverId: activeChat.id, isTyping });
      }
    },
    [socket, activeChat]
  );

  const createGroupAction = useCallback(
    async (name, memberIds) => {
      const res = await createGroupAPI({ name, members: memberIds });
      const group = res.data;
      setGroups((prev) => [group, ...prev]);
      if (socket) {
        socket.emit(SOCKET_EVENTS.GROUP_CREATED, { group });
      }
      return group;
    },
    [socket]
  );

  const leaveGroupAction = useCallback(
    async (groupId) => {
      await leaveGroupAPI(groupId);
      setGroups((prev) => prev.filter((g) => g._id !== groupId));
      if (socket) {
        socket.emit(SOCKET_EVENTS.LEAVE_GROUP, { groupId });
      }
      if (activeChat?.type === 'group' && activeChat?.id === groupId) {
        setActiveChat(null);
        setMessages([]);
      }
    },
    [socket, activeChat]
  );

  return (
    <ChatContext.Provider
      value={{
        users,
        usersLoading,
        onlineUserIds,
        activeChat,
        activeTab,
        setActiveTab,
        selectChat,
        messages,
        messagesLoading,
        hasMoreMessages,
        loadMoreMessages,
        sendMessage: sendMessageAction,
        emitTyping,
        typingUsers,
        groups,
        groupsLoading,
        createGroup: createGroupAction,
        leaveGroup: leaveGroupAction,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}
