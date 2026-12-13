'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { can, useMe } from '@/lib/admin';
import { dateTime, money, timeAgo } from '@/lib/format';
import { spring } from '@/lib/motion';
import { AdminUser, Role } from '@/lib/types';
import { Icon } from '../Icon';
import { Badge, Button, Dialog, EmptyState, Field, Input, Select, Skeleton, Switch, toast } from '../ui';
import { Forbidden, PageHead } from './AdminShell';
import { useMoney } from '@/lib/hooks';

const table = 'overflow-x-auto rounded-3xl border border-line/10 bg-surface/80 backdrop-blur-xl';
const th = 'px-5 py-4 text-xs font-bold uppercase tracking-wider text-muted';

// ---------------- Staff ----------------
type Staff = AdminUser & { isActive: boolean; lastLoginAt: string | null; createdAt: string };
export function StaffPage() {
  const me = useMe().data; const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['staff'], queryFn: () => api<Staff[]>('/admin/staff'), enabled: can.staff(me?.role) });
  const [dlg, setDlg] = useState(false); const [f, setF] = useState({ name: '', email: '', role: 'STAFF' as Role });
  const [pw, setPw] = useState<{ who: string; value: string } | null>(null);
  const err = (e: unknown) => toast.error((e as ApiError).message);
  const create = useMutation({ mutationFn: () => api<{ user: Staff; temporaryPassword: string }>('/admin/staff', { method: 'POST', body: f }), onSuccess: (r) => { setDlg(false); setPw({ who: r.user.email, value: r.temporaryPassword }); setF({ name: '', email: '', role: 'STAFF' }); qc.invalidateQueries({ queryKey: ['staff'] }); }, onError: err });
  const update = useMutation({ mutationFn: (v: { id: string; body: object }) => api(`/admin/staff/${v.id}`, { method: 'PATCH', body: v.body }), onSuccess: () => qc.invalidateQueries({ queryKey: ['staff'] }), onError: err });
  const reset = useMutation({ mutationFn: (u: Staff) => api<{ temporaryPassword: string }>(`/admin/staff/${u.id}/reset-password`, { method: 'POST' }).then((r) => ({ u, r })), onSuccess: ({ u, r }) => setPw({ who: u.email, value: r.temporaryPassword }), onError: err });
  if (!can.staff(me?.role)) return <Forbidden />;
  return (
    <>
      <PageHead title="Staff" sub="Owners can invite people and control what they can do." actions={<Button onClick={() => setDlg(true)}><Icon name="plus" size={18} />Add staff</Button>} />
      {isLoading ? <Skeleton className="h-64 !rounded-3xl" /> : (
        <div className={table}><table className="w-full min-w-[720px] text-left text-sm"><thead><tr><th className={th}>Person</th><th className={th}>Role</th><th className={th}>Last sign-in</th><th className={th}>Active</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
          <tbody><AnimatePresence initial={false}>{data?.map((u) => (
            <motion.tr key={u.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="border-t border-line/10">
              <td className="px-5 py-4"><b>{u.name}</b><span className="block text-xs text-muted">{u.email}</span></td>
              <td className="px-5 py-4"><Select aria-label={`Role for ${u.name}`} value={u.role} disabled={u.id === me?.id} onChange={(e) => update.mutate({ id: u.id, body: { role: e.target.value } })} className="!w-36 !py-2"><option value="OWNER">Owner</option><option value="MANAGER">Manager</option><option value="STAFF">Staff</option></Select></td>
              <td className="tnum px-5 py-4 text-muted">{u.lastLoginAt ? timeAgo(u.lastLoginAt) : 'Never'}</td>
              <td className="px-5 py-4"><Switch checked={u.isActive} disabled={u.id === me?.id} onChange={(v) => update.mutate({ id: u.id, body: { isActive: v } })} label={`${u.name} active`} /></td>
              <td className="px-5 py-4 text-right"><Button size="sm" variant="outline" onClick={() => reset.mutate(u)}>Reset password</Button></td></motion.tr>))}</AnimatePresence></tbody></table></div>)}
      <div className="mt-6 grid gap-4 md:grid-cols-3">{[['Owner', 'Everything, including staff and audit log.'], ['Manager', 'Orders, payment approval, menu, settings, reports. No staff management.'], ['Staff', 'Move orders through the kitchen and mark dishes sold out. Cannot verify payments.']].map(([r, t]) => <div key={r} className="rounded-2xl border border-line/10 p-4"><p className="font-bold">{r}</p><p className="text-sm text-muted">{t}</p></div>)}</div>
      <Dialog open={dlg} onClose={() => setDlg(false)} title="Add staff" footer={<div className="flex justify-end"><Button loading={create.isPending} disabled={f.name.trim().length < 2 || !f.email.includes('@')} onClick={() => create.mutate()}>Create account</Button></div>}>
        <div className="space-y-5"><Field label="Full name" htmlFor="sn"><Input id="sn" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field><Field label="Email" htmlFor="se"><Input id="se" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Role" htmlFor="sr"><Select id="sr" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })}><option value="STAFF">Staff</option><option value="MANAGER">Manager</option><option value="OWNER">Owner</option></Select></Field>
          <p className="text-sm text-muted">A one-time password is generated. Share it securely; they should change it after signing in.</p></div>
      </Dialog>
      <Dialog open={!!pw} onClose={() => setPw(null)} title="Temporary password" footer={<div className="flex justify-end"><Button onClick={() => setPw(null)}>Done</Button></div>}>
        {pw && <div className="space-y-4"><p className="text-sm text-muted">For <b className="text-ink">{pw.who}</b>. This is shown only once.</p><p className="tnum select-all rounded-2xl bg-line/10 p-5 text-center font-mono text-2xl tracking-wider">{pw.value}</p><Button variant="outline" onClick={() => { navigator.clipboard.writeText(pw.value); toast.ok('Copied'); }}><Icon name="copy" size={16} />Copy</Button></div>}
      </Dialog>
    </>
  );
}

