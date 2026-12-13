'use client';
import { ReactNode, useEffect, useState } from 'react';
import { useTheme } from '@/lib/admin';

export function ThemeRoot({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { useTheme.persist.rehydrate(); setMounted(true); }, []);
  const theme = useTheme((s) => s.theme);
  useEffect(() => { document.documentElement.dataset.theme = theme; document.documentElement.style.background = ''; return () => { delete document.documentElement.dataset.theme; }; }, [theme]);
  return <div data-theme={mounted ? theme : 'dark'} className="relative min-h-[100dvh] bg-bg text-ink">{children}</div>;
}
