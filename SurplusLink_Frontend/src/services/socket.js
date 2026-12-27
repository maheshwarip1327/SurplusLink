import { io } from 'socket.io-client';

let socketInstance = null;
let activeToken = '';

export function getSocket(token) {
  if (!token) return null;
  if (socketInstance && activeToken === token) {
    return socketInstance;
  }
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  activeToken = token;
  const rawSocketUrl = (import.meta.env.VITE_SOCKET_URL || window.location.origin).trim().replace(/\/+$/, '');
  const socketUrl = rawSocketUrl || window.location.origin;
  socketInstance = io(socketUrl, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
    activeToken = '';
  }
}
