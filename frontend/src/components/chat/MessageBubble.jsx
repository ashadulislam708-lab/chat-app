import { memo } from 'react';
import { formatMessageTime } from '../../utils/formatters';

function MessageBubble({ message, isOwn, senderName }) {
  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-2`}>
      <div
        className={`max-w-[75%] px-4 py-2 rounded-2xl break-words ${
          isOwn
            ? 'bg-blue-600 text-white rounded-br-md'
            : 'bg-gray-200 text-gray-900 rounded-bl-md'
        }`}
      >
        {senderName && !isOwn && (
          <p className="text-xs font-semibold text-blue-600 mb-0.5">{senderName}</p>
        )}
        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        <p
          className={`text-xs mt-1 ${
            isOwn ? 'text-blue-200' : 'text-gray-500'
          }`}
        >
          {formatMessageTime(message.timestamp)}
        </p>
      </div>
    </div>
  );
}

export default memo(MessageBubble);
