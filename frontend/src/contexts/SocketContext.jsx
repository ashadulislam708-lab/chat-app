import { createContext, useEffect, useState, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import { connectSocket, disconnectSocket } from '../socket/socket';
import { SOCKET_EVENTS } from '../utils/constants';

export const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, user, isAuthenticated } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      disconnectSocket();
      socketRef.current = null;
      setIsConnected(false);
      return;
    }

    const socket = connectSocket(token);
    socketRef.current = socket;

    const onConnect = () => {
      setIsConnected(true);
      socket.emit(SOCKET_EVENTS.JOIN, user._id);
    };
    const onDisconnect = () => setIsConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      disconnectSocket();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [isAuthenticated, token, user]);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
}
