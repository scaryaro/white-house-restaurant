'use client';
import { useQuery } from '@tanstack/react-query';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api } from './api';
import { AdminUser, Role } from './types';

export const useTheme = create<{ theme: 'dark' | 'light'; toggle: () => void }>()(
  persist((set, get) => ({ theme: 'dark', toggle: () => set({ theme: get().theme === 'dark' ? 'light' : 'dark' }) }), { name: 'wh-admin-theme' }),
);

export function useMe() {
  return useQuery({ queryKey: ['me'], queryFn: () => api<{ user: AdminUser }>('/admin/auth/me').then((r) => r.user), retry: false, staleTime: 60_000 });
}
export const can = {
  payments: (r?: Role) => r === 'OWNER' || r === 'MANAGER',
  manage: (r?: Role) => r === 'OWNER' || r === 'MANAGER',
  staff: (r?: Role) => r === 'OWNER',
};

/** New-order highlight + live feed shared between the socket and the pages. */
export const useLive = create<{
  newIds: string[]; mark: (id: string) => void; unmark: (id: string) => void;
  assistantIds: string[]; markAssistant: (id: string) => void; unmarkAssistant: (id: string) => void;
  soundOn: boolean; setSound: (v: boolean) => void;
  desktopNotifications: boolean; setDesktopNotifications: (v: boolean) => void;
}>()(
  persist((set) => ({
    newIds: [], assistantIds: [], soundOn: true, desktopNotifications: false,
    mark: (id) => set((s) => ({ newIds: s.newIds.includes(id) ? s.newIds : [...s.newIds, id] })),
    unmark: (id) => set((s) => ({ newIds: s.newIds.filter((x) => x !== id) })),
    markAssistant: (id) => { set((s) => ({ assistantIds: [...new Set([...s.assistantIds, id])] })); setTimeout(() => set((s) => ({ assistantIds: s.assistantIds.filter((x) => x !== id) })), 20000); },
    unmarkAssistant: (id) => set((s) => ({ assistantIds: s.assistantIds.filter((x) => x !== id) })),
    setSound: (soundOn) => set({ soundOn }),
    setDesktopNotifications: (desktopNotifications) => set({ desktopNotifications }),
  }), { name: 'wh-admin-live', partialize: (s) => ({ soundOn: s.soundOn, desktopNotifications: s.desktopNotifications, newIds: s.newIds }) }),
);

export function notifyDesktop(title: string, body: string, options: { tag?: string; href?: string } = {}) {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return false;
  try {
    const notice = new Notification(title, { body, icon: '/icons/icon-192.png', tag: options.tag });
    notice.onclick = () => {
      window.focus();
      if (options.href) window.location.assign(options.href);
      notice.close();
    };
    return true;
  } catch {
    return false;
  }
}

let ctx: AudioContext | null = null;
/** Two-note chime generated with WebAudio (no asset to load). */
export function chime() {
  try {
    ctx ??= new (window.AudioContext || (window as any).webkitAudioContext)();
    const t = ctx.currentTime;
    [[784, 0], [1175, 0.14], [1568, 0.3]].forEach(([f, d]) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain();
      o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.16, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.5);
      o.connect(g).connect(ctx!.destination); o.start(t + d); o.stop(t + d + 0.55);
    });
  } catch { /* audio blocked until a user gesture */ }
}

export const STATUS_TONE: Record<string, 'neutral' | 'accent' | 'sage' | 'brass' | 'gold' | 'flame' | 'violet' | 'danger'> = {
  AWAITING_VERIFICATION: 'gold', CANCELLATION_REQUESTED: 'flame', CONFIRMED: 'sage', PREPARING: 'accent', READY: 'gold', COMPLETED: 'neutral', CANCELLED: 'danger', PAYMENT_REJECTED: 'danger',
};
