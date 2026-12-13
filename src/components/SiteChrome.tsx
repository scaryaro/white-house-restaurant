'use client';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';
import { cartCount, useCart, useHydrated, useUI } from '@/lib/cart';
import { useMoney, useSettings, todayHours } from '@/lib/hooks';
import { to12h } from '@/lib/format';
import { Settings } from '@/lib/types';
import { useMotionPref } from '@/lib/motion';
import { CartDrawer } from './CartDrawer';
import { Cursor } from './Cursor';
import { Icon } from './Icon';
import { InstallPrompt } from './InstallPrompt';
import { SmoothScroll } from './SmoothScroll';
import { Magnetic } from './motion-kit';
import { StickyOrderBar } from './StickyOrderBar';
import { SupportLinks } from './SupportLinks';
import { AssistantWidget } from './assistant/AssistantWidget';

export function Logo({ className = '', logoImage }: { className?: string; logoImage?: string | null }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      {logoImage ? <Image src={logoImage} alt="" width={44} height={44} unoptimized className="h-10 w-10 shrink-0 object-contain" />
        : <svg width="34" height="40" viewBox="0 0 26 30" fill="none" aria-hidden="true"><path d="M2 29V13C2 6.4 7 1.5 13 1.5S24 6.4 24 13v16" stroke="currentColor" strokeWidth="1.8" /><path d="M8 29V14c0-3.3 2.3-5.5 5-5.5s5 2.2 5 5.5v15" stroke="rgb(var(--accent))" strokeWidth="1.8" /><path d="M0 29h26" stroke="currentColor" strokeWidth="1.8" /></svg>}
      <span className="font-display text-[1.55rem] font-semibold leading-none tracking-tight">White House</span>
    </span>
  );
}

function OpenPill({ s }: { s: Settings }) {
  const open = s.isOpenNow;
  const t = todayHours(s).hours;
  return (
    <span className="hidden items-center gap-2 rounded-full border border-line/15 px-3 py-1.5 text-xs font-semibold lg:inline-flex">
      <span className={`h-2 w-2 rounded-full ${open ? 'bg-accent animate-pulseRing' : 'bg-danger'}`} />
      {open ? 'Open now' : 'Closed'}{t && !t.closed ? ` · ${to12h(t.open)} – ${to12h(t.close)}` : ''}
    </span>
  );
}

