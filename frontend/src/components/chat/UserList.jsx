import { useChat } from '../../hooks/useChat';
import UserListItem from './UserListItem';
import LoadingSpinner from '../common/LoadingSpinner';

export default function UserList({ onUserSelect }) {
  const { users, usersLoading, onlineUserIds, selectChat } = useChat();

  const handleSelect = (userId) => {
    selectChat('user', userId);
    onUserSelect?.();
  };

  // Sort online users to the top
  const sortedUsers = [...users].sort((a, b) => {
    const aOnline = onlineUserIds.has(a._id);
    const bOnline = onlineUserIds.has(b._id);
    if (aOnline && !bOnline) return -1;
    if (!aOnline && bOnline) return 1;
    return a.name.localeCompare(b.name);
  });

  if (usersLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <LoadingSpinner size="sm" />
      </div>
    );
  }

  if (sortedUsers.length === 0) {
    return (
      <div className="px-4 py-8 text-center text-sm text-gray-400">
        No other users found
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {sortedUsers.map((user) => (
        <UserListItem key={user._id} user={user} onSelect={handleSelect} />
      ))}
    </div>
  );
}
