'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Icon } from './Icon';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

function isStandalone() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true;
}

function isIos() {
  if (typeof window === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent) && !(window as any).MSStream;
}

export function InstallPrompt() {
  const [evt, setEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (isStandalone()) { setInstalled(true); return; }
    setIos(isIos());
    setDismissed(sessionStorage.getItem('wh-install-dismissed-session') === '1');
    setReady(true);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setEvt(null);
      try { localStorage.setItem('wh-installed', '1'); } catch {}
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    // Re-check standalone (some browsers update after install)
    const mq = window.matchMedia('(display-mode: standalone)');
    const onChange = () => { if (mq.matches) setInstalled(true); };
    mq.addEventListener?.('change', onChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      mq.removeEventListener?.('change', onChange);
    };
  }, []);

  const dismiss = () => {
    try { sessionStorage.setItem('wh-install-dismissed-session', '1'); } catch {}
    setDismissed(true);
  };

  const install = async () => {
    if (!evt) return;
    await evt.prompt();
    try {
      const choice = await evt.userChoice;
      if (choice.outcome === 'accepted') { setInstalled(true); setEvt(null); return; }
    } catch {}
    dismiss();
  };

  // Always display when not installed (unless dismissed for this session).
  const show = ready && !installed && !dismissed;
  const canInstall = !!evt;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          className="install-prompt fixed inset-x-2 bottom-2 z-[65] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-line/15 bg-surface p-3.5 text-ink shadow-2xl sm:inset-x-3 sm:bottom-3 sm:p-4"
          role="region"
          aria-label="Install app"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-ink"><Icon name="download" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Install White House</p>
            <p className="mt-0.5 text-xs text-muted">
              {canInstall
                ? 'Add it to your home screen for one-tap ordering.'
                : ios
                  ? 'Tap Share, then “Add to Home Screen”.'
                  : 'Use your browser menu and choose “Install app” or “Add to Home screen”.'}
            </p>
          </div>
          {canInstall && <button onClick={install} className="btn btn-sm btn-primary shrink-0">Install</button>}
          <button onClick={dismiss} aria-label="Dismiss install prompt" className="shrink-0 p-1 opacity-70 hover:opacity-100"><Icon name="close" size={18} /></button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
