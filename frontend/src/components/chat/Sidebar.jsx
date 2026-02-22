import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useChat } from '../../hooks/useChat';
import Avatar from '../common/Avatar';
import UserList from './UserList';
import GroupList from './GroupList';
import CreateGroupModal from './CreateGroupModal';

export default function Sidebar({ onUserSelect }) {
  const { user, logout } = useAuth();
  const { activeTab, setActiveTab } = useChat();
  const [showCreateGroup, setShowCreateGroup] = useState(false);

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

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('dms')}
          className={`flex-1 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
            activeTab === 'dms'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          DMs
        </button>
        <button
          onClick={() => setActiveTab('groups')}
          className={`flex-1 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
            activeTab === 'groups'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Groups
        </button>
      </div>

      {/* Create Group button (shown on groups tab) */}
      {activeTab === 'groups' && (
        <div className="px-4 py-2 border-b border-gray-100">
          <button
            onClick={() => setShowCreateGroup(true)}
            className="w-full py-1.5 text-xs font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
          >
            + Create Group
          </button>
        </div>
      )}

      {/* List */}
      {activeTab === 'dms' ? (
        <UserList onUserSelect={onUserSelect} />
      ) : (
        <GroupList onGroupSelect={onUserSelect} />
      )}

      {/* Logout button */}
      <div className="border-t border-gray-200 p-4">
        <button
          onClick={logout}
          className="w-full py-2 px-4 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
        >
          Log Out
        </button>
      </div>

      {showCreateGroup && <CreateGroupModal onClose={() => setShowCreateGroup(false)} />}
    </div>
  );
}
