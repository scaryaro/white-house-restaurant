'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError, upload } from '@/lib/api';
import { cartSubtotal, lineTotal, useCart, useDraft, useHydrated } from '@/lib/cart';
import { normalizePhone } from '@/lib/format';
import { useMenu, useMoney, useSettings } from '@/lib/hooks';
import { ease, spring, useReduced } from '@/lib/motion';
import { Category } from '@/lib/types';
import { QtyStepper } from './CartDrawer';
import { Icon } from './Icon';
import { Magnetic } from './motion-kit';
import { ProofUpload } from './ProofUpload';
import { SupportLinks } from './SupportLinks';
import { Button, EmptyState, Field, Input, Select, Textarea, toast } from './ui';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your name'),
  phone: z.string().refine((v) => !!normalizePhone(v), 'Enter a valid phone number'),
  whatsappUpdates: z.boolean(),
  fulfillment: z.enum(['DELIVERY', 'PICKUP']),
  address: z.string().trim().max(300),
  landmark: z.string().trim().max(160),
  zone: z.string(),
  notes: z.string().max(400),
  when: z.enum(['asap', 'later']),
  scheduledFor: z.string(),
}).superRefine((v, ctx) => {
  if (v.fulfillment === 'DELIVERY' && v.address.length < 5) ctx.addIssue({ code: 'custom', path: ['address'], message: 'Enter your delivery address' });
  if (v.when === 'later') {
    const t = v.scheduledFor ? new Date(v.scheduledFor).getTime() : NaN;
    if (!Number.isFinite(t)) ctx.addIssue({ code: 'custom', path: ['scheduledFor'], message: 'Choose a date and time' });
    else if (t < Date.now() + 25 * 60000) ctx.addIssue({ code: 'custom', path: ['scheduledFor'], message: 'Pick a time at least 30 minutes from now' });
  }
});
type FormValues = z.infer<typeof schema>;

function CopyButton({ value, label, dark }: { value: string; label: string; dark?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(value); } catch { const t = document.createElement('textarea'); t.value = value; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); } setDone(true); setTimeout(() => setDone(false), 1800); }}
      className={`btn btn-outline btn-sm ${dark ? '!border-bg/40 !text-bg hover:!border-bg' : ''}`} aria-label={label}>
      <AnimatePresence mode="wait" initial={false}><motion.span key={String(done)} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} className="inline-flex items-center gap-1.5"><Icon name={done ? 'check' : 'copy'} size={15} />{done ? 'Copied' : 'Copy'}</motion.span></AnimatePresence>
    </button>
  );
}

function Success({ code, phone, total }: { code: string; phone: string; total: string }) {
  const reduced = useReduced();
  return (
    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} className="relative mx-auto max-w-2xl overflow-hidden rounded-3xl border border-line/15 bg-surface px-5 py-10 text-center md:rounded-[2.2rem] md:px-12 md:py-14">
      {!reduced && Array.from({ length: 26 }, (_, i) => (
        <motion.span key={i} aria-hidden="true" className="absolute left-1/2 top-24 h-2.5 w-2.5 rounded-sm" style={{ background: ['#173F35', '#D6B46A', '#D97745', '#102D27', '#252722'][i % 5] }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: Math.cos(i * 0.9) * (120 + (i % 5) * 50), y: Math.sin(i * 0.9) * (90 + (i % 4) * 40) + 80, opacity: 0, rotate: 300 }} transition={{ duration: 1.6 + (i % 5) * 0.15, ease: 'easeOut' }} />
      ))}
      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...spring, delay: 0.2 }} className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-accent text-accent-ink md:h-20 md:w-20"><Icon name="check" size={32} /></motion.span>
      <h1 className="display-2">Order received.</h1>
      <p className="mx-auto mt-3 max-w-md text-sm text-muted md:text-base">We are verifying your transfer of <b className="text-ink">{total}</b>. You will see the status change on your tracking page as soon as it is confirmed.</p>
      <div className="mx-auto mt-6 max-w-sm rounded-2xl border-2 border-dashed border-brass bg-bg p-4 md:mt-8 md:p-5">
        <p className="label !mb-1 text-center">Your order code</p>
        <p className="tnum font-display text-3xl tracking-wider md:text-4xl">{code}</p>
        <div className="mt-3 flex justify-center"><CopyButton value={code} label="Copy order code" /></div>
      </div>
      <p className="mt-5 text-xs text-muted md:text-sm">Save this code. You will need it and your phone number to track the order.</p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row md:mt-8">
        <Magnetic><Link href={`/track?code=${code}&phone=${encodeURIComponent(phone)}`} className="btn btn-primary w-full sm:w-auto">Track my order <Icon name="arrow" size={17} /></Link></Magnetic>
        <Link href="/menu" className="btn btn-outline w-full sm:w-auto">Back to the menu</Link>
      </div>
    </motion.div>
  );
}

