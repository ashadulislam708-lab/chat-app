import { useChat } from '../../hooks/useChat';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import TypingIndicator from './TypingIndicator';
import EmptyChat from './EmptyChat';

export default function ChatArea() {
  const { activeChat, typingUsers, users } = useChat();

  if (!activeChat) return <EmptyChat />;

  const isTyping = typingUsers.has(activeChat);
  const recipient = users.find((u) => u._id === activeChat);

  return (
    <div className="flex flex-col h-full bg-white">
      <ChatHeader />
      <MessageList />
      {isTyping && recipient && <TypingIndicator userName={recipient.name} />}
      <MessageInput />
    </div>
  );
}
