'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { ReactNode, useEffect, useState } from 'react';
import { useMotionPref, useReduced } from '@/lib/motion';
import { Toaster } from './ui';
import { VoiceCallLayer } from './VoiceCallLayer';

function MotionFlag({ children }: { children: ReactNode }) {
  const reduced = useReduced();
  useEffect(() => { document.documentElement.dataset.reduceMotion = String(reduced); }, [reduced]);
  useEffect(() => { useMotionPref.persist.rehydrate(); }, []);
  return <MotionConfig reducedMotion={reduced ? 'always' : 'user'}>{children}</MotionConfig>;
}

export function Providers({ children }: { children: ReactNode }) {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } }));
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    // Register in production always. In dev, register only when explicitly enabled so
    // local preview can verify install/offline behavior without breaking HMR by default.
    const enableDevSw = process.env.NEXT_PUBLIC_ENABLE_SW === '1';
    // The SW exists for the customer app (offline menu, install). Registering it on /admin/login
    // starts an install that fetches pages in parallel with the sign-in request, so skip admin.
    const adminArea = window.location.pathname.startsWith('/admin');
    if (!adminArea && (process.env.NODE_ENV === 'production' || enableDevSw)) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);
  return (
    <QueryClientProvider client={qc}>
      <MotionFlag>{children}<Toaster /><VoiceCallLayer /></MotionFlag>
    </QueryClientProvider>
  );
}
