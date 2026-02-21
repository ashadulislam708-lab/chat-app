import { useAuth } from '../../hooks/useAuth';
import Avatar from '../common/Avatar';
import UserList from './UserList';

export default function Sidebar({ onUserSelect }) {
  const { user, logout } = useAuth();

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      {/* Current user info */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-gray-200">
        <Avatar name={user?.name} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900 truncate">{user?.name}</p>
          <p className="text-xs text-gray-500 truncate">{user?.email}</p>
        </div>
      </div>

      {/* Search / label */}
      <div className="px-4 py-3 border-b border-gray-100">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Conversations</h2>
      </div>

      {/* User list */}
      <UserList onUserSelect={onUserSelect} />

      {/* Logout button */}
      <div className="border-t border-gray-200 p-4">
        <button
          onClick={logout}
          className="w-full py-2 px-4 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
        >
          Log Out
        </button>
      </div>
    </div>
  );
}