export function Header({ settings }: { settings: Settings }) {
  const path = usePathname();
  const hydrated = useHydrated();
  const count = useCart((s) => cartCount(s.lines));
  const setOpen = useUI((s) => s.setCartOpen);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 24));
  useEffect(() => setMenu(false), [path]);
  const links = [['/menu', 'Menu'], ['/#how', 'How it works'], ['/#visit', 'Visit'], ['/track', 'Track order']];
  return (
    <>
      <header className={`site-header fixed inset-x-0 top-0 z-50 border-b text-ink backdrop-blur-xl transition-[background-color,box-shadow,border-color] duration-500 ${scrolled ? 'border-line/15 bg-white shadow-[0_18px_50px_-30px_rgba(2,6,23,0.55)]' : 'border-line/10 bg-white/90'}`}>
        <AnnouncementBar s={settings} hidden={scrolled} />
        <div className={`mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 transition-all duration-500 md:gap-8 md:px-10 ${scrolled ? 'py-2.5' : 'py-3.5 md:py-4'}`}>
          <Link href="/" aria-label="White House home" className="text-ink"><Logo logoImage={settings.brand.logoImage} /></Link>
          <nav aria-label="Main" className="hidden items-center gap-1 rounded-full border border-line/10 bg-bg/50 p-1.5 text-[13px] font-semibold backdrop-blur-xl md:flex">
            {links.map(([h, l]) => <Link key={h} href={h} aria-current={path === h ? 'page' : undefined}
              className={`rounded-full px-4 py-2.5 transition-colors ${path === h ? 'bg-accent text-accent-ink' : 'text-muted hover:bg-line/10 hover:text-ink'}`}>{l}</Link>)}
          </nav>
          <div className="flex shrink-0 items-center gap-2.5 md:gap-3">
            <OpenPill s={settings} />
            <button onClick={() => setOpen(true)} aria-label={`Open cart, ${hydrated ? count : 0} items`} className="btn btn-primary relative !px-4 !py-2.5">
              <Icon name="bag" size={18} /><span className="hidden sm:inline">Cart</span>
              <AnimatePresence mode="popLayout">
                {hydrated && count > 0 && <motion.span key={count} initial={{ scale: 0.4, y: -6 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.4 }} className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-bg px-1 text-[11px] font-extrabold text-ink">{count}</motion.span>}
              </AnimatePresence>
            </button>
            <button className="grid h-10 w-10 place-items-center rounded-full border border-line/20 md:hidden" onClick={() => setMenu(true)} aria-label="Open navigation"><Icon name="menu" /></button>
          </div>
        </div>
      </header>
      <AnimatePresence>
        {menu && (
          <motion.div initial={{ clipPath: 'circle(0% at 90% 4%)' }} animate={{ clipPath: 'circle(150% at 90% 4%)' }} exit={{ clipPath: 'circle(0% at 90% 4%)' }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[60] bg-[linear-gradient(160deg,rgb(var(--surface)),rgb(var(--bg)))] text-ink md:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <button onClick={() => setMenu(false)} aria-label="Close navigation" className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-full border border-line/20"><Icon name="close" /></button>
            <nav className="flex h-full flex-col justify-center gap-5 px-8">
              {links.map(([h, l], i) => <motion.div key={h} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 + i * 0.07 }}><Link href={h} className="font-display text-6xl font-bold">{l}</Link></motion.div>)}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function AnnouncementBar({ s, hidden }: { s: Settings; hidden?: boolean }) {
  const a = s.store.announcement;
  const closed = !s.isOpenNow;
  if (!(a.enabled && a.text) && !closed) return null;
  return (
    <div className={`grid overflow-hidden bg-[linear-gradient(100deg,rgb(var(--brass)),rgb(var(--accent)))] text-accent-ink transition-[grid-template-rows] duration-500 ${hidden ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'}`} role="status">
      <p className="min-h-0 overflow-hidden px-4 py-2 text-center text-[13px] font-semibold">{a.enabled && a.text ? a.text : 'We are currently marked closed, but online orders are still available.'}</p>
    </div>
  );
}

export function Footer({ settings }: { settings: Settings }) {
  const reduce = useMotionPref((s) => s.userReduce);
  const setReduce = useMotionPref((s) => s.set);
  const hydrated = useHydrated();
  return (
    <footer className="relative mt-24 overflow-hidden border-t border-line/10 bg-surface/40 text-ink backdrop-blur-xl">
      <div className="mx-auto max-w-[1400px] px-5 pt-14 md:px-10 md:pt-20">
        <div className="grid gap-12 border-b border-line/10 pb-12 md:grid-cols-12 md:gap-10">
          <div className="md:col-span-5">
            <Logo logoImage={settings.brand.logoImage} className="text-ink" />
            <p className="mt-8 max-w-lg font-display text-3xl font-bold leading-tight md:text-4xl">{settings.brand.tagline || 'A table, a house, a welcome.'}</p>
            <p className="mt-4 max-w-md text-sm leading-6 text-muted">Pay by bank transfer at checkout, upload your proof, and we start cooking once it is verified.</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-10 text-sm sm:grid-cols-2 lg:grid-cols-4 md:col-span-7">
            <div>
              <p className="mb-4 text-[11px] font-bold uppercase tracking-[.18em] text-brass">Order</p>
              <ul className="space-y-3 text-muted">
                <li><Link className="transition-colors hover:text-ink" href="/menu">Menu</Link></li>
                <li><Link className="transition-colors hover:text-ink" href="/checkout">Checkout</Link></li>
                <li><Link className="transition-colors hover:text-ink" href="/track">Track an order</Link></li>
              </ul>
            </div>
            <div>
              <p className="mb-4 text-[11px] font-bold uppercase tracking-[.18em] text-brass">Visit</p>
              <ul className="space-y-3 break-words text-muted">
                <li>{settings.store.address || 'Address coming soon'}</li>
              </ul>
            </div>
            <div>
              <p className="mb-4 text-[11px] font-bold uppercase tracking-[.18em] text-brass">Preferences</p>
              <label className="flex cursor-pointer items-center gap-2 text-muted">
                <input type="checkbox" checked={hydrated && reduce} onChange={(e) => setReduce(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" />
                Reduce motion
              </label>
              <Link href="/admin/login" className="mt-4 inline-flex rounded-full border border-line/15 px-3 py-1.5 text-muted transition-colors hover:border-accent/50 hover:text-ink">Staff sign in</Link>
            </div>
            <SupportLinks settings={settings} className="text-muted" heading="Support" headingClassName="mb-4 text-[11px] font-bold uppercase tracking-[.18em] text-brass" />
          </nav>
        </div>
      </div>
      <div aria-hidden="true" className="select-none whitespace-nowrap text-center font-display font-extrabold leading-[0.8] tracking-tightest text-transparent" style={{ fontSize: 'clamp(4rem, 17.4vw, 15rem)', WebkitTextStroke: '1px rgb(var(--brass) / .22)' }}>WHITE HOUSE</div>
      <div className="mx-auto flex max-w-[1400px] flex-col gap-2 border-t border-line/10 px-5 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between md:px-10">
        <p>© {new Date().getFullYear()} White House. All rights reserved.</p>
        <p>Delivery · Pickup · Bank transfer</p>
      </div>
    </footer>
  );
}

export function SiteChrome({ settings: initial, children }: { settings: Settings | null; children: ReactNode }) {
  const { data } = useSettings(initial);
  const s = data!;
  useMoney();
  return (
    <>
      <SmoothScroll /><Cursor />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -right-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-accent/10 blur-[130px]" />
        <div className="absolute -left-40 top-1/2 h-[28rem] w-[28rem] rounded-full bg-sage/10 blur-[130px]" />
        <div className="absolute bottom-0 right-1/3 h-[24rem] w-[24rem] rounded-full bg-violet/10 blur-[130px]" />
      </div>
      <a href="#main" className="sr-only z-[100] rounded bg-ink px-4 py-2 text-bg focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <Header settings={s} />
      <main id="main">{children}</main>
      <Footer settings={s} />
      <CartDrawer />
      <StickyOrderBar />
      <InstallPrompt />
      <AssistantWidget settings={s} />
    </>
  );
}
