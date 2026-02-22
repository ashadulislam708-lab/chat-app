import { useAuth } from '../../hooks/useAuth';
import { useChat } from '../../hooks/useChat';
import Avatar from '../common/Avatar';

export default function GroupMembersModal({ group, onClose }) {
  const { user } = useAuth();
  const { onlineUserIds, leaveGroup } = useChat();

  const handleLeave = async () => {
    await leaveGroup(group._id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-sm mx-4 bg-white rounded-xl shadow-xl">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">{group.name}</h2>
          <p className="text-xs text-gray-500">{group.members?.length || 0} members</p>
        </div>

        <div className="max-h-64 overflow-y-auto divide-y divide-gray-100">
          {group.members?.map((member) => {
            const memberId = typeof member === 'object' ? member._id : member;
            const memberName = typeof member === 'object' ? member.name : memberId;
            const isOnline = onlineUserIds.has(memberId);
            const isYou = memberId === user._id;

            return (
              <div key={memberId} className="flex items-center gap-3 px-6 py-3">
                <div className="relative">
                  <Avatar name={memberName} size="sm" />
                  <span
                    className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white ${
                      isOnline ? 'bg-green-500' : 'bg-gray-300'
                    }`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {memberName}
                    {isYou && <span className="ml-1 text-xs text-blue-600">(You)</span>}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 px-6 py-4 border-t border-gray-200">
          <button
            onClick={handleLeave}
            className="w-full py-2 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
          >
            Leave Group
          </button>
          <button
            onClick={onClose}
            className="w-full py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
