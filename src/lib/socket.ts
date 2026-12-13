'use client';
import { io, Socket } from 'socket.io-client';

export function socketUrl() {
  if (process.env.NEXT_PUBLIC_WS_URL) return process.env.NEXT_PUBLIC_WS_URL;
  if (typeof window !== 'undefined' && window.location.hostname === 'localhost') return 'http://127.0.0.1:4000';
  return typeof window !== 'undefined' ? window.location.origin : '';
}
type AuthFn = (cb: (data: object) => void) => void;
export function connectSocket(auth?: AuthFn): Socket {
  return io(socketUrl(), { transports: ['websocket', 'polling'], auth, reconnectionDelayMax: 8000 });
}
