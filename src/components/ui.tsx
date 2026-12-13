'use client';
import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { ButtonHTMLAttributes, forwardRef, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { create } from 'zustand';
import { Icon } from './Icon';
import { spring } from '@/lib/motion';

export const cn = clsx;

export function Spinner({ className = '' }: { className?: string }) {
  return <span role="status" aria-label="Loading" className={cn('inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent', className)} />;
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ink' | 'outline' | 'ghost' | 'danger'; size?: 'md' | 'sm'; loading?: boolean };
export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...rest }, ref) {
  return (
    <button ref={ref} disabled={disabled || loading} className={cn('btn', `btn-${variant}`, size === 'sm' && 'btn-sm', className)} {...rest}>
      {loading && <Spinner />}{children}
    </button>
  );
});

export function Field({ label, error, hint, children, htmlFor }: { label: string; error?: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && <p role="alert" className="mt-1.5 text-xs font-semibold text-danger">{error}</p>}
    </div>
  );
}
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function Input({ invalid, className, ...r }, ref) {
  return <input ref={ref} aria-invalid={invalid || undefined} className={cn('input', className)} {...r} />;
});
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(function Textarea({ invalid, className, ...r }, ref) {
  return <textarea ref={ref} aria-invalid={invalid || undefined} className={cn('input min-h-[88px] resize-y', className)} {...r} />;
});
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(function Select({ invalid, className, children, ...r }, ref) {
  return <select ref={ref} aria-invalid={invalid || undefined} className={cn('input appearance-none bg-[length:12px] bg-[right_1rem_center] bg-no-repeat pr-9', className)} style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%23888' stroke-width='1.6'><path d='M1 1l5 5 5-5'/></svg>\")" }} {...r}>{children}</select>;
});

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50', checked ? 'bg-accent' : 'bg-line/30')}>
      <motion.span layout transition={spring} className="absolute top-1 h-5 w-5 rounded-full bg-raised shadow" style={{ left: checked ? 24 : 4 }} />
    </button>
  );
}

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'accent' | 'sage' | 'brass' | 'gold' | 'flame' | 'violet' | 'danger'; className?: string }) {
  const tones = { neutral: 'bg-line/10 text-ink', accent: 'bg-accent/15 text-accent', sage: 'bg-sage/20 text-sage', brass: 'bg-brass/20 text-brass-ink', gold: 'bg-gold/15 text-gold', flame: 'bg-flame/15 text-flame', violet: 'bg-violet/15 text-violet', danger: 'bg-danger/15 text-danger' };
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider', tones[tone], className)}>{children}</span>;
}
export const Skeleton = ({ className = '' }: { className?: string }) => <div className={cn('skeleton', className)} aria-hidden="true" />;

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-3xl border border-dashed border-line/25 px-6 py-14 text-center">
      <div><p className="font-display text-2xl">{title}</p>{body && <p className="mx-auto mt-2 max-w-sm text-muted">{body}</p>}{action && <div className="mt-5">{action}</div>}</div>
    </div>
  );
}

/** Accessible dialog / drawer. variant: modal (centered), right (drawer) or bottom (mobile sheet). */
export function Dialog({ open, onClose, title, children, variant = 'modal', width = 'max-w-lg', footer }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; variant?: 'modal' | 'right' | 'bottom'; width?: string; footer?: ReactNode;
}) {
  const id = useId();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const panel = useRef<HTMLDivElement>(null);
  const last = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    last.current = document.activeElement as HTMLElement;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
      if (e.key === 'Tab' && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),select,textarea,[tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], end = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); end.focus(); }
        else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    setTimeout(() => panel.current?.querySelector<HTMLElement>('[data-autofocus],input,textarea,select,button')?.focus(), 60);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; last.current?.focus?.(); };
  }, [open]);

  const pos = variant === 'right' ? 'items-stretch justify-end' : variant === 'bottom' ? 'items-end justify-center sm:items-center' : 'items-center justify-center p-4';
  const anim = variant === 'right' ? { initial: { x: '100%' }, animate: { x: 0 }, exit: { x: '100%' } }
    : variant === 'bottom' ? { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' } }
    : { initial: { opacity: 0, y: 24, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: 12, scale: 0.98 } };
  const shape = variant === 'right' ? 'h-full rounded-l-[28px]' : variant === 'bottom' ? 'max-h-[92dvh] rounded-t-[28px] sm:rounded-[28px]' : 'max-h-[90dvh] rounded-[28px]';
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={cn('fixed inset-0 z-[80] flex', pos)}>
          <motion.div className="absolute inset-0 bg-bg/75 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div ref={panel} role="dialog" aria-modal="true" aria-labelledby={id} transition={spring} {...anim}
            className={cn('relative flex w-full flex-col overflow-hidden border border-line/15 bg-bg text-ink shadow-2xl', width, shape)}>
            <div className="flex items-center justify-between gap-4 border-b border-line/10 px-6 py-4">
              <h2 id={id} className="font-display text-2xl">{title}</h2>
              <button onClick={onClose} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full hover:bg-line/10"><Icon name="close" /></button>
            </div>
            <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5">{children}</div>
            {footer && <div className="border-t border-line/10 bg-surface px-6 py-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

// ---- toasts ----
interface ToastItem { id: number; title: string; body?: string; tone: 'ok' | 'error' | 'info' | 'order' }
export const useToasts = create<{ items: ToastItem[]; push: (t: Omit<ToastItem, 'id'>) => void; dismiss: (id: number) => void }>((set) => ({
  items: [],
  push: (t) => { const id = Date.now() + Math.random(); set((s) => ({ items: [...s.items.slice(-3), { ...t, id }] })); setTimeout(() => set((s) => ({ items: s.items.filter((x) => x.id !== id) })), t.tone === 'error' ? 6500 : 4200); },
  dismiss: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
}));
export const toast = {
  ok: (title: string, body?: string) => useToasts.getState().push({ title, body, tone: 'ok' }),
  error: (title: string, body?: string) => useToasts.getState().push({ title, body, tone: 'error' }),
  info: (title: string, body?: string) => useToasts.getState().push({ title, body, tone: 'info' }),
  order: (title: string, body?: string) => useToasts.getState().push({ title, body, tone: 'order' }),
};
export function Toaster() {
  const items = useToasts((s) => s.items);
  const dismiss = useToasts((s) => s.dismiss);
  const tone = { ok: 'border-sage', error: 'border-danger', info: 'border-line/30', order: 'border-brass' };
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[120] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite">
      <AnimatePresence initial={false}>
        {items.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, x: 60, scale: 0.95 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 60 }} transition={spring}
            className={cn('pointer-events-auto flex gap-3 rounded-2xl border-l-4 bg-raised p-4 text-ink shadow-soft', tone[t.tone])} role={t.tone === 'error' ? 'alert' : 'status'}>
            <div className="min-w-0 flex-1"><p className="font-bold">{t.title}</p>{t.body && <p className="mt-0.5 text-sm text-muted">{t.body}</p>}</div>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-muted hover:text-ink"><Icon name="close" size={16} /></button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
