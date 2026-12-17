'use client';

import { create } from 'zustand';
import { Socket } from 'socket.io-client';
import { ChatSession } from '@/components/assistant/api';
import { connectSocket } from './socket';

export type IncomingVoiceCall = { callId: string; conversationId: string; createdAt: string };
export type VoiceCallRole = 'customer' | 'staff';
export type VoiceCallPhase = 'idle' | 'requesting' | 'ringing' | 'incoming' | 'connecting' | 'connected' | 'error';

type Store = {
  phase: VoiceCallPhase;
  role: VoiceCallRole | null;
  callId: string | null;
  conversationId: string | null;
  muted: boolean;
  remoteStream: MediaStream | null;
  error: string | null;
  incoming: IncomingVoiceCall[];
  startCustomerCall: (session: ChatSession) => Promise<void>;
  bindStaffSocket: (socket: Socket) => void;
  unbindStaffSocket: (socket: Socket) => void;
  acceptIncoming: (call: IncomingVoiceCall) => Promise<void>;
  declineIncoming: (callId: string) => void;
  endCall: () => void;
  toggleMute: () => void;
  dismissError: () => void;
};

let staffSocket: Socket | null = null;
let customerSocket: Socket | null = null;
let peer: RTCPeerConnection | null = null;
let localStream: MediaStream | null = null;
let pendingIce: RTCIceCandidateInit[] = [];
let endingLocally = false;
let staffSocketHandlers: Array<[string, (...args: any[]) => void]> = [];

function closePeer() {
  peer?.close();
  peer = null;
  pendingIce = [];
}

function stopMedia() {
  closePeer();
  localStream?.getTracks().forEach((track) => track.stop());
  localStream = null;
}

function currentSocket(role: VoiceCallRole | null) {
  return role === 'customer' ? customerSocket : staffSocket;
}

function fail(set: (value: Partial<Store>) => void, message: string) {
  const state = useVoiceCallStore.getState();
  endingLocally = true;
  if (state.callId) currentSocket(state.role)?.emit('assistant:call:end', { callId: state.callId });
  stopMedia();
  customerSocket?.disconnect();
  customerSocket = null;
  set({ phase: 'error', callId: null, muted: false, remoteStream: null, error: message });
  setTimeout(() => { endingLocally = false; }, 0);
}

function makePeer(socket: Socket, set: (value: Partial<Store>) => void, get: () => Store) {
  closePeer();
  const stream = localStream!;
  const connection = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
  peer = connection;
  stream.getAudioTracks().forEach((track) => connection.addTrack(track, stream));
  connection.ontrack = (event) => {
    const remote = event.streams[0] || new MediaStream([event.track]);
    set({ remoteStream: remote });
  };
  connection.onicecandidate = (event) => {
    const callId = get().callId;
    if (event.candidate && callId) socket.emit('assistant:call:ice', { callId, candidate: event.candidate.toJSON() });
  };
  connection.onconnectionstatechange = () => {
    if (connection.connectionState === 'connected') set({ phase: 'connected', error: null });
    if (connection.connectionState === 'failed') fail(set, 'The call could not connect. Check the network and try again.');
  };
  return connection;
}

async function addRemoteIce(candidate: RTCIceCandidateInit) {
  if (!peer || !candidate) return;
  if (!peer.remoteDescription) { pendingIce.push(candidate); return; }
  await peer.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => undefined);
}

async function setRemoteDescription(description: RTCSessionDescriptionInit) {
  if (!peer || !description) return;
  await peer.setRemoteDescription(new RTCSessionDescription(description));
  const queued = pendingIce;
  pendingIce = [];
  for (const candidate of queued) await peer.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => undefined);
}

async function handleStaffOffer(payload: { callId?: string; description?: RTCSessionDescriptionInit }, set: (value: Partial<Store>) => void, get: () => Store) {
  if (!payload.callId || payload.callId !== get().callId || get().role !== 'staff' || !payload.description || !staffSocket || !peer) return;
  try {
    await setRemoteDescription(payload.description);
    const answer = await peer.createAnswer();
    await peer.setLocalDescription(answer);
    staffSocket.emit('assistant:call:answer', { callId: payload.callId, description: peer.localDescription?.toJSON() });
  } catch {
    fail(set, 'The call could not be connected. Please try again.');
  }
}