export function CheckoutFlow({ initialMenu }: { initialMenu: Category[] | null }) {
  const hydrated = useHydrated();
  const qc = useQueryClient();
  const { data: s } = useSettings();
  const { data: menu } = useMenu(initialMenu);
  const fmt = useMoney();
  const { lines, setQty, remove, clear } = useCart();
  const draft = useDraft();
  const [step, setStep] = useState(0);
  const [proof, setProof] = useState<File | null>(null);
  const [proofErr, setProofErr] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ code: string; phone: string; total: string } | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const settings = s!;
  const closed = !settings.isOpenNow;

  useEffect(() => {
    const hidden = step === 1;
    document.documentElement.dataset.checkoutPaymentStep = String(hidden);
    window.dispatchEvent(new Event('wh-assistant-visibility-change'));
    return () => {
      delete document.documentElement.dataset.checkoutPaymentStep;
      window.dispatchEvent(new Event('wh-assistant-visibility-change'));
    };
  }, [step]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema), mode: 'onTouched',
    defaultValues: { name: '', phone: '', whatsappUpdates: false, fulfillment: 'DELIVERY', address: '', landmark: '', zone: '', notes: '', when: 'asap', scheduledFor: '' },
  });
  const { register, control, watch, handleSubmit, formState: { errors }, setValue, getValues, trigger } = form;
  const v = watch();

  useEffect(() => { if (hydrated) { const d = useDraft.getState(); (['name', 'phone', 'fulfillment', 'address', 'landmark', 'zone', 'notes'] as const).forEach((k) => d[k] && setValue(k, d[k] as never)); } }, [hydrated, setValue]);
  useEffect(() => { const t = setTimeout(() => draft.set({ name: v.name, phone: v.phone, fulfillment: v.fulfillment, address: v.address, landmark: v.landmark, zone: v.zone, notes: v.notes }), 400); return () => clearTimeout(t); /* eslint-disable-next-line */ }, [v.name, v.phone, v.fulfillment, v.address, v.landmark, v.zone, v.notes]);
  useEffect(() => { topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [step]);

  // Keep cart prices in step with the live menu (prices can change while items sit in the cart).
  useEffect(() => {
    if (!menu || !hydrated) return;
    const items = new Map(menu.flatMap((c) => c.items.map((i) => [i.id, { i, c }] as const)));
    const st = useCart.getState();
    let changed = false;
    const next = st.lines.flatMap((l) => {
      const f = items.get(l.itemId);
      if (!f || !f.c.isActive || !f.i.isAvailable) { toast.error(`${l.name} is no longer available`, 'It was removed from your order.'); changed = true; return []; }
      const choices = l.choices.map((c) => { const fresh = f.i.optionGroups.flatMap((g) => g.choices).find((x) => x.id === c.choiceId); return fresh ? { ...c, deltaMinor: fresh.priceDeltaMinor } : c; });
      if (f.i.priceMinor !== l.basePriceMinor || choices.some((c, k) => c.deltaMinor !== l.choices[k].deltaMinor)) changed = true;
      return [{ ...l, basePriceMinor: f.i.priceMinor, choices, name: f.i.name }];
    });
    if (changed) useCart.setState({ lines: next });
  }, [menu, hydrated]);

  const subtotal = cartSubtotal(lines);
  const d = settings.delivery;
  const fee = useMemo(() => {
    if (v.fulfillment === 'PICKUP') return 0;
    if (d.freeAboveMinor != null && subtotal >= d.freeAboveMinor) return 0;
    if (d.zones.length) return d.zones.find((z) => z.name === v.zone)?.feeMinor ?? null;
    return d.baseFeeMinor;
  }, [v.fulfillment, v.zone, d, subtotal]);
  const total = subtotal + (fee ?? 0);
  const feeKnown = fee !== null;
  const belowMin = subtotal < d.minOrderMinor;

  const goPay = async () => {
    const ok = await trigger();
    if (!ok) return;
    if (v.fulfillment === 'DELIVERY' && d.zones.length && !v.zone) { form.setError('zone', { message: 'Choose your delivery area' }); return; }
    if (belowMin) { toast.error(`The minimum order is ${fmt(d.minOrderMinor)}`); return; }
    setStep(1);
  };

  const place = handleSubmit(async (vals) => {
    if (!proof) { setProofErr('Upload your proof of transfer to place the order.'); setStep(1); return; }
    setSubmitting(true); setError(null); setProgress(0);
    const payload = {
      customerName: vals.name.trim(), phone: vals.phone, fulfillment: vals.fulfillment,
      whatsappUpdates: vals.whatsappUpdates,
      address: vals.fulfillment === 'DELIVERY' ? vals.address : undefined, landmark: vals.landmark || undefined,
      deliveryZone: vals.fulfillment === 'DELIVERY' && vals.zone ? vals.zone : undefined, notes: vals.notes || undefined,
      scheduledFor: vals.when === 'later' ? new Date(vals.scheduledFor).toISOString() : undefined,
      lines: lines.map((l) => ({ itemId: l.itemId, quantity: l.qty, choiceIds: l.choices.map((c) => c.choiceId), note: l.note || undefined })),
      expectedTotalMinor: total, website: (document.getElementById('hp') as HTMLInputElement | null)?.value || '',
    };
    const fd = new FormData();
    fd.append('payload', JSON.stringify(payload));
    fd.append('proof', proof);
    try {
      const r = await upload<{ code: string; totalMinor: number }>('/orders', fd, setProgress);
      localStorage.setItem('wh-last-order', JSON.stringify({ code: r.code, phone: vals.phone }));
      setDone({ code: r.code, phone: normalizePhone(vals.phone) || vals.phone, total: fmt(r.totalMinor) });
      clear();
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 409 && err.data?.code === 'PRICE_CHANGED') { await qc.invalidateQueries({ queryKey: ['menu'] }); setError(`Prices changed. Your new total is ${fmt(err.data.totalMinor)}. Please review and transfer the updated amount.`); setStep(2); }
      else setError(err.message || 'We could not place your order. Please try again.');
      setProgress(null);
    } finally { setSubmitting(false); }
  });

  if (done) return <div className="mx-auto max-w-[1400px] px-5 pb-10 pt-36 md:px-10 md:pt-40 lg:pt-32"><Success {...done} /></div>;
  if (!hydrated) return <div className="min-h-[70vh]" />;
  if (lines.length === 0) return <div className="mx-auto max-w-2xl px-5 pb-10 pt-40 md:pt-44 lg:pt-36"><EmptyState title="Your order is empty." body="Add something from the menu to get started." action={<Link href="/menu" className="btn btn-primary">Browse the menu</Link>} /></div>;

  const steps = ['Details', 'Pay by transfer', 'Review'];
  return (
    <div ref={topRef} className="mx-auto max-w-[1400px] scroll-mt-24 px-5 pb-10 pt-36 md:px-10 md:pt-40 lg:pt-32">
      <h1 className="display-1">Checkout</h1>
      <ol className="mt-8 grid grid-cols-3 gap-2" aria-label="Checkout progress">
        {steps.map((t, i) => (
          <li key={t} aria-current={i === step ? 'step' : undefined}>
            <div className="h-1.5 overflow-hidden rounded-full bg-line/15"><motion.div className="h-full bg-accent" initial={false} animate={{ width: i <= step ? '100%' : '0%' }} transition={{ duration: 0.6, ease }} /></div>
            <p className={`mt-2 text-xs font-bold uppercase tracking-wider ${i <= step ? 'text-ink' : 'text-muted'}`}><span className="tnum">{i + 1}</span> · {t}</p>
          </li>
        ))}
      </ol>

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <form className="lg:col-span-7" onSubmit={(e) => e.preventDefault()} noValidate>
          <input id="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
          <AnimatePresence mode="wait" initial={false}>
            {step === 0 && (
              <motion.div key="s0" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.4, ease }} className="space-y-6">
                {closed && <p className="rounded-2xl bg-gold/10 p-4 text-sm font-semibold text-gold">We are currently marked closed, but you can still place an ASAP order.</p>}
                <Controller control={control} name="fulfillment" render={({ field }) => (
                  <div role="radiogroup" aria-label="Delivery or pickup" className="grid grid-cols-2 gap-3">
                    {([['DELIVERY', 'Delivery', 'bike', d.deliveryEnabled], ['PICKUP', 'Pickup', 'bag', d.pickupEnabled]] as const).map(([val, label, ic, on]) => (
                      <button type="button" key={val} role="radio" aria-checked={field.value === val} disabled={!on} onClick={() => field.onChange(val)} className={`relative rounded-2xl border p-5 text-left transition-colors disabled:opacity-40 ${field.value === val ? 'border-ink bg-surface' : 'border-line/20 hover:border-line/50'}`}>
                        <Icon name={ic} /><p className="mt-3 font-display text-2xl">{label}</p>{!on && <p className="text-xs text-muted">Not available right now</p>}
                        {field.value === val && <motion.span layoutId="ful" className="absolute right-4 top-4 h-3 w-3 rounded-full bg-accent" />}
                      </button>
                    ))}
                  </div>
                )} />
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Your name" error={errors.name?.message} htmlFor="name"><Input id="name" autoComplete="name" invalid={!!errors.name} {...register('name')} /></Field>
                  <Field label="Phone number" error={errors.phone?.message} hint="We use it to reach you and to track your order." htmlFor="phone"><Input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0801 234 5678" invalid={!!errors.phone} {...register('phone', { onChange: () => setValue('whatsappUpdates', false) })} /></Field>
                </div>
                {settings.whatsappUpdatesEnabled && <label className="flex items-start gap-3 rounded-2xl border border-line/15 bg-surface p-4 text-sm">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[rgb(var(--accent))]" {...register('whatsappUpdates')} />
                  <span><b>Send me order updates on WhatsApp.</b><span className="block text-muted">Messages will go to the phone number above. You can leave this unchecked.</span></span>
                </label>}
                {v.fulfillment === 'DELIVERY' && (
                  <div className="space-y-5">
                    {d.zones.length > 0 && <Field label="Delivery area" error={errors.zone?.message} htmlFor="zone"><Select id="zone" invalid={!!errors.zone} {...register('zone')}><option value="">Choose your area</option>{d.zones.map((z) => <option key={z.name} value={z.name}>{z.name} · {fmt(z.feeMinor)}</option>)}</Select></Field>}
                    <Field label="Delivery address" error={errors.address?.message} htmlFor="address"><Textarea id="address" autoComplete="street-address" invalid={!!errors.address} {...register('address')} /></Field>
                    <Field label="Nearest landmark (optional)" htmlFor="landmark"><Input id="landmark" {...register('landmark')} /></Field>
                  </div>
                )}
                <Controller control={control} name="when" render={({ field }) => (
                  <fieldset><legend className="label">When</legend>
                    <div className="flex gap-3">{([['asap', `As soon as possible (~${settings.store.prepMinutes} min)`], ['later', 'Schedule for later']] as const).map(([val, label]) => (
                      <button type="button" key={val} aria-pressed={field.value === val} onClick={() => field.onChange(val)} className="chip flex-1 justify-center !py-3">{label}</button>))}</div>
                  </fieldset>
                )} />
                {v.when === 'later' && <Field label="Date and time" error={errors.scheduledFor?.message} htmlFor="sched"><Input id="sched" type="datetime-local" invalid={!!errors.scheduledFor} {...register('scheduledFor')} /></Field>}
                <Field label="Notes for the kitchen or rider (optional)" htmlFor="notes"><Textarea id="notes" {...register('notes')} /></Field>
                <SupportLinks settings={settings} className="rounded-2xl bg-surface p-4 text-sm" heading="Need help placing your order?" />
                <Button onClick={goPay} className="w-full !py-4 text-base">Continue to payment <Icon name="arrow" size={18} /></Button>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div key="s1" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.4, ease }} className="space-y-8">
                <div className="portico relative overflow-hidden rounded-3xl bg-[linear-gradient(135deg,rgb(var(--brass)),rgb(var(--accent)))] p-5 text-accent-ink md:rounded-[2rem] md:p-8">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent-ink/70">Step 1 · Make the transfer</p>
                  <p className="mt-2 text-sm text-accent-ink/80 md:text-base">Send exactly this amount from your banking app:</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 md:gap-4"><p className="tnum font-display text-4xl md:text-5xl">{feeKnown ? fmt(total) : '…'}</p>{feeKnown && <CopyButton value={String(total / 100)} label="Copy amount" dark />}</div>
                  <dl className="mt-6 grid gap-5 sm:grid-cols-2 md:mt-8 md:gap-6">
                    <div><dt className="text-[10px] font-bold uppercase tracking-widest text-accent-ink/70">Bank</dt><dd className="mt-1 text-lg font-semibold">{settings.bank.bankName || 'Not set yet'}</dd></div>
                    <div><dt className="text-[10px] font-bold uppercase tracking-widest text-accent-ink/70">Account name</dt><dd className="mt-1 flex items-center gap-3 text-lg font-semibold">{settings.bank.accountName}<CopyButton value={settings.bank.accountName} label="Copy account name" dark /></dd></div>
                    <div className="sm:col-span-2"><dt className="text-[10px] font-bold uppercase tracking-widest text-accent-ink/70">Account number</dt><dd className="mt-1 flex flex-wrap items-center gap-3"><span className="tnum break-all font-display text-2xl tracking-[0.1em] md:text-3xl">{settings.bank.accountNumber}</span><CopyButton value={settings.bank.accountNumber} label="Copy account number" dark /></dd></div>
                  </dl>
                  {settings.bank.note && <p className="mt-5 border-t border-accent-ink/20 pt-4 text-sm text-accent-ink/80">{settings.bank.note}</p>}
                </div>
                <div>
                  <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-brass-ink">Step 2 · Upload your proof</p>
                  <ProofUpload file={proof} onChange={(f) => { setProof(f); setProofErr(null); }} error={proofErr} />
                </div>
                <div className="flex gap-3"><Button variant="outline" onClick={() => setStep(0)}>Back</Button><Button className="flex-1 !py-4" onClick={() => (proof ? setStep(2) : setProofErr('Upload your transfer receipt to continue.'))}>Review order <Icon name="arrow" size={18} /></Button></div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="s2" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.4, ease }} className="space-y-6">
                <div className="rounded-[1.6rem] border border-line/15 bg-surface p-6">
                  <h2 className="font-display text-2xl">Your details</h2>
                  <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                    <div><dt className="text-muted">Name</dt><dd className="font-semibold">{getValues('name')}</dd></div>
                    <div><dt className="text-muted">Phone</dt><dd className="font-semibold">{normalizePhone(getValues('phone')) || getValues('phone')}</dd></div>
                    <div><dt className="text-muted">{v.fulfillment === 'DELIVERY' ? 'Delivery to' : 'Pickup'}</dt><dd className="font-semibold">{v.fulfillment === 'DELIVERY' ? `${getValues('address')}${v.zone ? ` (${v.zone})` : ''}` : 'Collect at the restaurant'}</dd></div>
                    <div><dt className="text-muted">When</dt><dd className="font-semibold">{v.when === 'asap' ? 'As soon as possible' : new Date(v.scheduledFor).toLocaleString()}</dd></div>
                  </dl>
                  <button className="mt-4 text-sm font-bold text-accent underline underline-offset-4" onClick={() => setStep(0)}>Edit details</button>
                </div>
                <div className="rounded-[1.6rem] border border-line/15 bg-surface p-6">
                  <h2 className="font-display text-2xl">Payment proof</h2>
                  <p className="mt-2 flex items-center gap-2 text-sm"><Icon name="file" size={18} /><span className="truncate font-semibold">{proof?.name}</span></p>
                  {submitting && proof && <div className="mt-4"><ProofUpload file={proof} onChange={() => undefined} progress={progress} /></div>}
                  <button className="mt-3 text-sm font-bold text-accent underline underline-offset-4" onClick={() => setStep(1)} disabled={submitting}>Change receipt</button>
                </div>
                {error && <p role="alert" className="rounded-2xl bg-danger/10 p-4 text-sm font-semibold text-danger">{error}</p>}
                <p className="text-sm text-muted">By placing this order you confirm that you have transferred <b className="text-ink">{fmt(total)}</b>. Orders are prepared after the payment is verified.</p>
                <div className="flex gap-3"><Button variant="outline" onClick={() => setStep(1)} disabled={submitting}>Back</Button><Button className="flex-1 !py-4 text-base" loading={submitting} onClick={place} disabled={!feeKnown}>{submitting ? 'Placing your order…' : `Place order · ${fmt(total)}`}</Button></div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        <aside className="lg:col-span-5" aria-label="Order summary">
          <div className="rounded-[2rem] border border-line/15 bg-surface p-6 lg:sticky lg:top-28">
            <h2 className="font-display text-3xl">Order summary</h2>
            <ul className="mt-5 space-y-4">
              {lines.map((l) => (
                <li key={l.key} className="flex gap-3">
                  <div className="min-w-0 flex-1"><p className="font-bold leading-tight">{l.name}</p>{l.choices.length > 0 && <p className="text-xs text-muted">{l.choices.map((c) => c.name).join(' · ')}</p>}
                    <div className="mt-2 flex items-center gap-3"><QtyStepper qty={l.qty} onChange={(n) => setQty(l.key, n)} label={l.name} />{step < 2 && <button onClick={() => remove(l.key)} className="text-xs font-semibold text-muted hover:text-danger">Remove</button>}</div></div>
                  <p className="tnum font-bold">{fmt(lineTotal(l))}</p>
                </li>
              ))}
            </ul>
            <dl className="tnum mt-6 space-y-2 border-t border-line/15 pt-5 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{fmt(subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">{v.fulfillment === 'DELIVERY' ? 'Delivery' : 'Pickup'}</dt><dd>{feeKnown ? (fee === 0 ? 'Free' : fmt(fee!)) : 'Choose area'}</dd></div>
              <div className="flex items-baseline justify-between border-t border-line/15 pt-4"><dt className="font-bold">Total to transfer</dt><dd className="font-display text-3xl">{feeKnown ? fmt(total) : '—'}</dd></div>
            </dl>
            {belowMin && <p className="mt-3 text-xs font-semibold text-danger">Minimum order is {fmt(d.minOrderMinor)}.</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
