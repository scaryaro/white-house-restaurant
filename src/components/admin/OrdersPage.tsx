'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { useRouter, useSearchParams } from 'next/navigation';
import { forwardRef, useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { STATUS_TONE, useLive } from '@/lib/admin';
import { STATUS_LABEL, timeAgo } from '@/lib/format';
import { useMoney } from '@/lib/hooks';
import { spring } from '@/lib/motion';
import { OrderStatus, OrderSummary } from '@/lib/types';
import { Icon } from '../Icon';
import { Badge, EmptyState, Input, Skeleton, toast } from '../ui';
import { PageHead } from './AdminShell';
import { NEXT_STATUS, OrderDrawer } from './OrderDrawer';

const COLS: { key: string; title: string; statuses: OrderStatus[]; target: OrderStatus | null }[] = [
  { key: 'a', title: 'Awaiting verification', statuses: ['AWAITING_VERIFICATION'], target: 'AWAITING_VERIFICATION' },
  { key: 'cr', title: 'Cancellation requests', statuses: ['CANCELLATION_REQUESTED'], target: null },
  { key: 'c', title: 'Confirmed', statuses: ['CONFIRMED'], target: 'CONFIRMED' },
  { key: 'p', title: 'Preparing', statuses: ['PREPARING'], target: 'PREPARING' },
  { key: 'r', title: 'Ready', statuses: ['READY'], target: 'READY' },
  { key: 'd', title: 'Completed', statuses: ['COMPLETED'], target: 'COMPLETED' },
  { key: 'x', title: 'Cancelled', statuses: ['CANCELLED', 'PAYMENT_REJECTED'], target: 'CANCELLED' },
];
const STEP: Record<string, OrderStatus> = { CONFIRMED: 'PREPARING', PREPARING: 'READY', READY: 'COMPLETED' };

type CardProps = { o: OrderSummary; onOpen: () => void; fmt: (n: number) => string; fresh: boolean };

const Card = forwardRef<HTMLElement, CardProps>(function Card({ o, onOpen, fmt, fresh }, ref) {
  const next = NEXT_STATUS[o.status];
  return (
    <motion.article ref={ref} layout layoutId={o.id} draggable onDragStart={(e) => { (e as unknown as DragEvent).dataTransfer?.setData('text/plain', o.id); (e as unknown as DragEvent).dataTransfer!.effectAllowed = 'move'; }}
      initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8 }} transition={spring} whileHover={{ y: -3, rotate: -0.4 }} whileTap={{ scale: 0.98 }}
      className={`cursor-grab rounded-2xl border bg-raised p-4 shadow-soft active:cursor-grabbing ${fresh ? 'newflash border-brass' : 'border-line/10'}`}>
      <button onClick={onOpen} className="block w-full text-left" aria-label={`Open order ${o.code} for ${o.customerName}`}>
        <div className="flex items-start justify-between gap-2"><b className="tnum font-display text-xl">{o.code}</b><span className="tnum text-xs text-muted">{timeAgo(o.createdAt)}</span></div>
        <p className="mt-1 truncate text-sm font-semibold">{o.customerName}</p>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Badge tone={o.fulfillment === 'DELIVERY' ? 'accent' : 'sage'}><Icon name={o.fulfillment === 'DELIVERY' ? 'bike' : 'bag'} size={11} />{o.fulfillment === 'DELIVERY' ? 'Delivery' : 'Pickup'}</Badge>
          <span className="tnum text-xs text-muted">{o.itemCount} {o.itemCount === 1 ? 'item' : 'items'}</span>
          {o.status === 'PAYMENT_REJECTED' && <Badge tone="danger">Rejected</Badge>}
          {o.duplicateProof && <Badge tone="danger"><Icon name="alert" size={11} />Duplicate proof</Badge>}
          {o.scheduledFor && <Badge tone="gold"><Icon name="clock" size={11} />Scheduled</Badge>}
        </div>
        <p className="tnum mt-3 font-bold">{fmt(o.totalMinor)}</p>
      </button>
      {next && <button onClick={() => (document.dispatchEvent(new CustomEvent('wh-advance', { detail: { id: o.id, status: next.to } })))} className="btn btn-outline btn-sm mt-3 w-full">{next.label}<Icon name="arrow" size={14} /></button>}
    </motion.article>
  );
});

