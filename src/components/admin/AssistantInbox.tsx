'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useLive } from '@/lib/admin';
import { timeAgo } from '@/lib/format';
import { Icon } from '../Icon';
import { Badge, Button, EmptyState, Skeleton, Textarea, toast } from '../ui';
import { PageHead } from './AdminShell';

type Status = 'AI' | 'NEEDS_HUMAN' | 'HUMAN' | 'CLOSED';
type Role = 'CUSTOMER' | 'ASSISTANT' | 'STAFF' | 'SYSTEM';
interface InboxMessage { id: string; role: Role; content: string; createdAt: string }
interface ConversationSummary {
  id: string; channel: string; status: Status; assignedToId: string | null; orderCode: string | null; handoffReason: string | null;
  createdAt: string; updatedAt: string; assignedTo: { name: string } | null; messages: Pick<InboxMessage, 'role' | 'content' | 'createdAt'>[];
}
interface ConversationDetail extends Omit<ConversationSummary, 'messages'> { messages: InboxMessage[] }

const reasonLabel = (reason: string | null) => reason?.replace(/_/g, ' ') || 'Customer requested a person';

export function AssistantInbox() {
  const qc = useQueryClient();
  const assistantIds = useLive((s) => s.assistantIds);
  const unmarkAssistant = useLive((s) => s.unmarkAssistant);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const transcriptEnd = useRef<HTMLDivElement>(null);
  const queue = useQuery({
    queryKey: ['assistant', 'conversations', 'NEEDS_HUMAN'],
    queryFn: () => api<ConversationSummary[]>('/admin/assistant/conversations?status=NEEDS_HUMAN'),
    refetchInterval: 12_000,
    placeholderData: (previous) => previous,
  });
  const detail = useQuery({
    queryKey: ['assistant', 'conversation', selectedId],
    queryFn: () => api<ConversationDetail>(`/admin/assistant/conversations/${selectedId}`),
    enabled: !!selectedId,
    refetchInterval: selectedId ? 10_000 : false,
  });

  useEffect(() => {
    if (!selectedId && queue.data?.length) setSelectedId(queue.data[0].id);
  }, [queue.data, selectedId]);
  useEffect(() => { transcriptEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [detail.data?.messages.length]);

  const refreshAssistant = () => qc.invalidateQueries({ queryKey: ['assistant'] });
  const takeOver = useMutation({
    mutationFn: (id: string) => api(`/admin/assistant/conversations/${id}/take-over`, { method: 'POST' }),
    onSuccess: (_result, id) => { toast.ok('You took over this conversation'); unmarkAssistant(id); refreshAssistant(); },
    onError: (error) => toast.error((error as ApiError).message || 'Could not take over this conversation'),
  });
  const sendReply = useMutation({
    mutationFn: (value: { id: string; content: string }) => api(`/admin/assistant/conversations/${value.id}/reply`, { method: 'POST', body: { content: value.content } }),
    onSuccess: (_result, value) => { setReply(''); unmarkAssistant(value.id); refreshAssistant(); },
    onError: (error) => toast.error((error as ApiError).message || 'Could not send your reply'),
  });
  const close = useMutation({
    mutationFn: (id: string) => api(`/admin/assistant/conversations/${id}/close`, { method: 'POST' }),
    onSuccess: () => { toast.ok('Conversation closed'); setSelectedId(null); setReply(''); refreshAssistant(); },
    onError: (error) => toast.error((error as ApiError).message || 'Could not close this conversation'),
  });

  const selected = detail.data;
  const submitReply = (event: FormEvent) => {
    event.preventDefault();
    if (!selectedId || !reply.trim()) return;
    sendReply.mutate({ id: selectedId, content: reply.trim() });
  };

  return (
    <>
      <PageHead title="Assistant inbox" sub="Conversations waiting for a person appear here live." actions={(
        <Button variant="outline" onClick={() => refreshAssistant()}><Icon name="rotate" size={17} />Refresh</Button>
      )} />
      <div className="grid min-h-[68vh] gap-5 xl:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.7fr)]">
        <section aria-label="Conversations needing a person" className="overflow-hidden rounded-3xl border border-line/10 bg-surface/80 backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-line/10 px-5 py-4"><div><h2 className="font-display text-2xl">Needs a person</h2><p className="text-xs text-muted">{queue.data?.length ?? 0} waiting</p></div><Badge tone="violet">Live queue</Badge></div>
          {queue.isLoading ? <div className="space-y-3 p-4"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
            : queue.isError ? <div role="alert" className="p-5 text-sm text-danger">Could not load the inbox. Check your connection and refresh.</div>
              : !queue.data?.length ? <EmptyState title="All caught up." body="New customer handoffs will appear here." />
                : <ul className="max-h-[68vh] divide-y divide-line/10 overflow-y-auto">
                  {queue.data.map((conversation) => {
                    const last = conversation.messages[0];
                    const highlighted = assistantIds.includes(conversation.id);
                    const active = selectedId === conversation.id;
                    return <li key={conversation.id}>
                      <button type="button" onClick={() => { setSelectedId(conversation.id); unmarkAssistant(conversation.id); }}
                        className={`w-full p-4 text-left transition-colors ${active ? 'bg-accent/10' : 'hover:bg-line/5'} ${highlighted ? 'newflash border-l-4 border-gold' : 'border-l-4 border-transparent'}`}>
                        <span className="flex items-start justify-between gap-2"><span className="font-bold">{conversation.orderCode ? `Order ${conversation.orderCode}` : 'Customer conversation'}</span><span className="shrink-0 text-[11px] text-muted">{timeAgo(conversation.updatedAt)}</span></span>
                        <span className="mt-1 block text-xs font-semibold capitalize text-flame">{reasonLabel(conversation.handoffReason)}</span>
                        <span className="mt-2 line-clamp-2 block text-sm text-muted">{last?.content || 'Waiting for the first message'}</span>
                      </button>
                    </li>;
                  })}
                </ul>}
        </section>

        <section aria-label="Selected conversation transcript" className="flex min-h-[68vh] flex-col overflow-hidden rounded-3xl border border-line/10 bg-surface/80 backdrop-blur-xl">
          {!selectedId ? <div className="grid flex-1 place-items-center p-8 text-center"><div><span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brass/15 text-brass-ink"><Icon name="chat" size={24} /></span><h2 className="mt-4 font-display text-2xl">Select a conversation</h2><p className="mt-1 text-sm text-muted">The transcript and reply controls will show here.</p></div></div>
            : detail.isLoading ? <div className="space-y-3 p-6"><Skeleton className="h-20 w-2/3" /><Skeleton className="h-20 w-2/3 ml-auto" /><Skeleton className="h-20 w-2/3" /></div>
              : detail.isError || !selected ? <div role="alert" className="grid flex-1 place-items-center p-8 text-sm text-danger">Could not load this conversation. Refresh and try again.</div>
                : <>
                  <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line/10 px-5 py-4">
                    <div><div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-2xl">{selected.orderCode ? `Order ${selected.orderCode}` : 'Customer conversation'}</h2><Badge tone={selected.status === 'NEEDS_HUMAN' ? 'flame' : selected.status === 'HUMAN' ? 'sage' : 'neutral'}>{selected.status.replace(/_/g, ' ')}</Badge></div>
                      <p className="mt-1 text-xs capitalize text-muted">{reasonLabel(selected.handoffReason)}{selected.assignedTo ? ` · assigned to ${selected.assignedTo.name}` : ''}</p></div>
                    <div className="flex flex-wrap gap-2">
                      {selected.status === 'NEEDS_HUMAN' && <Button size="sm" onClick={() => takeOver.mutate(selected.id)} loading={takeOver.isPending}>Take over</Button>}
                      {selected.status !== 'CLOSED' && <Button size="sm" variant="outline" onClick={() => close.mutate(selected.id)} loading={close.isPending}>Close</Button>}
                    </div>
                  </header>
                  <div role="log" aria-label="Conversation transcript" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto p-5">
                    {selected.messages.map((message) => {
                      const customer = message.role === 'CUSTOMER';
                      const staff = message.role === 'STAFF';
                      return <article key={message.id} className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${customer ? 'ml-auto bg-ink text-bg' : 'mr-auto border border-line/10 bg-bg text-ink'}`}>
                        <p className={`mb-1 text-[10px] font-extrabold uppercase tracking-wider ${customer ? 'text-bg/60' : staff ? 'text-sage' : message.role === 'SYSTEM' ? 'text-gold' : 'text-violet'}`}>{customer ? 'Customer' : staff ? 'Staff' : message.role === 'SYSTEM' ? 'Assistant notice' : 'AI assistant'}</p>
                        <p className="whitespace-pre-wrap break-words">{message.content}</p>
                        <time className={`mt-2 block text-[10px] ${customer ? 'text-bg/55' : 'text-muted'}`} dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString()}</time>
                      </article>;
                    })}
                    <div ref={transcriptEnd} />
                  </div>
                  {selected.status === 'CLOSED' ? <p className="border-t border-line/10 p-4 text-center text-sm text-muted">This conversation is closed.</p>
                    : <form onSubmit={submitReply} className="flex items-end gap-3 border-t border-line/10 bg-bg/70 p-4">
                      <label htmlFor="assistant-staff-reply" className="sr-only">Reply to the customer</label>
                      <Textarea id="assistant-staff-reply" value={reply} onChange={(event) => setReply(event.target.value)} maxLength={2000} rows={2} placeholder="Write a reply to the customer…" />
                      <Button type="submit" disabled={!reply.trim()} loading={sendReply.isPending}><Icon name="arrow" size={17} />Reply</Button>
                    </form>}
                </>}
        </section>
      </div>
    </>
  );
}
