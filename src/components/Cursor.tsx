'use client';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useReduced } from '@/lib/motion';

/** A soft ring that follows the pointer on desktop only. The native cursor is never hidden. */
export function Cursor() {
  const reduced = useReduced();
  const [on, setOn] = useState(false);
  const [big, setBig] = useState(false);
  const x = useMotionValue(-100), y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 380, damping: 32, mass: 0.35 }), sy = useSpring(y, { stiffness: 380, damping: 32, mass: 0.35 });
  useEffect(() => {
    if (reduced || !window.matchMedia('(pointer: fine)').matches) return;
    setOn(true);
    const move = (e: MouseEvent) => { x.set(e.clientX); y.set(e.clientY); setBig(!!(e.target as HTMLElement)?.closest?.('a,button,[role=button],[data-cursor]')); };
    window.addEventListener('mousemove', move, { passive: true });
    return () => window.removeEventListener('mousemove', move);
  }, [reduced, x, y]);
  if (!on) return null;
  return (
    <motion.div aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[90] rounded-full border border-brass mix-blend-screen"
      style={{ x: sx, y: sy, translateX: '-50%', translateY: '-50%' }} animate={{ width: big ? 56 : 22, height: big ? 56 : 22, backgroundColor: big ? 'rgba(16,185,129,.22)' : 'rgba(16,185,129,0)' }} transition={{ duration: 0.25 }} />
  );
}
