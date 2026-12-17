'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { api, ApiError, upload } from '@/lib/api';
import { dateTime, normalizePhone, STATUS_LABEL } from '@/lib/format';
import { notifyDesktop } from '@/lib/admin';
import { useMoney, useSettings } from '@/lib/hooks';
import { ease, spring } from '@/lib/motion';
import { connectSocket } from '@/lib/socket';
import { TrackOrder } from '@/lib/types';
import { Icon } from './Icon';
import { ProofUpload } from './ProofUpload';
import { Button, Field, Input, Skeleton, Textarea, toast } from './ui';
import { SupportLinks } from './SupportLinks';

const FLOW = ['AWAITING_VERIFICATION', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED'] as const;
const COPY: Record<string, string> = {
  AWAITING_VERIFICATION: 'We are checking your transfer. This usually takes a few minutes.',
  CONFIRMED: 'Payment confirmed. Your order is in the queue.',
  PREPARING: 'The kitchen is cooking your order now.',
  COMPLETED: 'Enjoy your meal. Thank you for ordering from White House.',
};

function Timeline({ o }: { o: TrackOrder }) {
  const rejected = o.status === 'PAYMENT_REJECTED';
  const cancelled = o.status === 'CANCELLED';
  const idx = rejected || cancelled ? 0 : FLOW.indexOf(o.status as (typeof FLOW)[number]);
  const at = (s: string) => o.timeline.filter((t) => t.status === s).pop()?.at;
  const ready = o.fulfillment === 'DELIVERY' ? 'Out for delivery' : 'Ready for pickup';
  return (
    <ol className="relative space-y-0">
      <span className="absolute left-[19px] top-3 h-[calc(100%-1.5rem)] w-0.5 bg-line/15" aria-hidden="true" />
      <motion.span className="absolute left-[19px] top-3 w-0.5 origin-top bg-accent" aria-hidden="true" initial={{ height: 0 }} animate={{ height: `calc(${Math.max(0, idx) / (FLOW.length - 1)} * (100% - 1.5rem))` }} transition={{ duration: 1.2, ease }} />
      {FLOW.map((s, i) => {
        const reached = i <= idx && !cancelled; const current = i === idx && !cancelled && !rejected && s !== 'COMPLETED';
        const label = s === 'READY' ? ready : STATUS_LABEL[s];
        return (
          <li key={s} className="relative flex gap-5 pb-9 last:pb-0" aria-current={current ? 'step' : undefined}>
            <motion.span initial={false} animate={{ scale: current ? 1.12 : 1, backgroundColor: reached ? 'rgb(var(--accent))' : 'rgb(var(--line) / 0.12)' }} transition={spring}
              className={`relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 ${reached ? 'border-accent text-accent-ink' : 'border-line/25 text-muted'}`}>
              {reached && !current ? <Icon name="check" size={18} /> : <span className="tnum text-sm font-bold">{i + 1}</span>}
              {current && <span className="absolute inset-0 animate-pulseRing rounded-full" />}
            </motion.span>
            <div className="pt-1.5"><p className={`font-bold ${reached ? 'text-ink' : 'text-muted'}`}>{label}</p>
              {reached && at(s) && <p className="tnum text-xs text-muted">{dateTime(at(s)!)}</p>}
              {current && COPY[s] && <p className="mt-1 text-sm text-muted">{COPY[s]}</p>}
              {current && s === 'READY' && <p className="mt-1 text-sm text-muted">{o.fulfillment === 'DELIVERY' ? 'Your rider is on the way.' : 'Your order is ready for collection. Please come pick it up.'}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function TrackView() {
  const params = useSearchParams();
  const qc = useQueryClient();
  const fmt = useMoney();
  const { data: settings } = useSettings();
  const [code, setCode] = useState(params.get('code') || '');
  const [phone, setPhone] = useState(params.get('phone') || '');
  const [active, setActive] = useState<{ code: string; phone: string } | null>(null);
  const [live, setLive] = useState(false);
  const [notificationsSupported, setNotificationsSupported] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [proof, setProof] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('');
  const [requestingCancellation, setRequestingCancellation] = useState(false);
  const sock = useRef<ReturnType<typeof connectSocket> | null>(null);
  const lastStatus = useRef<{ identity: string; status: TrackOrder['status'] } | null>(null);

  useEffect(() => {
    const supported = typeof window !== 'undefined' && 'Notification' in window;
    setNotificationsSupported(supported);
    if (supported) setNotificationPermission(Notification.permission);
  }, []);

  useEffect(() => { setCancellationReason(''); }, [active?.code, active?.phone]);

  useEffect(() => {
    const c = params.get('code'), p = params.get('phone');
    if (c && p) { setActive({ code: c.toUpperCase(), phone: p }); return; }
    try { const last = JSON.parse(localStorage.getItem('wh-last-order') || 'null'); if (last?.code) { setCode(last.code); setPhone(last.phone || ''); } } catch { /* ignore */ }
  }, [params]);

  const key = ['track', active?.code, active?.phone];
  const q = useQuery({
    queryKey: key, enabled: !!active, retry: false,
    queryFn: () => api<TrackOrder>(`/orders/track?code=${encodeURIComponent(active!.code)}&phone=${encodeURIComponent(active!.phone)}`),
    refetchInterval: live ? false : 15_000,
  });

  useEffect(() => {
    if (!active || !q.data) return;
    const identity = `${active.code}:${active.phone}`;
    const previous = lastStatus.current;
    lastStatus.current = { identity, status: q.data.status };
    if (previous?.identity === identity && previous.status !== 'READY' && q.data.status === 'READY') {
      const title = q.data.fulfillment === 'DELIVERY' ? 'Your order is on its way' : 'Your order is ready for collection';
      const message = q.data.fulfillment === 'DELIVERY' ? 'Your White House order has left the kitchen.' : 'Please come pick it up at White House Restaurant.';
      toast.ok(title, message);
      notifyDesktop(title, message, { tag: `ready-${q.data.code}` });
    }
  }, [active?.code, active?.phone, q.data?.status]);

  useEffect(() => {
    if (!active || !q.data) return;
    const s = connectSocket(); sock.current = s;
    s.on('connect', () => s.emit('track', active, (r: { ok: boolean }) => setLive(!!r?.ok)));
    s.on('disconnect', () => setLive(false));
    s.on('order:update', (o: TrackOrder) => {
      qc.setQueryData(key, o);
      if (o.status !== 'READY') {
        toast.info(`Order ${o.code}: ${STATUS_LABEL[o.status]}`);
      }
    });
    return () => { s.disconnect(); setLive(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.code, active?.phone, !!q.data]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = normalizePhone(phone);
    if (!code.trim() || !p) { toast.error('Enter your order code and the phone number you used'); return; }
    setActive({ code: code.trim().toUpperCase(), phone: p });
  };
  const reupload = async () => {
    if (!proof || !active) return;
    setBusy(true); setProgress(0);
    const fd = new FormData(); fd.append('proof', proof); fd.append('phone', active.phone);
    try { const o = await upload<TrackOrder>(`/orders/${active.code}/proof`, fd, setProgress); qc.setQueryData(key, o); setProof(null); toast.ok('New proof sent', 'We will verify it shortly.'); }
    catch (e) { toast.error((e as ApiError).message); } finally { setBusy(false); setProgress(null); }
  };
  const requestCancellation = async () => {
    if (!active || cancellationReason.trim().length < 3) return;
    setRequestingCancellation(true);
    try {
      const updated = await api<TrackOrder>(`/orders/${active.code}/cancellation-request`, {
        method: 'POST', body: { phone: active.phone, reason: cancellationReason.trim() },
      });
      qc.setQueryData(key, updated);
      setCancellationReason('');
      toast.ok('Cancellation request sent', 'Staff will review it before payment is approved.');
    } catch (e) {
      toast.error((e as ApiError).message);
    } finally { setRequestingCancellation(false); }
  };

  const enableNotifications = async () => {
    if (!notificationsSupported) return;
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    if (permission === 'granted') toast.ok('Order notifications enabled', 'We will alert you when this order is ready.');
    else toast.info('Notifications are blocked', 'Allow them for this site in your browser settings.');
  };

  const o = q.data;
  const err = q.error as ApiError | null;
  return (
    <div className="mx-auto max-w-5xl px-5 pb-10 pt-36 md:px-10 md:pt-40 lg:pt-32">
      <h1 className="display-1">Where’s my <em className="accent-serif text-accent">order?</em></h1>
      <form onSubmit={submit} className="mt-8 grid gap-4 rounded-3xl border border-line/15 bg-surface p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end md:mt-10 md:p-8" noValidate>
        <Field label="Order code" htmlFor="code"><Input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="WH-4F7K2" autoCapitalize="characters" /></Field>
        <Field label="Phone number" htmlFor="tphone"><Input id="tphone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0801 234 5678" /></Field>
        <Button type="submit" loading={q.isFetching && !o} className="!py-3.5">Track</Button>
      </form>

      {active && q.isLoading && <div className="mt-10 space-y-4"><Skeleton className="h-10 w-1/3" /><Skeleton className="h-64" /></div>}
      {err && <p role="alert" className="mt-8 rounded-2xl bg-danger/10 p-5 font-semibold text-danger">{err.status === 429 ? 'Too many tries. Please wait a minute and try again.' : err.message}</p>}

      {o && (
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }} className="mt-10 grid gap-8 lg:grid-cols-5">
          <section className="rounded-[2rem] border border-line/15 p-7 lg:col-span-3 md:p-9" aria-live="polite">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <div><p className="label !mb-0">Order</p><p className="tnum font-display text-2xl md:text-3xl">{o.code}</p></div>
              <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${live ? 'bg-accent/15 text-accent' : 'bg-line/10'}`}><span className={`h-2 w-2 rounded-full ${live ? 'bg-accent animate-pulseRing' : 'bg-muted'}`} />{live ? 'Live' : 'Updating every 15s'}</span>
            </div>
            {notificationsSupported && notificationPermission === 'default' && <button type="button" onClick={enableNotifications} className="mb-5 inline-flex min-h-10 items-center rounded-full border border-line/20 px-4 text-sm font-bold transition-colors hover:border-accent hover:bg-accent/10">Turn on order notifications</button>}
            {o.status === 'READY' && o.fulfillment === 'PICKUP' && <div role="status" className="mb-6 rounded-2xl border border-accent/30 bg-accent/10 p-5"><p className="font-display text-2xl text-accent">Your order is ready for collection</p><p className="mt-1 text-sm text-muted">Please come pick it up at White House Restaurant.</p></div>}
            {o.status === 'PAYMENT_REJECTED' ? (
              <div className="space-y-5">
                <div className="rounded-2xl bg-danger/10 p-5"><p className="flex items-center gap-2 font-bold text-danger"><Icon name="alert" /> We could not verify your payment</p>
                  {o.rejectionReason && <p className="mt-2">Reason: <b>{o.rejectionReason}</b></p>}<p className="mt-2 text-sm text-muted">If you have paid, upload a clearer receipt below. If the transfer did not go through, please send the amount of <b className="text-ink">{fmt(o.totalMinor)}</b> and upload the new receipt.</p></div>
                <ProofUpload file={proof} onChange={setProof} progress={progress} />
                <div className="flex flex-wrap gap-3"><Button onClick={reupload} disabled={!proof} loading={busy}>Send new proof</Button></div>
              </div>
            ) : o.status === 'CANCELLED' ? (
              <div className="rounded-2xl bg-line/10 p-6"><p className="font-display text-3xl">This order was cancelled.</p><p className="mt-2 text-muted">{o.cancellationRequest?.state === 'APPROVED' ? 'Your cancellation request was approved. ' : ''}If you already transferred money, contact us to arrange any refund manually.</p></div>
            ) : o.status === 'CANCELLATION_REQUESTED' ? (
              <div className="rounded-2xl bg-gold/10 p-6"><p className="font-display text-3xl">Cancellation request received.</p><p className="mt-2 text-muted">Our staff will review it before payment is approved. If you have already transferred money, any refund must be arranged manually.</p></div>
            ) : <div className="space-y-5">
              {o.cancellationRequest?.state === 'DECLINED' && <p className="rounded-2xl bg-gold/10 p-4 text-sm"><b>Your cancellation request was declined.</b>{o.cancellationRequest.responseReason && <span className="block mt-1">Staff response: {o.cancellationRequest.responseReason}</span>}</p>}
              <Timeline o={o} />
              {o.status === 'AWAITING_VERIFICATION' && <div className="rounded-2xl border border-line/15 p-4">
                <p className="font-semibold">Need to cancel this order?</p>
                <p className="mt-1 text-sm text-muted">You can request cancellation before payment is approved. Staff will review the request; it is not automatic.</p>
                <Textarea className="mt-3" aria-label="Reason for cancellation request" placeholder="Tell us why you need to cancel" value={cancellationReason} onChange={(e) => setCancellationReason(e.target.value)} maxLength={300} />
                <Button className="mt-3" variant="outline" loading={requestingCancellation} disabled={cancellationReason.trim().length < 3} onClick={requestCancellation}>Request cancellation</Button>
              </div>}
            </div>}
          </section>
          <aside className="rounded-[2rem] bg-surface p-7 lg:col-span-2">
            <h2 className="font-display text-3xl">Summary</h2>
            <p className="mt-1 text-sm text-muted">{o.fulfillment === 'DELIVERY' ? 'Delivery' : 'Pickup'} · placed {dateTime(o.createdAt)}</p>
            {o.scheduledFor && <p className="mt-1 text-sm font-semibold text-gold">Scheduled for {dateTime(o.scheduledFor)}</p>}
            <ul className="mt-5 space-y-3">{o.items.map((i, k) => <li key={k} className="flex justify-between gap-3 text-sm"><span><b>{i.quantity} ×</b> {i.name}{i.options.length > 0 && <span className="block text-xs text-muted">{i.options.join(' · ')}</span>}</span><span className="tnum">{fmt(i.lineTotalMinor)}</span></li>)}</ul>
            <dl className="tnum mt-5 space-y-1.5 border-t border-line/15 pt-4 text-sm"><div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{fmt(o.subtotalMinor)}</dd></div><div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{o.deliveryFeeMinor ? fmt(o.deliveryFeeMinor) : 'Free'}</dd></div><div className="flex justify-between pt-2 font-bold"><dt>Total</dt><dd className="font-display text-2xl">{fmt(o.totalMinor)}</dd></div></dl>
            <Link href="/menu" className="btn btn-outline mt-6 w-full">Order again</Link>
            <SupportLinks settings={settings!} className="mt-6 border-t border-line/15 pt-5 text-sm" />
          </aside>
        </motion.div>
      )}
    </div>
  );
}