export function OrdersPage() {
  const qc = useQueryClient();
  const router = useRouter();
  const params = useSearchParams();
  const fmt = useMoney();
  const newIds = useLive((s) => s.newIds);
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  const [view, setView] = useState<'board' | 'list'>('board');
  const [mode, setMode] = useState<'ALL' | 'DELIVERY' | 'PICKUP'>('ALL');
  const [openId, setOpenId] = useState<string | null>(params.get('open'));
  const [over, setOver] = useState<string | null>(null);
  useEffect(() => { const t = setTimeout(() => setDq(q), 300); return () => clearTimeout(t); }, [q]);
  useEffect(() => { const id = params.get('open'); if (id) { setOpenId(id); router.replace('/admin/orders', { scroll: false }); } }, [params, router]);

  const key = ['orders', 'board', dq];
  const { data, isLoading, isError } = useQuery({ queryKey: key, queryFn: () => api<OrderSummary[]>(`/admin/orders?take=300${dq ? `&q=${encodeURIComponent(dq)}` : ''}`), placeholderData: (p) => p });
  const orders = useMemo(() => (data ?? []).filter((o) => mode === 'ALL' || o.fulfillment === mode), [data, mode]);

  const move = useMutation({
    mutationFn: (v: { id: string; status: OrderStatus }) => api(`/admin/orders/${v.id}/status`, { method: 'PATCH', body: { status: v.status } }),
    onMutate: async (v) => { await qc.cancelQueries({ queryKey: ['orders'] }); const prev = qc.getQueryData<OrderSummary[]>(key); qc.setQueryData<OrderSummary[]>(key, (d) => d?.map((o) => (o.id === v.id ? { ...o, status: v.status } : o))); return { prev }; },
    onError: (e, _v, ctx) => { qc.setQueryData(key, ctx?.prev); toast.error((e as ApiError).message); },
    onSettled: () => { qc.invalidateQueries({ queryKey: ['orders'] }); qc.invalidateQueries({ queryKey: ['overview'] }); },
  });
  useEffect(() => { const h = (e: Event) => move.mutate((e as CustomEvent).detail); document.addEventListener('wh-advance', h); return () => document.removeEventListener('wh-advance', h); }); // eslint-disable-line

  const drop = (col: (typeof COLS)[number], id: string) => {
    setOver(null);
    const o = data?.find((x) => x.id === id); if (!o || col.statuses.includes(o.status)) return;
    if (!col.target) {
      if (o.status === 'CANCELLATION_REQUESTED') { setOpenId(id); toast.info('Review this cancellation request in the order panel.'); }
      else toast.info('Customers can request cancellation from the tracking page.');
      return;
    }
    if (o.status === 'AWAITING_VERIFICATION' || o.status === 'PAYMENT_REJECTED') { setOpenId(id); toast.info('Review the proof first', 'Approve or reject the payment from the order panel.'); return; }
    if (col.target === 'CANCELLED') {
      setOpenId(id);
      toast.info(o.status === 'CANCELLATION_REQUESTED' ? 'Review the cancellation request in the order panel.' : 'Use “Cancel order” in the panel to add a reason.');
      return;
    }
    if (STEP[o.status] !== col.target) { toast.info('Move orders one stage at a time', `Next stage for this order: ${STATUS_LABEL[STEP[o.status]] ?? 'none'}.`); return; }
    move.mutate({ id, status: col.target });
  };

  return (
    <>
      <PageHead title="Orders" sub="Drag cards forward as the kitchen works. New orders arrive live."
        actions={<>
          <div className="relative"><Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><Input aria-label="Search orders" placeholder="Code, phone or name" value={q} onChange={(e) => setQ(e.target.value)} className="!w-64 !rounded-full pl-10" /></div>
          <div className="flex rounded-full bg-line/10 p-1" role="tablist" aria-label="Fulfilment filter">{(['ALL', 'DELIVERY', 'PICKUP'] as const).map((m) => <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${mode === m ? 'bg-ink text-bg' : 'text-muted'}`}>{m === 'ALL' ? 'All' : m === 'DELIVERY' ? 'Delivery' : 'Pickup'}</button>)}</div>
          <div className="flex rounded-full bg-line/10 p-1" role="tablist" aria-label="View">{(['board', 'list'] as const).map((m) => <button key={m} role="tab" aria-selected={view === m} aria-label={`${m} view`} onClick={() => setView(m)} className={`rounded-full px-3 py-1.5 ${view === m ? 'bg-ink text-bg' : 'text-muted'}`}><Icon name={m === 'board' ? 'grid' : 'list'} size={16} /></button>)}</div>
        </>} />
      {isLoading && <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-7">{Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-72 !rounded-3xl" />)}</div>}
      {isError && <EmptyState title="Could not load orders." body="Check your connection. We will keep trying." />}
      {data && view === 'board' && (
        <div className="-mx-4 overflow-x-auto px-4 pb-6 md:-mx-8 md:px-8" data-lenis-prevent>
          <div className="flex min-w-max gap-4">
            {COLS.map((col) => { const items = orders.filter((o) => col.statuses.includes(o.status)); return (
              <section key={col.key} aria-label={col.title} onDragOver={(e) => { e.preventDefault(); setOver(col.key); }} onDragLeave={() => setOver((c) => (c === col.key ? null : c))} onDrop={(e) => { e.preventDefault(); drop(col, e.dataTransfer.getData('text/plain')); }}
                className={`flex w-[280px] shrink-0 flex-col rounded-3xl border p-3 transition-colors ${over === col.key ? 'border-accent bg-accent/10' : 'border-line/10 bg-surface/60'} backdrop-blur-xl`}>
                <header className="mb-3 flex items-center justify-between px-2 pt-1"><h2 className="text-sm font-extrabold uppercase tracking-wider">{col.title}</h2><motion.span key={items.length} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className="tnum grid h-6 min-w-6 place-items-center rounded-full bg-ink px-2 text-xs font-bold text-bg">{items.length}</motion.span></header>
                <div className="flex min-h-[200px] flex-1 flex-col gap-3">
                  <AnimatePresence mode="popLayout">{items.map((o) => <Card key={o.id} o={o} fmt={fmt} fresh={newIds.includes(o.id)} onOpen={() => { setOpenId(o.id); useLive.getState().unmark(o.id); }} />)}</AnimatePresence>
                  {items.length === 0 && <p className="m-auto text-center text-sm text-muted">Nothing here</p>}
                </div>
              </section>); })}
          </div>
        </div>
      )}
      {data && view === 'list' && (
        <div className="overflow-x-auto rounded-3xl border border-line/10 bg-surface/80 backdrop-blur-xl"><table className="w-full min-w-[780px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-muted"><tr>{['Order', 'Customer', 'Type', 'Items', 'Total', 'Status', 'Placed'].map((h) => <th key={h} scope="col" className="px-5 py-4 font-bold">{h}</th>)}</tr></thead>
          <tbody>{orders.map((o) => (
            <motion.tr key={o.id} layout onClick={() => { setOpenId(o.id); useLive.getState().unmark(o.id); }} tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') { setOpenId(o.id); useLive.getState().unmark(o.id); } }} className={`cursor-pointer border-t border-line/10 hover:bg-line/10 ${newIds.includes(o.id) ? 'newflash' : ''}`}>
              <td className="tnum px-5 py-3.5 font-bold">{o.code}</td><td className="px-5 py-3.5">{o.customerName}<span className="block text-xs text-muted">{o.phone}</span></td><td className="px-5 py-3.5">{o.fulfillment === 'DELIVERY' ? 'Delivery' : 'Pickup'}</td><td className="tnum px-5 py-3.5">{o.itemCount}</td><td className="tnum px-5 py-3.5 font-bold">{fmt(o.totalMinor)}</td>
              <td className="px-5 py-3.5"><Badge tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge></td><td className="tnum px-5 py-3.5 text-muted">{timeAgo(o.createdAt)}</td></motion.tr>))}
          </tbody></table>{orders.length === 0 && <p className="p-10 text-center text-muted">No orders match.</p>}</div>
      )}
      <OrderDrawer id={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
