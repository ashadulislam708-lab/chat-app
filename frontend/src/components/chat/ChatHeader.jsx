import { useState } from 'react';
import { useChat } from '../../hooks/useChat';
import Avatar from '../common/Avatar';
import GroupMembersModal from './GroupMembersModal';

export default function ChatHeader() {
  const { activeChat, users, groups, onlineUserIds } = useChat();
  const [showMembers, setShowMembers] = useState(false);

  if (!activeChat) return null;

  if (activeChat.type === 'group') {
    const group = groups.find((g) => g._id === activeChat.id);
    if (!group) return null;

    return (
      <>
        <div className="flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-3">
          <Avatar name={group.name} size="sm" />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-gray-900">{group.name}</h2>
            <p className="text-xs text-gray-400">{group.members?.length || 0} members</p>
          </div>
          <button
            onClick={() => setShowMembers(true)}
            className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
          >
            Members
          </button>
        </div>
        {showMembers && (
          <GroupMembersModal group={group} onClose={() => setShowMembers(false)} />
        )}
      </>
    );
  }

  // DM header
  const recipient = users.find((u) => u._id === activeChat.id);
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