// ---------------- Customers ----------------
export function CustomersPage() {
  const role = useMe().data?.role; const fmt = useMoney(); const [q, setQ] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['customers', q], queryFn: () => api<{ phone: string; name: string; orders: number; totalMinor: number; lastOrderAt: string }[]>(`/admin/customers${q ? `?q=${encodeURIComponent(q)}` : ''}`), enabled: can.manage(role), placeholderData: (p) => p });
  if (!can.manage(role)) return <Forbidden />;
  return (
    <>
      <PageHead title="Customers" sub="Built from order history. Guests have no accounts." actions={<div className="relative"><Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><Input aria-label="Search customers" placeholder="Name or phone" value={q} onChange={(e) => setQ(e.target.value)} className="!w-64 !rounded-full pl-10" /></div>} />
      {isLoading ? <Skeleton className="h-64 !rounded-3xl" /> : !data?.length ? <EmptyState title="No customers yet." body="They appear here after their first order." /> : (
        <div className={table}><table className="w-full min-w-[640px] text-left text-sm"><thead><tr><th className={th}>Customer</th><th className={th}>Orders</th><th className={th}>Total spent</th><th className={th}>Last order</th></tr></thead>
          <tbody>{data.map((c, i) => <motion.tr key={c.phone} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.03 }} className="border-t border-line/10"><td className="px-5 py-4"><b>{c.name}</b><a href={`tel:${c.phone}`} className="block text-xs text-muted underline">{c.phone}</a></td><td className="tnum px-5 py-4">{c.orders}</td><td className="tnum px-5 py-4 font-bold">{fmt(c.totalMinor)}</td><td className="px-5 py-4 text-muted">{timeAgo(c.lastOrderAt)}</td></motion.tr>)}</tbody></table></div>)}
    </>
  );
}

