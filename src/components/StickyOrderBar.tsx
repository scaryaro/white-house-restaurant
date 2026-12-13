'use client';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cartCount, cartSubtotal, useCart, useHydrated, useUI } from '@/lib/cart';
import { useMoney } from '@/lib/hooks';
import { useReduced } from '@/lib/motion';
import { Icon } from './Icon';

/** Mobile-only quick order bar. Appears on the home page once the hero is scrolled past. */
export function StickyOrderBar() {
  const path = usePathname();
  const reduced = useReduced();
  const hydrated = useHydrated();
  const { lines } = useCart();
  const setCartOpen = useUI((s) => s.setCartOpen);
  const fmt = useMoney();
  const [scrolled, setScrolled] = useState(false);
  const onHome = path === '/';
  const count = hydrated ? cartCount(lines) : 0;
  const subtotal = hydrated ? cartSubtotal(lines) : 0;
  const visible = onHome && scrolled;

  useEffect(() => {
    if (!onHome) return;
    const onScroll = () => setScrolled(window.scrollY > 480);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [onHome]);

  useEffect(() => {
    const root = document.documentElement;
    if (visible) root.setAttribute('data-sticky-order', 'true');
    else root.removeAttribute('data-sticky-order');
    return () => root.removeAttribute('data-sticky-order');
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="region"
          aria-label="Quick order"
          initial={reduced ? false : { y: 96 }}
          animate={{ y: 0 }}
          exit={{ y: 96 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-0 z-[55] border-t border-line/15 bg-bg/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-12px_40px_-24px_rgb(var(--accent)/.5)] backdrop-blur-xl md:hidden"
        >
          <div className="mx-auto flex max-w-lg items-center gap-3">
            {count > 0 ? (
              <>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-[.14em] text-muted">{count} {count === 1 ? 'item' : 'items'}</p>
                  <p className="tnum truncate font-display text-xl leading-tight">{fmt(subtotal)}</p>
                </div>
                <button type="button" onClick={() => setCartOpen(true)} className="btn btn-primary shrink-0">
                  View order <Icon name="arrow" size={17} />
                </button>
              </>
            ) : (
              <>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-[.14em] text-muted">Ready when you are</p>
                  <p className="truncate font-display text-xl leading-tight">From our fire to your table.</p>
                </div>
                <Link href="/menu" className="btn btn-primary shrink-0">
                  Order now <Icon name="arrow" size={17} />
                </Link>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
