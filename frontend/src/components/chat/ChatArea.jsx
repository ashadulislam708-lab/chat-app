import { useChat } from '../../hooks/useChat';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import TypingIndicator from './TypingIndicator';
import EmptyChat from './EmptyChat';

export default function ChatArea() {
  const { activeChat, typingUsers, users } = useChat();

  if (!activeChat) return <EmptyChat />;

  // Build typing names array
  const typingNames = [];
  for (const typerId of typingUsers) {
    const u = users.find((u) => u._id === typerId);
    if (u) typingNames.push(u.name);
  }

  return (
    <div className="flex flex-col h-full bg-white">
      <ChatHeader />
      <MessageList />
      {typingNames.length > 0 && <TypingIndicator names={typingNames} />}
      <MessageInput />
    </div>
  );
}
