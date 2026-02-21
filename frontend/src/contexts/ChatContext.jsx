import { createContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import { getUsers, getMessages } from '../api/chat';
import { SOCKET_EVENTS, MESSAGES_PER_PAGE } from '../utils/constants';

export const ChatContext = createContext(null);

export function ChatProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const { socket, isConnected } = useSocket();

  const [users, setUsers] = useState([]);
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [usersLoading, setUsersLoading] = useState(false);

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
    getMessages(activeChat, 1, MESSAGES_PER_PAGE)
      .then((res) => {
        const msgs = res.data.messages ?? res.data;
        setMessages(Array.isArray(msgs) ? msgs : []);
        setHasMoreMessages(Array.isArray(msgs) && msgs.length >= MESSAGES_PER_PAGE);
      })
      .catch(console.error)
      .finally(() => setMessagesLoading(false));
  }, [activeChat]);

  // Load more messages (pagination)
  const loadMoreMessages = useCallback(async () => {
    if (!activeChat || messagesLoading || !hasMoreMessages) return;
    const nextPage = currentPage + 1;
    setMessagesLoading(true);
    try {
      const res = await getMessages(activeChat, nextPage, MESSAGES_PER_PAGE);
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

    const handleReceiveMessage = (message) => {
      const isActiveConvo =
        (message.senderId === activeChat && message.receiverId === user._id) ||
        (message.senderId === user._id && message.receiverId === activeChat);
      if (isActiveConvo) {
        setMessages((prev) => [...prev, message]);
      }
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

    const handleTypingIndicator = ({ userId, isTyping }) => {
      setTypingUsers((prev) => {
        const next = new Set(prev);
        isTyping ? next.add(userId) : next.delete(userId);
        return next;
      });
    };

    const handleMessageSent = (message) => {
      setMessages((prev) =>
        prev.map((m) => (m.tempId && m.tempId === message.tempId ? message : m))
      );
    };

    socket.on(SOCKET_EVENTS.RECEIVE_MESSAGE, handleReceiveMessage);
    socket.on(SOCKET_EVENTS.USER_ONLINE, handleUserOnline);
    socket.on(SOCKET_EVENTS.USER_OFFLINE, handleUserOffline);
    socket.on(SOCKET_EVENTS.TYPING_INDICATOR, handleTypingIndicator);
    socket.on(SOCKET_EVENTS.MESSAGE_SENT, handleMessageSent);

    return () => {
      socket.off(SOCKET_EVENTS.RECEIVE_MESSAGE, handleReceiveMessage);
      socket.off(SOCKET_EVENTS.USER_ONLINE, handleUserOnline);
      socket.off(SOCKET_EVENTS.USER_OFFLINE, handleUserOffline);
      socket.off(SOCKET_EVENTS.TYPING_INDICATOR, handleTypingIndicator);
      socket.off(SOCKET_EVENTS.MESSAGE_SENT, handleMessageSent);
    };
  }, [socket, isConnected, activeChat, user]);

  const selectChat = useCallback((userId) => {
    setActiveChat(userId);
    setTypingUsers((prev) => {
      const next = new Set(prev);
      next.delete(userId);
      return next;
    });
  }, []);

  const sendMessageAction = useCallback(
    (content) => {
      if (!socket || !activeChat || !content.trim()) return;
      const tempId = `temp-${Date.now()}`;
      const optimisticMsg = {
        tempId,
        senderId: user._id,
        receiverId: activeChat,
        content: content.trim(),
        timestamp: new Date().toISOString(),
        isRead: false,
      };
      setMessages((prev) => [...prev, optimisticMsg]);
      socket.emit(SOCKET_EVENTS.SEND_MESSAGE, {
        receiverId: activeChat,
        content: content.trim(),
        tempId,
      });
    },
    [socket, activeChat, user]
  );

  const emitTyping = useCallback(
    (isTyping) => {
      if (!socket || !activeChat) return;
      socket.emit(SOCKET_EVENTS.TYPING, { receiverId: activeChat, isTyping });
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
        selectChat,
        messages,
        messagesLoading,
        hasMoreMessages,
        loadMoreMessages,
        sendMessage: sendMessageAction,
        emitTyping,
        typingUsers,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}
