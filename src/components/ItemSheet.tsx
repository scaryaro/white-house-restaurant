'use client';
import { useEffect, useMemo, useState } from 'react';
import { useCart, useUI } from '@/lib/cart';
import { useMoney } from '@/lib/hooks';
import { MenuItem } from '@/lib/types';
import { QtyStepper } from './CartDrawer';
import { FoodImage } from './FoodImage';
import { Icon } from './Icon';
import { Badge, Button, Dialog, Textarea, toast } from './ui';

const minOf = (g: MenuItem['optionGroups'][number]) => (g.required ? Math.max(1, g.minSelect) : g.minSelect);

export function ItemSheet({ items }: { items: MenuItem[] }) {
  const id = useUI((s) => s.itemId);
  const openItem = useUI((s) => s.openItem);
  const setCartOpen = useUI((s) => s.setCartOpen);
  const add = useCart((s) => s.add);
  const fmt = useMoney();
  const item = useMemo(() => items.find((i) => i.id === id) ?? null, [items, id]);
  const [sel, setSel] = useState<Record<string, string[]>>({});
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!item) return;
    const init: Record<string, string[]> = {};
    for (const g of item.optionGroups) init[g.id] = g.required && g.maxSelect === 1 && g.choices[0] ? [g.choices[0].id] : [];
    setSel(init); setQty(1); setNote('');
  }, [item]);

  if (!item) return <Dialog open={false} onClose={() => undefined} title="">{null}</Dialog>;

  const picked = item.optionGroups.flatMap((g) => g.choices.filter((c) => sel[g.id]?.includes(c.id)).map((c) => ({ g, c })));
  const unit = item.priceMinor + picked.reduce((s, p) => s + p.c.priceDeltaMinor, 0);
  const problems = item.optionGroups.filter((g) => (sel[g.id]?.length ?? 0) < minOf(g));
  const valid = problems.length === 0 && item.isAvailable;

  const toggle = (g: MenuItem['optionGroups'][number], cid: string) => setSel((s) => {
    const cur = s[g.id] ?? [];
    if (g.maxSelect === 1) return { ...s, [g.id]: [cid] };
    if (cur.includes(cid)) return { ...s, [g.id]: cur.filter((x) => x !== cid) };
    if (cur.length >= g.maxSelect) return s;
    return { ...s, [g.id]: [...cur, cid] };
  });

  const submit = () => {
    add({ itemId: item.id, name: item.name, basePriceMinor: item.priceMinor, imageUrl: item.imageUrl, qty, note: note.trim(),
      choices: picked.map(({ g, c }) => ({ groupId: g.id, groupName: g.name, choiceId: c.id, name: c.name, deltaMinor: c.priceDeltaMinor })) });
    toast.ok(`${qty} × ${item.name} added`);
    openItem(null); setCartOpen(true);
  };

  return (
    <Dialog open={!!id} onClose={() => openItem(null)} title={item.name} variant="bottom" width="max-w-xl"
      footer={
        <div className="flex items-center gap-4">
          <QtyStepper qty={qty} onChange={(n) => setQty(Math.max(1, n))} label={item.name} />
          <Button onClick={submit} disabled={!valid} className="flex-1">{item.isAvailable ? <>Add to order · <span className="tnum">{fmt(unit * qty)}</span></> : 'Sold out'}</Button>
        </div>
      }>
      <FoodImage src={item.imageUrl} name={item.name} className="mb-5 aspect-[16/10] rounded-2xl" sizes="600px" />
      <div className="mb-2 flex flex-wrap gap-2">
        {item.tags.includes('veg') && <Badge tone="accent"><Icon name="leaf" size={12} />Vegetarian</Badge>}
        {item.tags.includes('spicy') && <Badge tone="flame"><Icon name="flame" size={12} />Spicy</Badge>}
        {item.tags.includes('popular') && <Badge tone="gold"><Icon name="star" size={12} />Popular</Badge>}
        {item.tags.includes('chef') && <Badge tone="neutral">Chef’s pick</Badge>}
      </div>
      <p className="text-muted">{item.description}</p>
      <p className="tnum mt-3 font-display text-3xl">{fmt(item.priceMinor)}</p>
      <div className="mt-6 space-y-7">
        {item.optionGroups.map((g) => {
          const min = minOf(g); const count = sel[g.id]?.length ?? 0;
          return (
            <fieldset key={g.id}>
              <legend className="mb-3 flex w-full items-baseline justify-between gap-3">
                <span className="font-bold">{g.name}</span>
                <span className={`text-xs font-bold uppercase tracking-wider ${count < min ? 'text-danger' : 'text-muted'}`}>{min > 0 ? 'Required' : 'Optional'}{g.maxSelect > 1 ? ` · up to ${g.maxSelect}` : ''}</span>
              </legend>
              <div className="space-y-2">
                {g.choices.map((c) => {
                  const on = sel[g.id]?.includes(c.id);
                  const blocked = !on && g.maxSelect > 1 && count >= g.maxSelect;
                  return (
                    <label key={c.id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors ${on ? 'border-ink bg-surface' : 'border-line/15 hover:border-line/40'} ${blocked ? 'cursor-not-allowed opacity-45' : ''}`}>
                      <span className="flex items-center gap-3">
                        <input type={g.maxSelect === 1 ? 'radio' : 'checkbox'} name={g.id} checked={!!on} disabled={blocked} onChange={() => toggle(g, c.id)} className="h-4 w-4 accent-[rgb(var(--accent))]" />
                        <span className="font-semibold">{c.name}</span>
                      </span>
                      {c.priceDeltaMinor !== 0 && <span className="tnum text-sm text-muted">{c.priceDeltaMinor > 0 ? '+' : ''}{fmt(c.priceDeltaMinor)}</span>}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
        <div><label className="label" htmlFor="note">Notes for the kitchen</label><Textarea id="note" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Allergies, less pepper, no onions…" /></div>
      </div>
      {problems.length > 0 && <p role="status" className="mt-5 text-sm font-semibold text-danger">Please choose: {problems.map((p) => p.name).join(', ')}</p>}
    </Dialog>
  );
}
