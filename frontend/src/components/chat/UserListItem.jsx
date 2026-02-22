import { memo } from 'react';
import { useChat } from '../../hooks/useChat';
import Avatar from '../common/Avatar';

function UserListItem({ user, onSelect }) {
  const { activeChat, onlineUserIds } = useChat();
  const isActive = activeChat?.type === 'user' && activeChat?.id === user._id;
  const isOnline = onlineUserIds.has(user._id);

  return (
    <button
      onClick={() => onSelect(user._id)}
      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-100 ${
        isActive ? 'bg-blue-50 border-r-2 border-blue-600' : ''
      }`}
      aria-label={`Chat with ${user.name}`}
    >
      <div className="relative">
        <Avatar name={user.name} size="sm" />
        <span
          className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${
            isOnline ? 'bg-green-500' : 'bg-gray-300'
          }`}
          aria-label={isOnline ? 'Online' : 'Offline'}
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-gray-900 truncate">{user.name}</p>
        <p className={`text-xs ${isOnline ? 'text-green-600' : 'text-gray-400'}`}>
          {isOnline ? 'Online' : 'Offline'}
        </p>
      </div>
    </button>
  );
}

export default memo(UserListItem);
