'use client';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { ease, useReduced } from '@/lib/motion';

export function Reveal({ children, delay = 0, y = 28, className, as = 'div' }: { children: ReactNode; delay?: number; y?: number; className?: string; as?: 'div' | 'li' | 'section' | 'p' }) {
  const reduced = useReduced();
  const M = motion[as] as typeof motion.div;
  return (
    <M className={className} initial={reduced ? false : { opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-8% 0px' }} transition={{ duration: 0.9, delay, ease }}>
      {children}
    </M>
  );
}

/** Masked line-by-line headline reveal. Pass lines separately. */
export function RevealLines({ lines, className = '', lineClass = '', delay = 0 }: { lines: ReactNode[]; className?: string; lineClass?: string; delay?: number }) {
  const reduced = useReduced();
  return (
    <span className={className}>
      {lines.map((l, i) => (
        <span key={i} className={`block overflow-hidden pb-[0.12em] ${lineClass}`}>
          <motion.span className="block" initial={reduced ? false : { y: '110%' }} animate={{ y: 0 }} transition={{ duration: 1.1, delay: delay + i * 0.12, ease }}>{l}</motion.span>
        </span>
      ))}
    </span>
  );
}

/** Pulls its child toward the pointer. Disabled on touch devices and for reduced motion. */
export function Magnetic({ children, strength = 0.35, className = '' }: { children: ReactNode; strength?: number; className?: string }) {
  const reduced = useReduced();
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0), y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 }), sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 });
  const [fine, setFine] = useState(false);
  useEffect(() => setFine(window.matchMedia('(pointer: fine)').matches), []);
  if (reduced || !fine) return <div className={`inline-block ${className}`}>{children}</div>;
  return (
    <motion.div ref={ref} className={`inline-block ${className}`} style={{ x: sx, y: sy }}
      onMouseMove={(e) => { const r = ref.current!.getBoundingClientRect(); x.set((e.clientX - (r.left + r.width / 2)) * strength); y.set((e.clientY - (r.top + r.height / 2)) * strength); }}
      onMouseLeave={() => { x.set(0); y.set(0); }}>
      {children}
    </motion.div>
  );
}

/** Counts up to `value` with easing when scrolled into view. */
export function CountUp({ value, format = (n: number) => Math.round(n).toLocaleString(), duration = 1.4, className }: { value: number; format?: (n: number) => string; duration?: number; className?: string }) {
  const reduced = useReduced();
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(reduced ? value : 0);
  const from = useRef(0);
  useEffect(() => {
    if (reduced) { setShown(value); return; }
    const start = performance.now(); const a = from.current; let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / (duration * 1000));
      const e = 1 - Math.pow(1 - p, 4);
      setShown(a + (value - a) * e);
      if (p < 1) raf = requestAnimationFrame(tick); else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced, duration]);
  return <span ref={ref} className={`tnum ${className || ''}`}>{format(shown)}</span>;
}

export function Marquee({ items, className = '' }: { items: string[]; className?: string }) {
  const row = [...items, ...items];
  return (
    <div className={`overflow-hidden ${className}`} aria-hidden="true">
      <div className="flex w-max animate-marquee items-center gap-8 whitespace-nowrap">
        {row.concat(row).map((t, i) => (
          <span key={i} className="inline-flex items-center gap-8">
            <span>{t}</span>
            <span className="text-brass/70">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
