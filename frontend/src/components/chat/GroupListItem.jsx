import { memo } from 'react';
import { useChat } from '../../hooks/useChat';
import Avatar from '../common/Avatar';

function GroupListItem({ group, onSelect }) {
  const { activeChat } = useChat();
  const isActive = activeChat?.type === 'group' && activeChat?.id === group._id;

  return (
    <button
      onClick={() => onSelect(group._id)}
      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-100 ${
        isActive ? 'bg-blue-50 border-r-2 border-blue-600' : ''
      }`}
      aria-label={`Group: ${group.name}`}
    >
      <div className="relative">
        <Avatar name={group.name} size="sm" />
        <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-gray-200 text-[9px] font-bold text-gray-600 border border-white">
          {group.members?.length || 0}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-gray-900 truncate">{group.name}</p>
        <p className="text-xs text-gray-400">
          {group.members?.length || 0} members
        </p>
      </div>
    </button>
  );
}

export default memo(GroupListItem);
