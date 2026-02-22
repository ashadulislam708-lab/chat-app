import { useState, useRef, useCallback, useEffect } from 'react';
import { useChat } from '../../hooks/useChat';
import { useDebounce } from '../../hooks/useDebounce';
import { VALIDATION } from '../../utils/constants';

export default function MessageInput() {
  const { sendMessage, emitTyping, activeChat } = useChat();
  const [text, setText] = useState('');
  const inputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const stopTyping = useCallback(() => {
    emitTyping(false);
  }, [emitTyping]);

  const debouncedStopTyping = useDebounce(stopTyping, 1000);

  const handleChange = (e) => {
    const value = e.target.value;
    if (value.length <= VALIDATION.MESSAGE_MAX_LENGTH) {
      setText(value);
      emitTyping(true);
      debouncedStopTyping();
    }
  };

  const handleSend = () => {
    if (!text.trim()) return;
    sendMessage(text);
    setText('');
    emitTyping(false);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Focus input when chat changes
  const chatKey = activeChat ? `${activeChat.type}_${activeChat.id}` : null;
  useEffect(() => {
    if (chatKey) {
      inputRef.current?.focus();
    }
    setText('');
  }, [chatKey]);

  return (
    <div className="border-t border-gray-200 bg-white px-4 py-3">
      <div className="flex items-end gap-2">
        <textarea
          ref={inputRef}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          rows={1}
          className="flex-1 resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-500 max-h-32"
          disabled={!activeChat}
        />
        <button
          onClick={handleSend}
          disabled={!text.trim() || !activeChat}
          className="shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          aria-label="Send message"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
            <path d="M3.105 2.288a.75.75 0 0 0-.826.95l1.414 4.926A1.5 1.5 0 0 0 5.135 9.25h6.115a.75.75 0 0 1 0 1.5H5.135a1.5 1.5 0 0 0-1.442 1.086l-1.414 4.926a.75.75 0 0 0 .826.95 28.897 28.897 0 0 0 15.293-7.155.75.75 0 0 0 0-1.114A28.897 28.897 0 0 0 3.105 2.288Z" />
          </svg>
        </button>
      </div>
      {text.length > 0 && (
        <p className={`text-xs mt-1 text-right ${text.length > VALIDATION.MESSAGE_MAX_LENGTH * 0.9 ? 'text-red-500' : 'text-gray-400'}`}>
          {text.length}/{VALIDATION.MESSAGE_MAX_LENGTH}
        </p>
      )}
    </div>
  );
}
