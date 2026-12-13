'use client';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { cartSubtotal, lineTotal, unitPrice, useCart, useHydrated, useUI } from '@/lib/cart';
import { useMoney, useSettings } from '@/lib/hooks';
import { spring } from '@/lib/motion';
import { FoodImage } from './FoodImage';
import { Icon } from './Icon';
import { Dialog } from './ui';
import { CountUp } from './motion-kit';

export function QtyStepper({ qty, onChange, label }: { qty: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex items-center rounded-full border border-line/20" role="group" aria-label={`Quantity for ${label}`}>
      <button onClick={() => onChange(qty - 1)} aria-label="Decrease quantity" className="grid h-9 w-9 place-items-center rounded-full hover:bg-line/10"><Icon name="minus" size={16} /></button>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={qty} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.18 }} className="tnum w-7 text-center text-sm font-bold" aria-live="polite">{qty}</motion.span>
      </AnimatePresence>
      <button onClick={() => onChange(qty + 1)} aria-label="Increase quantity" className="grid h-9 w-9 place-items-center rounded-full hover:bg-line/10"><Icon name="plus" size={16} /></button>
    </div>
  );
}

export function CartDrawer() {
  const open = useUI((s) => s.cartOpen);
  const setOpen = useUI((s) => s.setCartOpen);
  const hydrated = useHydrated();
  const { lines, setQty, remove } = useCart();
  const fmt = useMoney();
  const { data: s } = useSettings();
  const subtotal = cartSubtotal(lines);
  const items = hydrated ? lines : [];
  const closed = s && !s.isOpenNow;
  return (
    <Dialog open={open} onClose={() => setOpen(false)} title="Your order" variant="right" width="max-w-md"
      footer={items.length > 0 && (
        <div>
          <div className="mb-1 flex items-baseline justify-between"><span className="text-muted">Subtotal</span><CountUp value={subtotal} format={(n) => fmt(Math.round(n))} className="font-display text-2xl" duration={0.6} /></div>
          <p className="mb-4 text-xs text-muted">Delivery fee is added at checkout. Payment is by bank transfer.</p>
          {closed && <p className="mb-3 rounded-xl bg-gold/10 p-3 text-sm font-semibold text-gold">We are currently marked closed, but you can still place an order.</p>}
          <Link href="/checkout" onClick={() => setOpen(false)} className="btn btn-primary w-full">Checkout <Icon name="arrow" size={18} /></Link>
        </div>
      )}>
      {items.length === 0 ? (
        <div className="grid h-full place-items-center py-16 text-center">
          <div><p className="font-display text-3xl">Nothing here yet.</p><p className="mt-2 text-muted">The kitchen is warm. Pick something from the menu.</p>
            <Link href="/menu" onClick={() => setOpen(false)} className="btn btn-outline mt-6">Browse the menu</Link></div>
        </div>
      ) : (
        <ul className="space-y-5">
          <AnimatePresence initial={false}>
            {items.map((l) => (
              <motion.li key={l.key} layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40, height: 0 }} transition={spring} className="flex gap-4">
                <FoodImage src={l.imageUrl} name={l.name} className="h-20 w-20 shrink-0 rounded-2xl" sizes="80px" />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-3"><p className="font-bold leading-tight">{l.name}</p><p className="tnum font-bold">{fmt(lineTotal(l))}</p></div>
                  {l.choices.length > 0 && <p className="mt-0.5 text-xs text-muted">{l.choices.map((c) => c.name).join(' · ')}</p>}
                  {l.note && <p className="mt-0.5 text-xs italic text-muted">“{l.note}”</p>}
                  <div className="mt-2 flex items-center justify-between">
                    <QtyStepper qty={l.qty} onChange={(n) => setQty(l.key, n)} label={l.name} />
                    <button onClick={() => remove(l.key)} className="text-xs font-semibold text-muted underline-offset-4 hover:text-danger hover:underline">Remove</button>
                  </div>
                  <p className="tnum mt-1 text-xs text-muted">{fmt(unitPrice(l))} each</p>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Dialog>
  );
}
