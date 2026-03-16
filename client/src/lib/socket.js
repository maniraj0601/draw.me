import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

// Singleton — one connection for the whole app lifetime
const socket = io(SOCKET_URL, { autoConnect: false });

export default socket;
