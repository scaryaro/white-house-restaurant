'use client';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '@/lib/api';
import { STATUS_TONE, useLive, useMe, useTheme } from '@/lib/admin';
import { money, STATUS_LABEL, timeAgo } from '@/lib/format';
import { spring } from '@/lib/motion';
import { OrderSummary } from '@/lib/types';
import { Icon } from '../Icon';
import { CountUp } from '../motion-kit';
import { Badge, Skeleton } from '../ui';
import { PageHead } from './AdminShell';

interface Overview {
  currency: string; locale: string; days: number;
  kpis: { ordersToday: number; ordersTodayChange: number; revenueTodayMinor: number; revenueTodayChange: number; pendingVerifications: number; avgPrepMinutes: number | null };
  series: { date: string; orders: number; revenueMinor: number }[];
  topItems: { name: string; quantity: number; revenueMinor: number }[];
  heatmap: { days: string[]; grid: number[][] };
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const rise = { hidden: { opacity: 0, y: 28, scale: 0.97 }, show: { opacity: 1, y: 0, scale: 1, transition: spring } };

function Delta({ v }: { v: number }) {
  const up = v >= 0;
  return <span className={`tnum inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${up ? 'bg-accent/15 text-accent' : 'bg-danger/15 text-danger'}`}>{up ? '▲' : '▼'} {Math.abs(v)}%<span className="font-medium text-muted"> vs yesterday</span></span>;
}

function Kpi({ label, children, foot, icon, href, glow }: { label: string; children: React.ReactNode; foot?: React.ReactNode; icon: string; href?: string; glow?: boolean }) {
  const inner = (
    <motion.div variants={rise} whileHover={{ y: -4 }} className={`group relative h-full overflow-hidden rounded-3xl border bg-surface/80 p-6 backdrop-blur-xl ${glow ? 'border-gold shadow-glow' : 'border-line/10'}`}>
      <Icon name={icon} size={92} className="absolute -right-4 -top-4 text-line/[0.06] transition-transform duration-700 group-hover:rotate-12 group-hover:scale-110" />
      <p className="label !mb-3">{label}</p>
      <div className="font-display text-5xl leading-none">{children}</div>
      {foot && <div className="mt-4 text-sm">{foot}</div>}
    </motion.div>
  );
  return href ? <Link href={href} className="block">{inner}</Link> : inner;
}

function Heatmap({ grid, days }: { grid: number[][]; days: string[] }) {
  const max = Math.max(1, ...grid.flat());
  const order = [1, 2, 3, 4, 5, 6, 0];
  return (
    <div className="overflow-x-auto"><div className="min-w-[560px]">
      <div className="ml-10 grid grid-cols-24 text-[10px] text-muted" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>{Array.from({ length: 24 }, (_, h) => <span key={h} className="text-center">{h % 3 === 0 ? (h === 0 ? '12a' : h < 12 ? `${h}a` : h === 12 ? '12p' : `${h - 12}p`) : ''}</span>)}</div>
      {order.map((d, r) => (
        <div key={d} className="mt-1 flex items-center gap-2"><span className="w-8 text-xs font-bold capitalize text-muted">{days[d]}</span>
          <div className="grid flex-1 gap-1" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
            {grid[d].map((v, h) => <motion.span key={h} title={`${days[d]} ${h}:00 · ${v} orders`} initial={{ opacity: 0, scale: 0.4 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: (r * 24 + h) * 0.004, duration: 0.4 }}
              className="aspect-square rounded-[4px]" style={{ background: v ? `rgb(var(--accent) / ${0.15 + (v / max) * 0.85})` : 'rgb(var(--line) / .06)' }} />)}
          </div></div>
      ))}
    </div></div>
  );
}

export function OverviewPage() {
  const me = useMe();
  const theme = useTheme((s) => s.theme);
  const newIds = useLive((s) => s.newIds);
  const [days, setDays] = useState(7);
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue');
  const { data, isLoading } = useQuery({ queryKey: ['overview', days], queryFn: () => api<Overview>(`/admin/analytics/overview?days=${days}`), refetchInterval: 60_000, placeholderData: (p) => p });
  const feed = useQuery({ queryKey: ['orders', 'feed'], queryFn: () => api<OrderSummary[]>('/admin/orders?take=8'), refetchInterval: 30_000 });
  const fmt = (m: number) => money(m, data?.currency, data?.locale);
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const stroke = metric === 'revenue' ? (theme === 'dark' ? '#34D399' : '#047857') : (theme === 'dark' ? '#FBBF24' : '#B45309');
  const chart = (data?.series ?? []).map((s) => ({ d: new Date(s.date + 'T12:00:00').toLocaleDateString(data?.locale, { month: 'short', day: 'numeric' }), value: metric === 'revenue' ? s.revenueMinor / 100 : s.orders }));
  const topMax = Math.max(1, ...(data?.topItems ?? []).map((t) => t.quantity));
  const k = data?.kpis;

  return (
    <>
      <PageHead title={`${hello}, ${me.data?.name.split(' ')[0] ?? ''}.`} sub="Here is how the House is doing." />
      {isLoading || !data || !k ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-40 !rounded-3xl" />)}</div>
      ) : (
        <motion.div variants={container} initial="hidden" animate="show" className="space-y-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi label="Orders today" icon="receipt" foot={<Delta v={k.ordersTodayChange} />}><CountUp value={k.ordersToday} /></Kpi>
            <Kpi label="Revenue today" icon="chart" foot={<Delta v={k.revenueTodayChange} />}><CountUp value={k.revenueTodayMinor} format={(n) => fmt(Math.round(n / 100) * 100)} /></Kpi>
            <Kpi label="Orders needing review" icon="shield" href="/admin/orders" glow={k.pendingVerifications > 0} foot={<span className="text-muted">{k.pendingVerifications ? 'Payments and cancellation requests' : 'All caught up'}</span>}><CountUp value={k.pendingVerifications} /></Kpi>
            <Kpi label="Avg prep time" icon="clock" foot={<span className="text-muted">Confirmed to ready, {days} days</span>}>{k.avgPrepMinutes == null ? '—' : <><CountUp value={k.avgPrepMinutes} /><span className="ml-1 text-2xl text-muted">min</span></>}</Kpi>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <motion.section variants={rise} className="min-w-0 rounded-3xl border border-line/10 bg-surface/80 p-6 backdrop-blur-xl xl:col-span-2" aria-label="Sales chart">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1 rounded-full bg-line/10 p-1" role="tablist" aria-label="Metric">{(['revenue', 'orders'] as const).map((m) => (
                  <button key={m} role="tab" aria-selected={metric === m} onClick={() => setMetric(m)} className={`relative rounded-full px-4 py-1.5 text-sm font-bold capitalize ${metric === m ? 'text-accent-ink' : 'text-muted'}`}>{metric === m && <motion.span layoutId="metric" transition={spring} className="absolute inset-0 rounded-full bg-accent" />}<span className="relative">{m}</span></button>))}</div>
                <div className="flex gap-1" role="tablist" aria-label="Range">{[7, 30, 90].map((d) => <button key={d} role="tab" aria-selected={days === d} onClick={() => setDays(d)} className="chip !py-1.5" aria-pressed={days === d}>{d}d</button>)}</div>
              </div>
              <div className="h-72"><ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chart} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={stroke} stopOpacity={0.5} /><stop offset="100%" stopColor={stroke} stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.08} />
                  <XAxis dataKey="d" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'currentColor', opacity: 0.6 }} minTickGap={24} />
                  <YAxis tickLine={false} axisLine={false} width={52} tick={{ fontSize: 11, fill: 'currentColor', opacity: 0.6 }} tickFormatter={(v) => metric === 'revenue' ? new Intl.NumberFormat(data.locale, { notation: 'compact', style: 'currency', currency: data.currency, maximumFractionDigits: 1 }).format(v) : String(v)} />
                  <Tooltip cursor={{ stroke: stroke, strokeOpacity: 0.4 }} content={({ active, payload, label }) => active && payload?.length ? <div className="rounded-xl border border-line/15 bg-raised px-3 py-2 text-sm shadow-soft"><p className="text-xs text-muted">{label}</p><p className="tnum font-bold">{metric === 'revenue' ? fmt(Number(payload[0].value) * 100) : `${payload[0].value} orders`}</p></div> : null} />
                  <Area key={`${metric}-${days}`} type="monotone" dataKey="value" stroke={stroke} strokeWidth={2.5} fill="url(#g)" isAnimationActive animationDuration={1400} animationEasing="ease-out" dot={false} activeDot={{ r: 5, strokeWidth: 0, fill: stroke }} />
                </AreaChart>
              </ResponsiveContainer></div>
            </motion.section>

            <motion.section variants={rise} className="rounded-3xl border border-line/10 bg-surface/80 p-6 backdrop-blur-xl" aria-label="Live orders">
              <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-2xl">Live orders</h2><Link href="/admin/orders" className="text-sm font-bold text-accent">See all</Link></div>
              <ul className="space-y-1">
                <AnimatePresence initial={false}>
                  {(feed.data ?? []).map((o) => (
                    <motion.li key={o.id} layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={spring}>
                      <Link href={`/admin/orders?open=${o.id}`} className={`flex items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-line/10 ${newIds.includes(o.id) ? 'newflash bg-brass/10' : ''}`}>
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-line/10 text-xs font-extrabold">{o.customerName.slice(0, 1).toUpperCase()}</span>
                        <span className="min-w-0 flex-1"><span className="flex items-center gap-2"><b className="tnum whitespace-nowrap">{o.code}</b><Badge tone={STATUS_TONE[o.status]} className="!px-2 !py-0.5">{STATUS_LABEL[o.status].split(' ')[0]}</Badge></span><span className="block truncate text-xs text-muted">{o.customerName} · {timeAgo(o.createdAt)}</span></span>
                        <span className="tnum text-sm font-bold">{fmt(o.totalMinor)}</span>
                      </Link>
                    </motion.li>
                  ))}
                </AnimatePresence>
                {feed.data?.length === 0 && <p className="py-10 text-center text-muted">No orders yet. The first one will appear here live.</p>}
              </ul>
            </motion.section>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <motion.section variants={rise} className="rounded-3xl border border-line/10 bg-surface/80 p-6 backdrop-blur-xl">
              <h2 className="mb-5 font-display text-2xl">Top sellers</h2>
              <ul className="space-y-4">
                {data.topItems.map((t, i) => (
                  <li key={t.name}><div className="mb-1.5 flex justify-between gap-3 text-sm"><span className="truncate font-bold"><span className="tnum mr-2 text-muted">{i + 1}</span>{t.name}</span><span className="tnum text-muted">{t.quantity} sold</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-line/10"><motion.div className="h-full origin-left rounded-full bg-gradient-to-r from-accent to-brass" initial={{ scaleX: 0 }} animate={{ scaleX: t.quantity / topMax }} transition={{ duration: 1.1, delay: 0.3 + i * 0.07, ease: [0.22, 1, 0.36, 1] }} /></div></li>
                ))}
                {data.topItems.length === 0 && <p className="py-8 text-center text-muted">Sales will rank here once payments are confirmed.</p>}
              </ul>
            </motion.section>
            <motion.section variants={rise} className="min-w-0 rounded-3xl border border-line/10 bg-surface/80 p-6 backdrop-blur-xl xl:col-span-2">
              <h2 className="mb-1 font-display text-2xl">Peak hours</h2><p className="mb-5 text-sm text-muted">When orders arrive, last {days} days. Brighter means busier.</p>
              <Heatmap grid={data.heatmap.grid} days={data.heatmap.days} />
            </motion.section>
          </div>
        </motion.div>
      )}
    </>
  );
}
