'use client';
import { useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useMotionPref = create<{ userReduce: boolean; set: (v: boolean) => void }>()(
  persist((set) => ({ userReduce: false, set: (userReduce) => set({ userReduce }) }), { name: 'wh-motion-v1' }),
);

/** Defer browser preferences until hydration so server and client markup stay in sync. */
export function useReduced() {
  const os = useReducedMotion();
  const user = useMotionPref((s) => s.userReduce);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);
  return hydrated && (!!os || user);
}

export const spring = { type: 'spring', stiffness: 260, damping: 26, mass: 0.8 } as const;
export const springSoft = { type: 'spring', stiffness: 140, damping: 22 } as const;
export const ease = [0.22, 1, 0.36, 1] as const;
