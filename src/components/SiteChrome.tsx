'use client';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ReactNode, useState } from 'react';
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
      {logoImage ? <Image src={logoImage} alt="" width={44} height={44} unoptimized className="h-9 w-9 shrink-0 rounded-full object-cover sm:h-10 sm:w-10" /> : (
        <svg viewBox="0 0 44 44" className="h-9 w-9 shrink-0 text-accent sm:h-10 sm:w-10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m4.5 20 17.5-14L39.5 20M10 17.5V38h24V17.5" />
          <path d="M17 21v4m3-4v4m3-4v4m-3 0v10" />
        </svg>
      )}
      <span className="flex flex-col leading-none"><span className="font-display text-[1.14rem] font-bold tracking-tight sm:text-[1.3rem]">White House</span><span className="mt-1 text-[9px] font-extrabold uppercase tracking-[.24em] text-brass sm:text-[10px]">Eatery</span></span>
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
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 24));
  const links = [['/', 'Home'], ['/menu', 'Menu'], ['/#about', 'About us'], ['/#visit', 'Contact']];
  const mobileLinks = [...links, ['/track', 'Track order']];
  return (
    <header className={`site-header fixed inset-x-0 top-0 z-50 border-b text-ink transition-[background-color,box-shadow,border-color] duration-500 ${scrolled ? 'border-line/25 shadow-[0_12px_30px_-20px_rgba(15,8,5,0.65)]' : 'border-line/15'}`}>
      <AnnouncementBar s={settings} hidden={scrolled} />
      <div className={`mx-auto flex max-w-[1400px] items-center justify-between gap-2 px-4 transition-all duration-500 sm:gap-4 sm:px-5 md:gap-8 md:px-10 ${scrolled ? 'py-2' : 'py-2.5 md:py-3.5'}`}>
        <Link href="/" aria-label="White House Eatery home" className="text-ink"><Logo logoImage={settings.brand.logoImage} /></Link>
        <nav aria-label="Main" className="hidden items-center gap-1 rounded-full border border-line/10 bg-bg p-1 text-[13px] font-semibold lg:flex">
          {links.map(([h, l]) => <Link key={h} href={h} aria-current={path === h ? 'page' : undefined}
            className={`rounded-full px-3 py-2.5 transition-colors xl:px-4 ${path === h ? 'bg-accent text-accent-ink' : 'text-muted hover:bg-line/10 hover:text-ink'}`}>{l}</Link>)}
        </nav>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5 md:gap-3">
          <OpenPill s={settings} />
          <button onClick={() => setOpen(true)} aria-label={`Open cart, ${hydrated ? count : 0} items`} className="btn btn-outline relative !px-3 !py-2 sm:!px-4 sm:!py-2.5">
            <Icon name="bag" size={18} /><span className="hidden sm:inline">Cart</span>
            <AnimatePresence mode="popLayout">
              {hydrated && count > 0 && <motion.span key={count} initial={{ scale: 0.4, y: -6 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.4 }} className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-bg px-1 text-[11px] font-extrabold text-ink">{count}</motion.span>}
            </AnimatePresence>
          </button>
          <Link href="/menu" className="btn btn-primary !px-3 !py-2 text-[13px] sm:!px-4 sm:!py-2.5 sm:text-sm">Order now</Link>
        </div>
      </div>
      {/* Phones and tablets get the same links as a visible strip, so no page hides navigation behind a button. */}
      <nav aria-label="Sections" className="border-t border-line/10 lg:hidden">
        <ul className="no-scrollbar mx-auto flex max-w-[1400px] items-center justify-start gap-0.5 overflow-x-auto px-2 py-2 sm:justify-center sm:gap-1 sm:px-4 md:px-8">
          {mobileLinks.map(([h, l]) => (
            <li key={h} className="shrink-0">
              <Link href={h} aria-current={path === h ? 'page' : undefined}
                className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3.5 sm:text-[13px] ${path === h ? 'bg-accent text-accent-ink' : 'text-muted hover:bg-line/10 hover:text-ink'}`}>{l}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

export function AnnouncementBar({ s, hidden }: { s: Settings; hidden?: boolean }) {
  const a = s.store.announcement;
  const closed = !s.isOpenNow;
  if (!(a.enabled && a.text) && !closed) return null;
  return (
    <div className={`grid overflow-hidden bg-[linear-gradient(100deg,rgb(var(--brass)),rgb(var(--accent)))] text-accent-ink transition-[grid-template-rows] duration-500 ${hidden ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'}`} role="status">
      <p className="min-h-0 overflow-hidden px-4 py-1.5 text-center text-[12px] font-semibold">{a.enabled && a.text ? a.text : 'Marked closed, but online orders are still open.'}</p>
    </div>
  );
}

export function Footer({ settings }: { settings: Settings }) {
  const reduce = useMotionPref((s) => s.userReduce);
  const setReduce = useMotionPref((s) => s.set);
  const hydrated = useHydrated();
  return (
    <footer className="site-footer relative mt-16 overflow-hidden border-t border-line/10 bg-bg text-ink md:mt-20">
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
      <div aria-hidden="true" className="select-none whitespace-nowrap text-center font-display font-extrabold leading-[0.8] tracking-tightest text-transparent" style={{ fontSize: 'clamp(2.4rem, 11vw, 7rem)', WebkitTextStroke: '1px rgb(var(--brass) / .22)' }}>WHITE HOUSE EATERY</div>
      <div className="mx-auto flex max-w-[1400px] flex-col gap-2 border-t border-line/10 px-5 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between md:px-10">
        <p>© {new Date().getFullYear()} White House Eatery. All rights reserved.</p>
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
