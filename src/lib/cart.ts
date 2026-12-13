'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useEffect, useState } from 'react';

export interface CartChoice { groupId: string; groupName: string; choiceId: string; name: string; deltaMinor: number }
export interface CartLine {
  key: string; itemId: string; name: string; basePriceMinor: number; imageUrl: string | null;
  choices: CartChoice[]; qty: number; note: string;
}
export const unitPrice = (l: CartLine) => l.basePriceMinor + l.choices.reduce((s, c) => s + c.deltaMinor, 0);
export const lineTotal = (l: CartLine) => unitPrice(l) * l.qty;
export const lineKey = (itemId: string, choiceIds: string[], note: string) => [itemId, [...choiceIds].sort().join('+'), note.trim().toLowerCase()].join('|');

interface CartState {
  lines: CartLine[];
  add: (l: Omit<CartLine, 'key'>) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}
export const useCart = create<CartState>()(persist((set) => ({
  lines: [],
  add: (l) => set((s) => {
    const key = lineKey(l.itemId, l.choices.map((c) => c.choiceId), l.note);
    const found = s.lines.find((x) => x.key === key);
    return { lines: found ? s.lines.map((x) => (x.key === key ? { ...x, qty: Math.min(50, x.qty + l.qty) } : x)) : [...s.lines, { ...l, key }] };
  }),
  setQty: (key, qty) => set((s) => ({ lines: qty <= 0 ? s.lines.filter((x) => x.key !== key) : s.lines.map((x) => (x.key === key ? { ...x, qty: Math.min(50, qty) } : x)) })),
  remove: (key) => set((s) => ({ lines: s.lines.filter((x) => x.key !== key) })),
  clear: () => set({ lines: [] }),
}), { name: 'wh-cart-v1' }));

export const cartSubtotal = (lines: CartLine[]) => lines.reduce((s, l) => s + lineTotal(l), 0);
export const cartCount = (lines: CartLine[]) => lines.reduce((s, l) => s + l.qty, 0);

interface UIState { cartOpen: boolean; setCartOpen: (v: boolean) => void; itemId: string | null; openItem: (id: string | null) => void }
export const useUI = create<UIState>((set) => ({ cartOpen: false, setCartOpen: (cartOpen) => set({ cartOpen }), itemId: null, openItem: (itemId) => set({ itemId }) }));

/** Avoids SSR/CSR mismatch for values that come from localStorage. */
export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}

interface Draft { name: string; phone: string; fulfillment: 'DELIVERY' | 'PICKUP'; address: string; landmark: string; zone: string; notes: string; set: (p: Partial<Omit<Draft, 'set'>>) => void }
export const useDraft = create<Draft>()(persist((set) => ({
  name: '', phone: '', fulfillment: 'DELIVERY', address: '', landmark: '', zone: '', notes: '', set: (p) => set(p),
}), { name: 'wh-checkout-draft-v1' }));
