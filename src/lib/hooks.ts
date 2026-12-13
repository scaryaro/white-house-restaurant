'use client';
import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { api } from './api';
import { money } from './format';
import { Category, Settings } from './types';

export const FALLBACK_SETTINGS: Settings = {
  bank: { bankName: '', accountNumber: '', accountName: 'White House', note: '' },
  store: { isOpen: true, currency: 'NGN', locale: 'en-NG', timezone: 'Africa/Lagos', announcement: { enabled: false, text: '' }, phone: '', whatsapp: '', email: '', address: '', prepMinutes: 35 },
  delivery: { deliveryEnabled: true, pickupEnabled: true, baseFeeMinor: 150000, freeAboveMinor: null, minOrderMinor: 0, zones: [] },
  hours: Object.fromEntries(['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].map((d) => [d, { closed: false, open: '10:00', close: '22:00' }])) as Settings['hours'],
  brand: { tagline: 'A table, a house, a welcome.', logoImage: '', heroImage: '', aboutImage: '' },
  assistant: { enabled: true, name: 'White House Assistant', tone: 'Warm, helpful, concise, and respectful.', afterHoursMessage: 'We are currently closed.' },
  isOpenNow: true,
};

export function useSettings(initial?: Settings | null) {
  return useQuery({
    queryKey: ['settings'], queryFn: () => api<Settings>('/settings'), staleTime: 30_000, refetchOnWindowFocus: true,
    initialData: initial ?? undefined, placeholderData: FALLBACK_SETTINGS,
  });
}
export function useMenu(initial?: Category[] | null) {
  return useQuery({ queryKey: ['menu'], queryFn: () => api<Category[]>('/menu'), staleTime: 20_000, refetchOnWindowFocus: true, initialData: initial ?? undefined });
}
export function useMoney() {
  const { data } = useSettings();
  const cur = data?.store.currency ?? 'NGN', loc = data?.store.locale ?? 'en-NG';
  return useCallback((minor: number) => money(minor, cur, loc), [cur, loc]);
}

/** Opening hours for "today" in the store's time zone. */
export function todayHours(s: Settings) {
  const day = new Intl.DateTimeFormat('en-US', { timeZone: s.store.timezone, weekday: 'short' }).format(new Date()).toLowerCase().slice(0, 3) as keyof Settings['hours'];
  return { day, hours: s.hours[day] };
}
