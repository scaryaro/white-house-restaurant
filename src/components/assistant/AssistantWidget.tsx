'use client';

import { motion } from 'framer-motion';
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useReduced } from '@/lib/motion';
import { Settings } from '@/lib/types';
import { useVoiceCallStore } from '@/lib/voice-call';
import { Icon } from '../Icon';
import { SupportLinks } from '../SupportLinks';
import { Dialog, Textarea } from '../ui';
import { AssistantApiError, ChatHistory, ChatRole, ChatSession, createChatSession, getChatHistory, streamChatReply } from './api';

const STORAGE_KEY = 'wh-assistant-session-v1';
const QUICK_REPLIES = ['Track my order', 'Delivery fees', "What's popular?", 'How do I pay?'];
type ChatMessage = { id: string; role: ChatRole; content: string; pending?: boolean };

function isSession(value: unknown): value is ChatSession {
  return !!value && typeof value === 'object' && typeof (value as ChatSession).id === 'string' && typeof (value as ChatSession).token === 'string';
}

function asMessages(history: ChatHistory): ChatMessage[] {
  return history.messages.map((message) => ({ id: message.id, role: message.role, content: message.content }));
}

export function AssistantWidget({ settings }: { settings: Settings }) {
  const pathname = usePathname();
  const reduced = useReduced();
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<ChatHistory['status']>('AI');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [draft, setDraft] = useState('');
  const [trackFormOpen, setTrackFormOpen] = useState(false);
  const [orderCode, setOrderCode] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentStep, setPaymentStep] = useState(false);
  const [triggerOverlapsControl, setTriggerOverlapsControl] = useState(false);
  const voicePhase = useVoiceCallStore((state) => state.phase);
  const startCustomerCall = useVoiceCallStore((state) => state.startCustomerCall);
  const endRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const update = () => setPaymentStep(document.documentElement.dataset.checkoutPaymentStep === 'true');
    update();
    window.addEventListener('wh-assistant-visibility-change', update);
    return () => window.removeEventListener('wh-assistant-visibility-change', update);
  }, []);

  useEffect(() => {
    if (!open || session) return;
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setLoadError('');

    const restoreOrCreate = async () => {
      let stored: ChatSession | null = null;
      try {
        const value = localStorage.getItem(STORAGE_KEY);
        if (value) {
          const parsed: unknown = JSON.parse(value);
          if (isSession(parsed)) stored = parsed;
        }
      } catch { localStorage.removeItem(STORAGE_KEY); }

      if (stored) {
        try {
          const history = await getChatHistory(stored, controller.signal);
          if (!active) return;
          setSession(stored);
          setMessages(asMessages(history));
          setStatus(history.status);
          return;
        } catch (error) {
          if (controller.signal.aborted) return;
          if (!(error instanceof AssistantApiError) || ![401, 404].includes(error.status)) throw error;
          localStorage.removeItem(STORAGE_KEY);
        }
      }

      const created = await createChatSession(controller.signal);
      if (!active) return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(created));
      setSession(created);
      setMessages([]);
      setStatus('AI');
    };

    void restoreOrCreate().catch(() => {
      if (active && !controller.signal.aborted) setLoadError('Chat is unavailable right now. You can still reach our team below.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; controller.abort(); };
  }, [open, session, retryKey]);

  useEffect(() => {
    if (paymentStep) setOpen(false);
  }, [paymentStep]);

  useEffect(() => {
    const updateTriggerVisibility = () => {
      const trigger = triggerRef.current;
      if (!trigger || open || paymentStep || pathname.startsWith('/admin')) {
        setTriggerOverlapsControl(false);
        return;
      }
      const triggerRect = trigger.getBoundingClientRect();
      const overlaps = [...document.querySelectorAll<HTMLElement>('input:not([type="hidden"]), textarea, select, button, a[href]')]
        .filter((element) => element !== trigger && !element.closest('[role="dialog"]'))
        .some((element) => {
          const style = getComputedStyle(element);
          if (style.display === 'none' || style.visibility === 'hidden') return false;
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0
            && rect.left < triggerRect.right && rect.right > triggerRect.left
            && rect.top < triggerRect.bottom && rect.bottom > triggerRect.top;
        });
      setTriggerOverlapsControl(overlaps);
    };
    updateTriggerVisibility();
    window.addEventListener('scroll', updateTriggerVisibility, { capture: true, passive: true });
    window.addEventListener('resize', updateTriggerVisibility);
    const observer = new ResizeObserver(updateTriggerVisibility);
    observer.observe(document.documentElement);
    return () => {
      window.removeEventListener('scroll', updateTriggerVisibility, true);
      window.removeEventListener('resize', updateTriggerVisibility);
      observer.disconnect();
    };
  }, [open, paymentStep, pathname]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'end' });
  }, [messages, sending, trackFormOpen, reduced]);

  const sendMessage = async (content: string, visibleText = content) => {
    const text = content.trim();
    if (!text || !session || sending) return;
    const pendingId = `pending-${Date.now()}`;
    setMessages((current) => [...current,
      { id: `customer-${pendingId}`, role: 'CUSTOMER', content: visibleText },
      { id: pendingId, role: 'ASSISTANT', content: '', pending: true },
    ]);
    setSending(true);
    try {
      const result = await streamChatReply(session, text, (chunk) => {
        setMessages((current) => current.map((message) => message.id === pendingId ? { ...message, content: message.content + chunk } : message));
      });
      if (result.status) setStatus(result.status);
      setMessages((current) => current.map((message) => message.id === pendingId ? { ...message, pending: false } : message));
    } catch {
      setMessages((current) => current.map((message) => message.id === pendingId
        ? { ...message, pending: false, content: message.content || 'Sorry, chat could not connect just now. Please try again or contact our team.' }
        : message));
    } finally { setSending(false); }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content) return;
    if (/\b(?:track|order status|where is my order|where's my order|where did my order|check my order|update on my order|status of my order)\b|\b(?:my order|order)\b.{0,30}\b(?:status|track|update|progress|where|arriv|delivery)\b/i.test(content)) {
      setTrackFormOpen(true);
      setDraft('');
      return;
    }
    setDraft('');
    void sendMessage(content);
  };

  const onComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  const onTrackSubmit = (event: FormEvent) => {
    event.preventDefault();
    const code = orderCode.trim().toUpperCase();
    const number = phone.trim();
    if (!code || !number) return;
    setTrackFormOpen(false);
    setOrderCode('');
    setPhone('');
    void sendMessage(`Please track my order. Order code: ${code}; phone number: ${number}.`, `Track my order · ${code}`);
  };

  const onTalkToPerson = () => { void sendMessage('Please let me talk to a person.', 'Talk to a person'); };
  const hidden = pathname.startsWith('/admin') || paymentStep;
  if (hidden) return null;

  const typing = sending && messages[messages.length - 1]?.role === 'ASSISTANT' && !messages[messages.length - 1]?.content;
  return (
    <>
      <motion.button type="button" aria-label="Ask the House — open AI assistant chat" onClick={() => setOpen(true)}
        ref={triggerRef} aria-hidden={triggerOverlapsControl || undefined} tabIndex={triggerOverlapsControl ? -1 : 0}
        initial={reduced ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={reduced ? { duration: 0 } : { delay: 0.3 }}
        className={`assistant-fab fixed bottom-5 right-5 z-[70] inline-flex min-h-14 items-center gap-2.5 rounded-full border border-violet/70 bg-violet px-5 py-3 text-violet-ink shadow-xl shadow-violet/30 transition-opacity transition-transform hover:-translate-y-0.5 focus-visible:outline-offset-4 ${triggerOverlapsControl ? 'invisible pointer-events-none' : 'visible'}`}>
        <Icon name="chat" size={20} /><span className="text-sm font-bold">Ask the House</span>
        <span className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full border-2 border-bg bg-gold" aria-hidden="true" />
      </motion.button>

      <Dialog open={open} onClose={() => setOpen(false)} title="Chat with White House" variant="bottom" width="max-w-xl"
        footer={(
          <div className="space-y-3">
            <button type="button" onClick={() => { if (session) void startCustomerCall(session); }} disabled={loading || !session || voicePhase !== 'idle'}
              className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-accent/35 bg-accent/10 px-4 text-left transition-colors hover:bg-accent/15 disabled:opacity-50">
              <span className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-accent text-accent-ink"><Icon name="phone" size={18} /></span><span><span className="block font-bold text-ink">{voicePhase === 'idle' ? 'Call White House' : 'Call in progress'}</span><span className="block text-xs text-muted">Speak with a team member on this website</span></span></span>
              <Icon name="arrow" size={18} className="shrink-0 text-accent" />
            </button>
            <button type="button" onClick={onTalkToPerson} disabled={sending || loading || !session}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-accent/35 px-4 text-sm font-bold text-accent transition-colors hover:bg-accent/10 disabled:opacity-50">
              <Icon name="users" size={17} />Talk to a person
            </button>
            <form onSubmit={onSubmit} className="flex items-end gap-2">
              <label htmlFor="assistant-message" className="sr-only">Message the AI assistant</label>
              <Textarea id="assistant-message" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onComposerKeyDown}
                maxLength={600} rows={2} disabled={loading || sending || !session} placeholder="Ask about the menu, delivery, or payment…"
                className="!min-h-[48px] flex-1 !rounded-2xl !py-3" />
              <button type="submit" aria-label="Send message" disabled={!draft.trim() || loading || sending || !session}
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink text-bg transition-transform hover:scale-105 disabled:opacity-40">
                {sending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-bg border-t-transparent" aria-hidden="true" /> : <Icon name="arrow" size={20} />}
              </button>
            </form>
            <SupportLinks settings={settings} heading="Other ways to reach us" headingClassName="text-xs font-semibold text-muted" showPhone={false} className="text-xs text-muted" />
          </div>
        )}>
        <div className="space-y-4 pb-2">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-violet/25 bg-violet/10 px-4 py-3">
            <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-violet text-violet-ink"><Icon name="spark" size={17} /></span>
              <div><p className="text-sm font-bold">White House</p><p className="text-xs text-muted">{status === 'HUMAN' ? 'A person is handling this chat' : status === 'NEEDS_HUMAN' ? 'Our team has been notified' : 'Here to help with your visit'}</p></div>
            </div>
            <span className="rounded-full border border-violet/30 bg-bg px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-violet">AI assistant</span>
          </div>

          {loading && <div className="flex items-center gap-3 rounded-2xl bg-surface p-4 text-sm text-muted"><span className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" aria-hidden="true" />Restoring your chat…</div>}
          {loadError && <div role="alert" className="rounded-2xl bg-danger/10 p-4 text-sm text-danger"><p>{loadError}</p><button type="button" onClick={() => setRetryKey((value) => value + 1)} className="mt-2 font-bold underline underline-offset-4">Try again</button></div>}

          <div role="log" aria-label="Conversation messages" aria-live="polite" aria-relevant="additions text" className="space-y-3">
            {messages.map((message) => {
              if (message.pending && !message.content) return null;
              const customer = message.role === 'CUSTOMER';
              const staff = message.role === 'STAFF';
              return (
                <article key={message.id} className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${customer ? 'ml-auto bg-ink text-bg' : 'mr-auto border border-line/10 bg-surface text-ink'}`}>
                  <p className={`mb-1 text-[10px] font-extrabold uppercase tracking-wider ${customer ? 'text-bg/60' : staff ? 'text-sage' : 'text-violet'}`}>{customer ? 'You' : staff ? 'White House team' : 'AI assistant'}</p>
                  <p className="whitespace-pre-wrap break-words">{message.content}</p>
                  {message.pending && <span className="ml-1 inline-block h-2 w-2 animate-pulse rounded-full bg-gold" aria-label="Reply streaming" />}
                </article>
              );
            })}
          </div>

          {typing && <div className="mr-auto flex items-center gap-1.5 rounded-2xl border border-line/10 bg-surface px-4 py-3" role="status" aria-label="AI assistant is typing">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:-.2s]" /><span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:-.1s]" /><span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" />
          </div>}

          {trackFormOpen && <form onSubmit={onTrackSubmit} className="rounded-2xl border border-brass/35 bg-brass/10 p-4" aria-label="Track an order form">
            <p className="mb-3 font-display text-xl">Let’s find your order</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label htmlFor="assistant-order-code" className="label">Order code</label><input id="assistant-order-code" value={orderCode} onChange={(event) => setOrderCode(event.target.value)} maxLength={30} autoComplete="off" placeholder="WH-XXXXX" className="input" required /></div>
              <div><label htmlFor="assistant-order-phone" className="label">Phone number</label><input id="assistant-order-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={30} placeholder="Phone used at checkout" className="input" required /></div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted">Both details are needed to protect your order.</p><div className="flex gap-2"><button type="button" onClick={() => setTrackFormOpen(false)} className="btn btn-ghost btn-sm">Cancel</button><button type="submit" disabled={sending || loading || !session} className="btn btn-primary btn-sm">Track order</button></div></div>
          </form>}

          {messages.length === 0 && !loading && !loadError && (
            <div className="space-y-3">
              <p className="px-1 text-sm leading-relaxed text-muted">Ask about dishes, opening hours, delivery fees, or how payment works. I can also look up your order after you verify it.</p>
              <div className="flex flex-wrap gap-2" aria-label="Suggested questions">
                {QUICK_REPLIES.map((reply) => <button key={reply} type="button" onClick={() => reply === 'Track my order' ? setTrackFormOpen(true) : void sendMessage(reply)} disabled={sending || !session}
                  className="rounded-full border border-line/20 bg-bg px-3.5 py-2 text-xs font-bold transition-colors hover:border-violet hover:bg-violet/10 disabled:opacity-50">{reply}</button>)}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </Dialog>
    </>
  );
}
