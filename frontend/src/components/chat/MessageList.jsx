import { useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useChat } from '../../hooks/useChat';
import { formatDateSeparator } from '../../utils/formatters';
import MessageBubble from './MessageBubble';
import LoadingSpinner from '../common/LoadingSpinner';

export default function MessageList() {
  const { user } = useAuth();
  const { messages, messagesLoading, hasMoreMessages, loadMoreMessages, activeChat, users } = useChat();
  const bottomRef = useRef(null);
  const topRef = useRef(null);
  const containerRef = useRef(null);
  const isInitialLoad = useRef(true);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (messages.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: isInitialLoad.current ? 'instant' : 'smooth' });
      isInitialLoad.current = false;
    }
  }, [messages]);

  // Reset initial load flag when conversation changes
  useEffect(() => {
    isInitialLoad.current = true;
  }, [activeChat?.type, activeChat?.id]);

  // Intersection observer for lazy loading
  const topObserver = useCallback(
    (node) => {
      if (messagesLoading) return;
      if (topRef.current) topRef.current.disconnect?.();

      const observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting && hasMoreMessages) {
            loadMoreMessages();
          }
        },
        { threshold: 0.1 }
      );

      if (node) observer.observe(node);
      topRef.current = observer;
    },
    [messagesLoading, hasMoreMessages, loadMoreMessages]
  );

  // Group messages by date
  const groupedMessages = [];
  let lastDate = null;
  for (const msg of messages) {
    const msgDate = new Date(msg.timestamp).toDateString();
    if (msgDate !== lastDate) {
      groupedMessages.push({ type: 'separator', date: msg.timestamp, key: `sep-${msgDate}` });
      lastDate = msgDate;
    }
    groupedMessages.push({ type: 'message', data: msg, key: msg._id || msg.tempId });
  }

  // Lookup sender name for group messages
  const getSenderName = (msg) => {
    if (activeChat?.type !== 'group') return undefined;
    if (msg.senderId === user._id) return undefined;
    const sender = users.find((u) => u._id === msg.senderId);
    return sender?.name;
  };

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto px-4 py-4">
      {/* Load more trigger */}
      {hasMoreMessages && (
        <div ref={topObserver} className="flex justify-center py-2">
          {messagesLoading && <LoadingSpinner size="sm" />}
        </div>
      )}

      {messages.length === 0 && !messagesLoading && (
        <div className="flex items-center justify-center h-full text-gray-400 text-sm">
          No messages yet. Say hello!
        </div>
      )}

      {groupedMessages.map((item) => {
        if (item.type === 'separator') {
          return (
            <div key={item.key} className="flex items-center justify-center my-4">
              <span className="px-3 py-1 bg-gray-100 text-gray-500 text-xs rounded-full">
                {formatDateSeparator(item.date)}
              </span>
            </div>
          );
        }
        return (
          <MessageBubble
            key={item.key}
            message={item.data}
            isOwn={item.data.senderId === user._id}
            senderName={getSenderName(item.data)}
          />
        );
      })}

      <div ref={bottomRef} />
    </div>
  );
}
