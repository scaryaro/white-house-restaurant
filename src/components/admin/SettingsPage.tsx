'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { can, useMe } from '@/lib/admin';
import { DAY_NAMES, DAY_ORDER, fromMinor, toMinor } from '@/lib/format';
import { spring } from '@/lib/motion';
import { Settings } from '@/lib/types';
import { Icon } from '../Icon';
import { Button, Field, Input, Select, Skeleton, Switch, Textarea, toast } from '../ui';
import { Forbidden, PageHead } from './AdminShell';
import { ImageCropper } from './ImageCropper';

type Key = 'store' | 'bank' | 'delivery' | 'hours' | 'brand' | 'assistant';
const TABS: [Key, string][] = [['store', 'Store'], ['bank', 'Bank transfer'], ['delivery', 'Delivery'], ['hours', 'Hours'], ['brand', 'Brand'], ['assistant', 'Assistant']];

function Save({ onClick, busy, dirty }: { onClick: () => void; busy: boolean; dirty: boolean }) {
  return <div className="sticky bottom-4 mt-8 flex justify-end"><Button onClick={onClick} loading={busy} disabled={!dirty} className="shadow-2xl">{dirty ? 'Save changes' : 'Saved'}</Button></div>;
}

export function SettingsPage() {
  const role = useMe().data?.role;
  const qc = useQueryClient();
  const [tab, setTab] = useState<Key>('store');
  const { data } = useQuery({ queryKey: ['admin-settings'], queryFn: () => api<Settings>('/admin/settings') });
  const [d, setD] = useState<Settings | null>(null);
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  useEffect(() => { if (data && !d) setD(structuredClone(data)); }, [data, d]);
  const save = useMutation({
    mutationFn: (k: Key) => api(`/admin/settings/${k}`, { method: 'PUT', body: d![k] }),
    onSuccess: (_r, k) => { toast.ok('Settings saved'); setDirty((x) => ({ ...x, [k]: false })); qc.invalidateQueries({ queryKey: ['admin-settings'] }); qc.invalidateQueries({ queryKey: ['settings'] }); },
    onError: (e) => toast.error((e as ApiError).message),
  });
  if (!can.manage(role)) return <Forbidden />;
  if (!d) return <Skeleton className="h-96 !rounded-3xl" />;
  const patch = <K extends Key>(k: K, v: Partial<Settings[K]>) => { setD({ ...d, [k]: { ...d[k], ...v } }); setDirty((x) => ({ ...x, [k]: true })); };
  const S = d.store, B = d.bank, D = d.delivery, A = d.assistant;

  return (
    <>
      <PageHead title="Settings" sub="Everything customers see at checkout is controlled from here." />
      <div className="mb-8 flex gap-1 overflow-x-auto rounded-full bg-line/10 p-1" role="tablist" aria-label="Settings sections">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`relative shrink-0 rounded-full px-5 py-2 text-sm font-bold ${tab === k ? 'text-bg' : 'text-muted'}`}>{tab === k && <motion.span layoutId="settab" transition={spring} className="absolute inset-0 rounded-full bg-ink" />}<span className="relative">{l}{dirty[k] ? ' •' : ''}</span></button>)}
      </div>
      <div className="max-w-3xl rounded-3xl border border-line/10 bg-surface/80 p-6 backdrop-blur-xl md:p-8">
        {tab === 'store' && (<div className="space-y-6">
          <motion.label whileTap={{ scale: 0.99 }} className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl p-5 ${S.isOpen ? 'bg-accent/10' : 'bg-danger/15'}`}>
            <span><span className="block font-display text-2xl">{S.isOpen ? 'Taking orders' : 'Store is closed'}</span><span className="text-sm text-muted">This status is shown to customers; online orders are accepted either way.</span></span>
            <Switch checked={S.isOpen} onChange={(v) => patch('store', { isOpen: v })} label="Store open" /></motion.label>
          <div className="grid gap-5 sm:grid-cols-3"><Field label="Currency" htmlFor="cur"><Input id="cur" value={S.currency} maxLength={3} onChange={(e) => patch('store', { currency: e.target.value.toUpperCase() })} /></Field><Field label="Locale" htmlFor="loc"><Input id="loc" value={S.locale} onChange={(e) => patch('store', { locale: e.target.value })} /></Field><Field label="Time zone" htmlFor="tz"><Input id="tz" value={S.timezone} onChange={(e) => patch('store', { timezone: e.target.value })} /></Field></div>
          <div className="grid gap-5 sm:grid-cols-2"><Field label="Phone" htmlFor="ph"><Input id="ph" value={S.phone} onChange={(e) => patch('store', { phone: e.target.value })} /></Field><Field label="WhatsApp number" htmlFor="wa"><Input id="wa" value={S.whatsapp} onChange={(e) => patch('store', { whatsapp: e.target.value })} /></Field><Field label="Email" htmlFor="em"><Input id="em" value={S.email} onChange={(e) => patch('store', { email: e.target.value })} /></Field><Field label="Average prep time (minutes)" htmlFor="pm"><Input id="pm" type="number" min={5} max={240} value={S.prepMinutes} onChange={(e) => patch('store', { prepMinutes: Number(e.target.value) })} /></Field></div>
          <Field label="Address" htmlFor="ad"><Textarea id="ad" value={S.address} onChange={(e) => patch('store', { address: e.target.value })} /></Field>
          <div className="space-y-3 rounded-2xl border border-line/15 p-5"><label className="flex items-center justify-between font-bold">Announcement banner<Switch checked={S.announcement.enabled} onChange={(v) => patch('store', { announcement: { ...S.announcement, enabled: v } })} label="Show announcement" /></label><Input aria-label="Announcement text" placeholder="e.g. Public holiday: we close at 6 PM" maxLength={240} value={S.announcement.text} onChange={(e) => patch('store', { announcement: { ...S.announcement, text: e.target.value } })} /></div>
          <Save onClick={() => save.mutate('store')} busy={save.isPending} dirty={!!dirty.store} /></div>)}

        {tab === 'bank' && (<div className="space-y-6">
          <p className="flex gap-3 rounded-2xl border border-gold/25 bg-gold/10 p-4 text-sm"><Icon name="alert" className="shrink-0 text-gold" />These details are shown to every customer at checkout. Double-check the account number. A wrong digit sends their money to someone else.</p>
          <Field label="Bank name" htmlFor="bn"><Input id="bn" value={B.bankName} onChange={(e) => patch('bank', { bankName: e.target.value })} /></Field>
          <div className="grid gap-5 sm:grid-cols-2"><Field label="Account number" htmlFor="an"><Input id="an" inputMode="numeric" className="tnum tracking-widest" value={B.accountNumber} onChange={(e) => patch('bank', { accountNumber: e.target.value.replace(/\s/g, '') })} /></Field><Field label="Account name" htmlFor="ac"><Input id="ac" value={B.accountName} onChange={(e) => patch('bank', { accountName: e.target.value })} /></Field></div>
          <Field label="Note shown with the details" hint="For example: use your phone number as the narration." htmlFor="nt"><Textarea id="nt" value={B.note} onChange={(e) => patch('bank', { note: e.target.value })} maxLength={300} /></Field>
          <Save onClick={() => save.mutate('bank')} busy={save.isPending} dirty={!!dirty.bank} /></div>)}

        {tab === 'delivery' && (<div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">{([['deliveryEnabled', 'Delivery'], ['pickupEnabled', 'Pickup']] as const).map(([k, l]) => <label key={k} className="flex items-center justify-between rounded-2xl border border-line/15 p-4 font-bold">{l}<Switch checked={D[k]} onChange={(v) => patch('delivery', { [k]: v })} label={`${l} enabled`} /></label>)}</div>
          <div className="grid gap-5 sm:grid-cols-3"><Field label="Base delivery fee" hint="Used when no zones are set." htmlFor="bf"><Input id="bf" type="number" min={0} step="0.01" value={fromMinor(D.baseFeeMinor)} onChange={(e) => patch('delivery', { baseFeeMinor: toMinor(e.target.value || 0) })} /></Field>
            <Field label="Free delivery above" hint="Leave empty to disable." htmlFor="fa"><Input id="fa" type="number" min={0} value={D.freeAboveMinor == null ? '' : fromMinor(D.freeAboveMinor)} onChange={(e) => patch('delivery', { freeAboveMinor: e.target.value === '' ? null : toMinor(e.target.value) })} /></Field>
            <Field label="Minimum order" htmlFor="mo"><Input id="mo" type="number" min={0} value={fromMinor(D.minOrderMinor)} onChange={(e) => patch('delivery', { minOrderMinor: toMinor(e.target.value || 0) })} /></Field></div>
          <div><div className="mb-3 flex items-center justify-between"><p className="font-display text-2xl">Delivery zones</p><Button size="sm" variant="outline" onClick={() => patch('delivery', { zones: [...D.zones, { name: '', feeMinor: D.baseFeeMinor }] })}><Icon name="plus" size={16} />Add zone</Button></div>
            {D.zones.length === 0 && <p className="text-sm text-muted">No zones: every delivery uses the base fee. Add zones to charge by area.</p>}
            <ul className="space-y-2">{D.zones.map((z, i) => <li key={i} className="flex gap-2"><Input aria-label="Zone name" placeholder="Area name" value={z.name} onChange={(e) => patch('delivery', { zones: D.zones.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })} /><Input aria-label="Zone fee" type="number" min={0} step="0.01" className="!w-36" value={fromMinor(z.feeMinor)} onChange={(e) => patch('delivery', { zones: D.zones.map((x, k) => (k === i ? { ...x, feeMinor: toMinor(e.target.value || 0) } : x)) })} /><button aria-label="Remove zone" className="px-2 text-muted hover:text-danger" onClick={() => patch('delivery', { zones: D.zones.filter((_, k) => k !== i) })}><Icon name="trash" size={18} /></button></li>)}</ul></div>
          <Save onClick={() => save.mutate('delivery')} busy={save.isPending} dirty={!!dirty.delivery} /></div>)}

        {tab === 'hours' && (<div className="space-y-3">
          <p className="mb-4 text-sm text-muted">Closing earlier than opening (for example 18:00 to 02:00) means you close after midnight.</p>
          {DAY_ORDER.map((day) => { const h = d.hours[day]; const set = (p: Partial<typeof h>) => patch('hours', { [day]: { ...h, ...p } }); return (
            <div key={day} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line/10 p-4"><span className="w-28 font-bold">{DAY_NAMES[day]}</span><label className="flex items-center gap-2 text-sm"><Switch checked={!h.closed} onChange={(v) => set({ closed: !v })} label={`${DAY_NAMES[day]} open`} />{h.closed ? 'Closed' : 'Open'}</label>
              {!h.closed && <div className="ml-auto flex items-center gap-2"><Input aria-label={`${DAY_NAMES[day]} opens`} type="time" value={h.open} onChange={(e) => set({ open: e.target.value })} className="!w-32 !py-2" /><span className="text-muted">to</span><Input aria-label={`${DAY_NAMES[day]} closes`} type="time" value={h.close} onChange={(e) => set({ close: e.target.value })} className="!w-32 !py-2" /></div>}</div>); })}
          <Save onClick={() => save.mutate('hours')} busy={save.isPending} dirty={!!dirty.hours} /></div>)}

        {tab === 'brand' && (<div className="space-y-6">
          <Field label="Tagline" htmlFor="tg"><Input id="tg" value={d.brand.tagline} maxLength={160} onChange={(e) => patch('brand', { tagline: e.target.value })} /></Field>
          <ImageCropper label="Logo mark (square)" aspect={1} value={d.brand.logoImage} onChange={(u) => patch('brand', { logoImage: u })} />
          <ImageCropper label="Home page hero photo (portrait, 4:5)" aspect={4 / 5} value={d.brand.heroImage} onChange={(u) => patch('brand', { heroImage: u })} />
          <ImageCropper label="About section photo (portrait, 4:5)" aspect={4 / 5} value={d.brand.aboutImage} onChange={(u) => patch('brand', { aboutImage: u })} />
          <Save onClick={() => save.mutate('brand')} busy={save.isPending} dirty={!!dirty.brand} /></div>)}

        {tab === 'assistant' && (<div className="space-y-6">
          <div className={`flex items-center justify-between gap-4 rounded-2xl p-5 ${A.enabled ? 'bg-violet/10' : 'bg-line/5'}`}>
            <span><span className="block font-display text-2xl">{A.enabled ? 'Assistant is on' : 'Assistant is off'}</span><span className="text-sm text-muted">When off, chat offers customers your configured contact details.</span></span>
            <Switch checked={A.enabled} onChange={(v) => patch('assistant', { enabled: v })} label="Enable AI assistant" />
          </div>
          <Field label="Assistant name" htmlFor="assistant-name" hint="Shown in the customer chat."><Input id="assistant-name" value={A.name} maxLength={80} onChange={(e) => patch('assistant', { name: e.target.value })} /></Field>
          <Field label="Tone" htmlFor="assistant-tone" hint="Short, clear guidance for how the assistant should speak."><Textarea id="assistant-tone" value={A.tone} maxLength={500} rows={3} onChange={(e) => patch('assistant', { tone: e.target.value })} /></Field>
          <Field label="After-hours message" htmlFor="assistant-after-hours" hint="Used when the store is closed and chat needs to direct someone to the team."><Textarea id="assistant-after-hours" value={A.afterHoursMessage} maxLength={240} rows={3} onChange={(e) => patch('assistant', { afterHoursMessage: e.target.value })} /></Field>
          <p className="rounded-2xl border border-line/10 bg-bg/60 p-4 text-sm text-muted">The assistant can answer menu, store, delivery-fee, payment-process, and verified order-status questions. It hands sensitive requests to staff and cannot place or change an order.</p>
          <Save onClick={() => save.mutate('assistant')} busy={save.isPending} dirty={!!dirty.assistant} /></div>)}
      </div>
    </>
  );
}
