import { useChat } from '../../hooks/useChat';
import Avatar from '../common/Avatar';

export default function ChatHeader() {
  const { activeChat, users, onlineUserIds } = useChat();

  const recipient = users.find((u) => u._id === activeChat);
  if (!recipient) return null;

  const isOnline = onlineUserIds.has(recipient._id);

  return (
    <div className="flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-3">
      <Avatar name={recipient.name} size="sm" />
      <div>
        <h2 className="text-sm font-semibold text-gray-900">{recipient.name}</h2>
        <p className={`text-xs ${isOnline ? 'text-green-600' : 'text-gray-400'}`}>
          {isOnline ? 'Online' : 'Offline'}
        </p>
      </div>
    </div>
  );
}
