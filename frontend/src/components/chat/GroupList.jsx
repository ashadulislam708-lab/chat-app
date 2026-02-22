import { useChat } from '../../hooks/useChat';
import GroupListItem from './GroupListItem';
import LoadingSpinner from '../common/LoadingSpinner';

export default function GroupList({ onGroupSelect }) {
  const { groups, groupsLoading, selectChat } = useChat();

  const handleSelect = (groupId) => {
    selectChat('group', groupId);
    onGroupSelect?.();
  };

  if (groupsLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <LoadingSpinner size="sm" />
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="px-4 py-8 text-center text-sm text-gray-400">
        No groups yet. Create one!
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {groups.map((group) => (
        <GroupListItem key={group._id} group={group} onSelect={handleSelect} />
      ))}
    </div>
  );
}