async function handleCustomerAccepted(callId: string, set: (value: Partial<Store>) => void, get: () => Store) {
  if (get().role !== 'customer' || get().callId !== callId || !customerSocket || !peer) return;
  set({ phase: 'connecting' });
  try {
    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    customerSocket.emit('assistant:call:offer', { callId, description: peer.localDescription?.toJSON() });
  } catch {
    fail(set, 'The call could not be started. Please try again.');
  }
}

export const useVoiceCallStore = create<Store>((set, get) => ({
  phase: 'idle', role: null, callId: null, conversationId: null, muted: false, remoteStream: null, error: null, incoming: [],

  startCustomerCall: async (session) => {
    if (get().phase !== 'idle') return;
    if (!navigator.mediaDevices?.getUserMedia) { set({ phase: 'error', error: 'Voice calls are not supported in this browser.' }); return; }
    set({ phase: 'requesting', role: 'customer', conversationId: session.id, error: null, muted: false });
    try {
      localStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false });
      const socket = connectSocket((cb) => cb({ call: { conversationId: session.id, token: session.token } }));
      customerSocket = socket;
      let requested = false;
      let setupTimer = setTimeout(() => fail(set, 'Could not connect to White House. Check your network and try again.'), 15_000);
      socket.on('assistant:call:ready', () => {
        if (requested || get().role !== 'customer') return;
        requested = true;
        clearTimeout(setupTimer);
        makePeer(socket, set, get);
        setupTimer = setTimeout(() => {
          if (get().phase === 'requesting' && !get().callId) fail(set, 'White House could not start the call. Please try again.');
        }, 10_000);
        socket.emit('assistant:call:start', {}, (result: { ok: boolean; callId?: string; message?: string }) => {
          clearTimeout(setupTimer);
          if (!result?.ok || !result.callId) { fail(set, result?.message || 'White House could not take your call.'); return; }
          set({ callId: result.callId, phase: 'ringing' });
        });
      });
      socket.on('assistant:call:accepted', (event: { callId: string }) => { void handleCustomerAccepted(event.callId, set, get); });
      socket.on('assistant:call:answer', (event: { callId?: string; description?: RTCSessionDescriptionInit }) => {
        if (event.callId === get().callId && event.description) void setRemoteDescription(event.description).catch(() => fail(set, 'The call could not be connected.'));
      });
      socket.on('assistant:call:ice', (event: { callId?: string; candidate?: RTCIceCandidateInit }) => {
        if (event.callId === get().callId && event.candidate) void addRemoteIce(event.candidate);
      });
      socket.on('assistant:call:declined', () => fail(set, 'White House could not answer just now. Please try again or send a message.'));
      socket.on('assistant:call:ended', (event: { callId?: string; reason?: string }) => {
        if (!event.callId || event.callId !== get().callId || endingLocally) return;
        if (event.reason === 'missed' || event.reason === 'declined') fail(set, 'White House did not answer. Please try again or send a message.');
        else {
          endingLocally = true;
          stopMedia(); customerSocket?.disconnect(); customerSocket = null;
          set({ phase: 'idle', role: null, callId: null, conversationId: null, muted: false, remoteStream: null });
          setTimeout(() => { endingLocally = false; }, 0);
        }
      });
      socket.on('connect_error', () => { clearTimeout(setupTimer); fail(set, 'Could not reach White House. Check your connection and try again.'); });
      socket.on('disconnect', () => {
        clearTimeout(setupTimer);
        if (!endingLocally && get().role === 'customer' && get().phase !== 'idle' && get().phase !== 'error') fail(set, 'The call connection was lost. Please try again.');
      });
    } catch (error) {
      stopMedia();
      set({ phase: 'error', role: 'customer', error: error instanceof DOMException && error.name === 'NotAllowedError' ? 'Allow microphone access to call White House.' : 'Microphone access is unavailable on this device.' });
    }
  },

  bindStaffSocket: (socket) => {
    if (staffSocket === socket) return;
    if (staffSocket) get().unbindStaffSocket(staffSocket);
    staffSocket = socket;
    const handlers: Array<[string, (...args: any[]) => void]> = [];
    const on = (event: string, handler: (...args: any[]) => void) => { handlers.push([event, handler]); socket.on(event, handler); };
    on('assistant:call:incoming', (call: IncomingVoiceCall) => set((state) => ({ incoming: state.incoming.some((item) => item.callId === call.callId) ? state.incoming : [...state.incoming, call] })));
    on('assistant:call:taken', (event: { callId: string; bySocketId: string }) => {
      set((state) => ({ incoming: state.incoming.filter((item) => item.callId !== event.callId) }));
      if (event.bySocketId !== socket.id && get().callId === event.callId) fail(set, 'Another staff member answered this call.');
    });
    on('assistant:call:offer', (event: { callId?: string; description?: RTCSessionDescriptionInit }) => { void handleStaffOffer(event, set, get); });
    on('assistant:call:ice', (event: { callId?: string; candidate?: RTCIceCandidateInit }) => {
      if (event.callId === get().callId && event.candidate) void addRemoteIce(event.candidate);
    });
    on('assistant:call:ended', (event: { callId?: string; reason?: string }) => {
      set((state) => ({ incoming: state.incoming.filter((item) => item.callId !== event.callId) }));
      if (event.callId !== get().callId || endingLocally) return;
      if (event.reason === 'missed') fail(set, 'This call timed out before anyone could answer.');
      else { stopMedia(); set({ phase: 'idle', role: null, callId: null, conversationId: null, muted: false, remoteStream: null }); }
    });
    on('disconnect', () => {
      set({ incoming: [] });
      if (get().role === 'staff' && get().phase !== 'idle') fail(set, 'Staff call connection was lost.');
    });
    staffSocketHandlers = handlers;
  },

  unbindStaffSocket: (socket) => {
    if (staffSocket !== socket) return;
    staffSocketHandlers.forEach(([event, handler]) => socket.off(event, handler));
    staffSocketHandlers = [];
    staffSocket = null;
    set({ incoming: [] });
    if (get().role === 'staff' && get().phase !== 'idle') { stopMedia(); set({ phase: 'idle', role: null, callId: null, conversationId: null, muted: false, remoteStream: null }); }
  },

  acceptIncoming: async (call) => {
    if (!staffSocket || get().phase !== 'idle') return;
    set({ phase: 'requesting', role: 'staff', callId: call.callId, conversationId: call.conversationId, error: null, muted: false });
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Voice calls are not supported in this browser.');
      localStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false });
      makePeer(staffSocket, set, get);
      const socket = staffSocket;
      socket.emit('assistant:call:accept', { callId: call.callId }, (result: { ok: boolean; message?: string }) => {
        if (!result?.ok) { fail(set, result?.message || 'This call is no longer available.'); return; }
        set((state) => ({ phase: 'connecting', incoming: state.incoming.filter((item) => item.callId !== call.callId) }));
      });
    } catch (error) {
      stopMedia();
      set({ phase: 'error', role: 'staff', callId: null, error: error instanceof DOMException && error.name === 'NotAllowedError' ? 'Allow microphone access to answer this call.' : error instanceof Error ? error.message : 'Could not answer the call.' });
    }
  },

  declineIncoming: (callId) => {
    staffSocket?.emit('assistant:call:decline', { callId });
    set((state) => ({ incoming: state.incoming.filter((item) => item.callId !== callId) }));
  },

  endCall: () => {
    const { callId, role } = get();
    if (callId) currentSocket(role)?.emit('assistant:call:end', { callId });
    endingLocally = true;
    stopMedia();
    customerSocket?.disconnect();
    customerSocket = null;
    set({ phase: 'idle', role: null, callId: null, conversationId: null, muted: false, remoteStream: null, error: null });
    setTimeout(() => { endingLocally = false; }, 0);
  },

  toggleMute: () => {
    const muted = !get().muted;
    localStream?.getAudioTracks().forEach((track) => { track.enabled = !muted; });
    set({ muted });
  },

  dismissError: () => set({ phase: 'idle', role: null, callId: null, conversationId: null, muted: false, remoteStream: null, error: null }),
}));
