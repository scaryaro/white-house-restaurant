'use client';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { can, chime, notifyDesktop, useLive, useMe, useTheme } from '@/lib/admin';
import { STATUS_LABEL } from '@/lib/format';
import { useMoney, useSettings } from '@/lib/hooks';
import { spring, useMotionPref } from '@/lib/motion';
import { connectSocket } from '@/lib/socket';
import { useVoiceCallStore } from '@/lib/voice-call';
import { OrderSummary } from '@/lib/types';
import { Icon } from '../Icon';
import { Logo } from '../SiteChrome';
import { Button, Dialog, Field, Input, Skeleton, Switch, toast } from '../ui';

const NAV = [
  { href: '/admin', label: 'Overview', icon: 'chart', show: () => true },
  { href: '/admin/inbox', label: 'Inbox', icon: 'chat', show: () => true },
  { href: '/admin/orders', label: 'Orders', icon: 'receipt', show: () => true },
  { href: '/admin/menu', label: 'Menu', icon: 'dish', show: () => true },
  { href: '/admin/customers', label: 'Customers', icon: 'users', show: can.manage },
  { href: '/admin/reports', label: 'Reports', icon: 'download', show: can.manage },
  { href: '/admin/settings', label: 'Settings', icon: 'settings', show: can.manage },
  { href: '/admin/staff', label: 'Staff', icon: 'shield', show: can.staff },
  { href: '/admin/audit', label: 'Audit log', icon: 'list', show: can.manage },
] as const;

function AccountDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [cur, setCur] = useState(''); const [next, setNext] = useState(''); const [busy, setBusy] = useState(false);
  const router = useRouter(); const qc = useQueryClient();
  const out = () => { qc.clear(); router.replace('/admin/login'); };
  return (
    <Dialog open={open} onClose={onClose} title="Your account">
      <form className="space-y-5" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await api('/admin/auth/change-password', { method: 'POST', body: { currentPassword: cur, newPassword: next } }); toast.ok('Password changed', 'Please sign in again.'); out(); } catch (err) { toast.error((err as ApiError).message); } finally { setBusy(false); } }}>
        <Field label="Current password"><Input type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} /></Field>
        <Field label="New password" hint="At least 10 characters."><Input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} minLength={10} /></Field>
        <Button type="submit" loading={busy} disabled={!cur || next.length < 10}>Change password</Button>
      </form>
      <div className="mt-8 border-t border-line/10 pt-6"><p className="font-bold">Sign out everywhere</p><p className="mb-3 text-sm text-muted">Ends every session on every device.</p>
        <Button variant="outline" onClick={async () => { await api('/admin/auth/logout-all', { method: 'POST' }); out(); }}>Sign out of all devices</Button></div>
    </Dialog>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const qc = useQueryClient();
  const fmt = useMoney();
  const { data: settings } = useSettings();
  const me = useMe();
  const { theme, toggle } = useTheme();
  const reduce = useMotionPref((s) => s.userReduce);
  const setReduce = useMotionPref((s) => s.set);
  const { soundOn, setSound, desktopNotifications, setDesktopNotifications, newIds } = useLive();
  const [account, setAccount] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [live, setLive] = useState(false);
  const newOrderCount = newIds.length;

  useEffect(() => { if (me.error && (me.error as ApiError).status === 401) router.replace('/admin/login'); }, [me.error, router]);
  useEffect(() => setNavOpen(false), [path]);

  useEffect(() => {
    if (!me.data) return;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let s: ReturnType<typeof connectSocket>;
    const scheduleReconnect = () => {
      if (retry) clearTimeout(retry);
      retry = setTimeout(() => s.connect(), 5000);
    };
    s = connectSocket((cb) => {
      api<{ token: string }>('/admin/auth/socket-token')
        .then((r) => cb({ token: r.token }))
        .catch(() => { setLive(false); cb({ token: 'invalid' }); scheduleReconnect(); });
    });
    useVoiceCallStore.getState().bindStaffSocket(s);
    s.on('connect', () => { if (retry) clearTimeout(retry); setLive(false); });
    s.on('admin:ready', () => setLive(true));
    s.on('disconnect', (reason) => { setLive(false); if (reason === 'io server disconnect') scheduleReconnect(); });
    s.on('connect_error', () => { setLive(false); });
    const refresh = () => { qc.invalidateQueries({ queryKey: ['orders'] }); qc.invalidateQueries({ queryKey: ['overview'] }); };
    s.on('order:new', (o: OrderSummary) => {
      refresh(); useLive.getState().mark(o.id);
      toast.order(`New order ${o.code}`, `${o.customerName} · ${fmt(o.totalMinor)} · awaiting payment check`);
      if (useLive.getState().soundOn) chime();
      if (useLive.getState().desktopNotifications) notifyDesktop(`New order ${o.code}`, `${o.customerName} · ${fmt(o.totalMinor)}`, { tag: `order-${o.id}`, href: '/admin/orders' });
    });
    s.on('order:updated', (o: OrderSummary) => { refresh(); qc.invalidateQueries({ queryKey: ['order', o.id] }); });
    s.on('assistant:handoff', (event: { conversationId?: string; reason?: string; status?: string }) => {
      qc.invalidateQueries({ queryKey: ['assistant'] });
      if (!event?.conversationId || event.status === 'HUMAN') return;
      useLive.getState().markAssistant(event.conversationId);
      const reason = event.reason?.replace(/_/g, ' ');
      toast.order('Customer needs a person', reason ? `Reason: ${reason}` : 'A conversation is waiting in the assistant inbox.');
      if (useLive.getState().soundOn) chime();
      if (useLive.getState().desktopNotifications) notifyDesktop('Customer needs a person', event.reason?.replace(/_/g, ' ') || 'A conversation is waiting in the assistant inbox.', { tag: `assistant-${event.conversationId}`, href: '/admin/inbox' });
    });
    s.on('assistant:message', (event: { conversationId?: string }) => {
      if (event?.conversationId) qc.invalidateQueries({ queryKey: ['assistant'] });
    });
    s.on('assistant:call:incoming', (event: { callId?: string }) => {
      toast.order('Incoming customer call', 'Answer from the admin dashboard while the call is ringing.');
      if (useLive.getState().soundOn) chime();
      if (useLive.getState().desktopNotifications) notifyDesktop('Incoming customer call', 'Open the admin dashboard to answer.', { tag: `call-${event.callId || 'incoming'}`, href: '/admin/inbox' });
    });
    return () => { if (retry) clearTimeout(retry); useVoiceCallStore.getState().unbindStaffSocket(s); s.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.data?.id]);

  if (me.isLoading || !me.data) return <div className="grid min-h-[100dvh] place-items-center"><div className="w-64 space-y-3"><Skeleton className="h-8" /><Skeleton className="h-4 w-2/3" /></div></div>;
  const user = me.data;
  const items = NAV.filter((n) => n.show(user.role));

  const side = (
    <div className="flex h-full flex-col">
      <Link href="/" className="px-6 pb-8 pt-7"><Logo logoImage={settings?.brand.logoImage} /></Link>
      <nav aria-label="Admin" className="flex-1 space-y-1 px-3">
        {items.map((n) => {
          const on = n.href === '/admin' ? path === '/admin' : path.startsWith(n.href);
          return (
            <Link key={n.href} href={n.href} aria-current={on ? 'page' : undefined} className={`relative flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${on ? 'text-accent-ink' : 'text-muted hover:text-ink'}`}>
              {on && <motion.span layoutId="nav-pill" transition={spring} className="absolute inset-0 rounded-xl bg-accent" />}
              <Icon name={n.icon} size={19} className="relative" /><span className="relative">{n.label}</span>
              {n.href === '/admin/orders' && newOrderCount > 0 && <span aria-label={`${newOrderCount} new orders`} className="relative ml-auto min-w-5 rounded-full bg-danger px-1.5 py-0.5 text-center text-[10px] font-extrabold leading-4 text-white">{newOrderCount > 99 ? '99+' : newOrderCount}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-4 border-t border-line/10 p-5 text-sm">
        <label className="flex items-center justify-between"><span className="text-muted">New-order sound</span><Switch checked={soundOn} onChange={(v) => { setSound(v); if (v) chime(); }} label="New order sound" /></label>
        <label className="flex items-center justify-between"><span className="text-muted">Desktop notifications</span><Switch checked={desktopNotifications} onChange={async (enabled) => {
          if (!enabled) { setDesktopNotifications(false); return; }
          if (!('Notification' in window)) { toast.info('Desktop notifications are not supported by this browser.'); return; }
          const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
          if (permission === 'granted') { setDesktopNotifications(true); toast.ok('Desktop notifications enabled'); }
          else toast.info('Allow notifications for this site in your browser settings.');
        }} label="Desktop notifications" /></label>
        <label className="flex items-center justify-between"><span className="text-muted">Reduce motion</span><Switch checked={reduce} onChange={setReduce} label="Reduce motion" /></label>
        <button onClick={toggle} className="flex w-full items-center justify-between text-muted hover:text-ink"><span>{theme === 'dark' ? 'Light' : 'Dark'} theme</span><Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} /></button>
        <div className="flex items-center gap-3 border-t border-line/10 pt-4">
          <button onClick={() => setAccount(true)} className="flex min-w-0 flex-1 items-center gap-3 text-left"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent font-bold text-accent-ink">{user.name.slice(0, 1).toUpperCase()}</span><span className="min-w-0"><span className="block truncate font-bold">{user.name}</span><span className="block text-xs capitalize text-muted">{user.role.toLowerCase()}</span></span></button>
          <button aria-label="Sign out" onClick={async () => { await api('/admin/auth/logout', { method: 'POST' }).catch(() => undefined); qc.clear(); router.replace('/admin/login'); }} className="grid h-10 w-10 place-items-center rounded-full hover:bg-line/10"><Icon name="logout" size={18} /></button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-[100dvh]">
      <div className="ambient" aria-hidden="true">
        <i style={{ width: 560, height: 560, left: '-8%', top: '-12%', background: 'rgb(var(--accent))' }} />
        <i style={{ width: 480, height: 480, right: '-6%', top: '30%', background: 'rgb(var(--brass))', animationDelay: '-9s' }} />
        <i style={{ width: 420, height: 420, left: '35%', bottom: '-18%', background: 'rgb(var(--sage))', animationDelay: '-4s' }} />
      </div>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line/10 bg-surface/70 backdrop-blur-xl lg:block">{side}</aside>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line/10 bg-bg/80 px-4 py-3 backdrop-blur-xl lg:hidden">
        <button onClick={() => setNavOpen(true)} aria-label="Open navigation" className="grid h-10 w-10 place-items-center rounded-full border border-line/20"><Icon name="menu" /></button>
        <Logo logoImage={settings?.brand.logoImage} /><span className={`h-2.5 w-2.5 rounded-full ${live ? 'bg-accent' : 'bg-danger'}`} title={live ? 'Live' : 'Offline'} />
      </header>
      <AnimatePresence>
        {navOpen && (<><motion.div className="fixed inset-0 z-40 bg-bg/75 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setNavOpen(false)} />
          <motion.aside initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={spring} className="fixed inset-y-0 left-0 z-50 w-72 border-r border-line/10 bg-surface lg:hidden">{side}</motion.aside></>)}
      </AnimatePresence>
      <div className="relative z-10 lg:pl-64">
        <div className="pointer-events-none fixed right-5 top-4 z-20 hidden items-center gap-2 rounded-full border border-line/10 bg-surface/80 px-3 py-1.5 text-xs font-bold backdrop-blur lg:flex"><span className={`h-2 w-2 rounded-full ${live ? 'bg-accent animate-pulseRing' : 'bg-danger'}`} />{live ? 'Live' : 'Reconnecting…'}</div>
        <motion.main key={path} initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }} className="mx-auto max-w-[1500px] px-4 pb-16 pt-6 md:px-8 lg:pt-10">{children}</motion.main>
      </div>
      <AccountDialog open={account} onClose={() => setAccount(false)} />
    </div>
  );
}

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div><motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="font-display text-4xl md:text-5xl">{title}</motion.h1>{sub && <p className="mt-1 text-muted">{sub}</p>}</div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}
export function Forbidden() { return <div className="grid min-h-[50vh] place-items-center text-center"><div><p className="font-display text-4xl">Not for your role.</p><p className="mt-2 text-muted">Ask an owner if you need access to this page.</p></div></div>; }
export { STATUS_LABEL };