// ---------------- Reports ----------------
export function ReportsPage() {
  const role = useMe().data?.role; const [days, setDays] = useState(30); const [busy, setBusy] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)); const [to, setTo] = useState(today);
  const { data } = useQuery({ queryKey: ['overview', days], queryFn: () => api<{ currency: string; locale: string; series: { date: string; orders: number; revenueMinor: number }[] }>(`/admin/analytics/overview?days=${days}`), enabled: can.manage(role) });
  if (!can.manage(role)) return <Forbidden />;
  const fmt = (m: number) => money(m, data?.currency, data?.locale);
  const download = async () => {
    setBusy(true);
    try { const r = await fetch(`/api/v1/admin/reports/orders.csv?from=${from}&to=${to}`, { credentials: 'same-origin' }); if (!r.ok) throw new Error('Export failed'); const b = await r.blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `white-house-orders-${from}_to_${to}.csv`; a.click(); URL.revokeObjectURL(a.href); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const tot = (data?.series ?? []).reduce((a, s) => ({ o: a.o + s.orders, r: a.r + s.revenueMinor }), { o: 0, r: 0 });
  return (
    <>
      <PageHead title="Reports" sub="Revenue counts orders whose payment has been confirmed." />
      <div className="mb-6 flex flex-wrap items-end gap-4 rounded-3xl border border-line/10 bg-surface/80 p-5 backdrop-blur-xl"><Field label="From" htmlFor="f"><Input id="f" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field><Field label="To" htmlFor="t"><Input id="t" type="date" value={to} min={from} max={today} onChange={(e) => setTo(e.target.value)} /></Field><Button loading={busy} onClick={download}><Icon name="download" size={18} />Export orders CSV</Button></div>
      <div className="mb-4 flex gap-1">{[7, 30, 90].map((d) => <button key={d} className="chip" aria-pressed={days === d} onClick={() => setDays(d)}>{d} days</button>)}</div>
      <div className="mb-5 grid gap-4 sm:grid-cols-2"><div className="rounded-3xl border border-line/10 bg-surface/80 p-6"><p className="label">Orders</p><p className="tnum font-display text-5xl text-gold">{tot.o}</p></div><div className="rounded-3xl border border-line/10 bg-surface/80 p-6"><p className="label">Revenue</p><p className="tnum font-display text-5xl text-accent">{fmt(tot.r)}</p></div></div>
      <div className={table}><table className="w-full min-w-[480px] text-left text-sm"><thead><tr><th className={th}>Date</th><th className={th}>Orders</th><th className={th}>Revenue</th></tr></thead><tbody>{[...(data?.series ?? [])].reverse().map((s) => <tr key={s.date} className="border-t border-line/10"><td className="px-5 py-3">{s.date}</td><td className="tnum px-5 py-3">{s.orders}</td><td className="tnum px-5 py-3 font-bold">{fmt(s.revenueMinor)}</td></tr>)}</tbody></table></div>
    </>
  );
}

// ---------------- Audit ----------------
export function AuditPage() {
  const role = useMe().data?.role; const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({ queryKey: ['audit', page], queryFn: () => api<{ rows: { id: string; action: string; entity: string; entityId: string | null; diff: unknown; createdAt: string; actor: { name: string; role: string } | null }[]; total: number; pageSize: number }>(`/admin/audit?page=${page}`), enabled: can.manage(role), placeholderData: (p) => p });
  if (!can.manage(role)) return <Forbidden />;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <>
      <PageHead title="Audit log" sub="Payment decisions, price changes, settings and staff changes." />
      {isLoading ? <Skeleton className="h-64 !rounded-3xl" /> : !data?.rows.length ? <EmptyState title="Nothing recorded yet." /> : (
        <div className={table}><table className="w-full min-w-[720px] text-left text-sm"><thead><tr><th className={th}>When</th><th className={th}>Who</th><th className={th}>Action</th><th className={th}>Details</th></tr></thead>
          <tbody>{data.rows.map((r) => <tr key={r.id} className="border-t border-line/10 align-top"><td className="tnum whitespace-nowrap px-5 py-3 text-muted">{dateTime(r.createdAt)}</td><td className="px-5 py-3">{r.actor?.name ?? 'System'}<span className="block text-xs capitalize text-muted">{r.actor?.role.toLowerCase()}</span></td><td className="px-5 py-3"><Badge tone={r.action.startsWith('payment') ? 'gold' : r.action.includes('delete') || r.action.includes('cancel') ? 'danger' : 'neutral'}>{r.action}</Badge></td><td className="max-w-md px-5 py-3 text-xs text-muted"><span className="break-words">{r.entity}{r.entityId ? ` · ${r.entityId.slice(0, 10)}` : ''}</span>{r.diff != null && <code className="mt-1 block max-h-16 overflow-hidden break-all">{JSON.stringify(r.diff).slice(0, 180)}</code>}</td></tr>)}</tbody></table></div>)}
      <div className="mt-5 flex items-center justify-center gap-3"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><span className="tnum text-sm text-muted">Page {page} of {pages}</span><Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button></div>
    </>
  );
}
