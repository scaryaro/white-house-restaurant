'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { can, STATUS_TONE, useMe } from '@/lib/admin';
import { dateTime, STATUS_LABEL } from '@/lib/format';
import { useMoney } from '@/lib/hooks';
import { OrderDetail, OrderStatus } from '@/lib/types';
import { Icon } from '../Icon';
import { Badge, Button, Dialog, Skeleton, Textarea, toast } from '../ui';
import { ProofViewer } from './ProofViewer';

export const NEXT_STATUS: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  CONFIRMED: { to: 'PREPARING', label: 'Start preparing' }, PREPARING: { to: 'READY', label: 'Mark ready' }, READY: { to: 'COMPLETED', label: 'Complete order' },
};

export function OrderDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const qc = useQueryClient();
  const fmt = useMoney();
  const me = useMe().data;
  const { data: o, isLoading } = useQuery({ queryKey: ['order', id], queryFn: () => api<OrderDetail>(`/admin/orders/${id}`), enabled: !!id, refetchInterval: 4 * 60_000 });
  const [rejecting, setRejecting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reviewingCancellation, setReviewingCancellation] = useState(false);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  useEffect(() => { setRejecting(false); setCancelling(false); setReviewingCancellation(false); setReason(''); }, [id]);
  useEffect(() => { if (o) setNotes(o.internalNotes ?? ''); }, [o?.id, o?.internalNotes]); // eslint-disable-line react-hooks/exhaustive-deps

  const done = (d: OrderDetail, msg: string) => { qc.setQueryData(['order', id], d); qc.invalidateQueries({ queryKey: ['orders'] }); qc.invalidateQueries({ queryKey: ['overview'] }); toast.ok(msg); setRejecting(false); setCancelling(false); setReviewingCancellation(false); setReason(''); };
  const fail = (e: unknown) => toast.error((e as ApiError).message);
  const approve = useMutation({ mutationFn: () => api<OrderDetail>(`/admin/orders/${id}/payment/approve`, { method: 'POST' }), onSuccess: (d) => done(d, 'Payment approved. Customer notified live.'), onError: fail });
  const reject = useMutation({ mutationFn: () => api<OrderDetail>(`/admin/orders/${id}/payment/reject`, { method: 'POST', body: { reason } }), onSuccess: (d) => done(d, 'Payment rejected'), onError: fail });
  const move = useMutation({ mutationFn: (v: { status: OrderStatus; reason?: string }) => api<OrderDetail>(`/admin/orders/${id}/status`, { method: 'PATCH', body: v }), onSuccess: (d) => done(d, `Order is now ${STATUS_LABEL[d.status].toLowerCase()}`), onError: fail });
  const resolveCancellation = useMutation({
    mutationFn: (v: { approved: boolean; reason?: string }) => api<OrderDetail>(`/admin/orders/${id}/cancellation/resolve`, { method: 'POST', body: v }),
    onSuccess: (d, v) => done(d, v.approved ? 'Cancellation approved. Check whether a manual refund is due.' : 'Cancellation request declined'),
    onError: fail,
  });
  const saveNotes = useMutation({ mutationFn: () => api<OrderDetail>(`/admin/orders/${id}/notes`, { method: 'PATCH', body: { internalNotes: notes } }), onSuccess: (d) => done(d, 'Notes saved'), onError: fail });

  const next = o ? NEXT_STATUS[o.status] : undefined;
  const canPay = can.payments(me?.role);
  const open = !!id;
  return (
    <>
      <Dialog open={open} onClose={onClose} title={o ? `Order ${o.code}` : 'Order'} variant="right" width="max-w-2xl"
        footer={o && (
          <div className="space-y-3">
            {rejecting && (<div className="space-y-2"><Textarea autoFocus aria-label="Reason for rejection" placeholder="Tell the customer why (shown on their tracking page)" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
              <div className="flex gap-2"><Button variant="danger" loading={reject.isPending} disabled={reason.trim().length < 3} onClick={() => reject.mutate()}>Reject payment</Button><Button variant="ghost" onClick={() => setRejecting(false)}>Back</Button></div></div>)}
            {cancelling && (<div className="space-y-2"><Textarea autoFocus aria-label="Reason for cancelling" placeholder="Reason (optional, shown to the customer)" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
              <div className="flex gap-2"><Button variant="danger" loading={move.isPending} onClick={() => move.mutate({ status: 'CANCELLED', reason: reason || undefined })}>Cancel order</Button><Button variant="ghost" onClick={() => setCancelling(false)}>Back</Button></div></div>)}
            {reviewingCancellation && (<div className="space-y-2"><p className="text-sm text-muted">Explain why the order will continue. The response is shown to the customer.</p><Textarea autoFocus aria-label="Reason for declining cancellation request" placeholder="Reason for declining" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
              <div className="flex gap-2"><Button variant="danger" loading={resolveCancellation.isPending} disabled={reason.trim().length < 3} onClick={() => resolveCancellation.mutate({ approved: false, reason: reason.trim() })}>Decline request</Button><Button variant="ghost" onClick={() => { setReviewingCancellation(false); setReason(''); }}>Back</Button></div></div>)}
            {!rejecting && !cancelling && !reviewingCancellation && (
              <div className="flex flex-wrap gap-2">
                {o.status === 'AWAITING_VERIFICATION' && canPay && <><Button loading={approve.isPending} onClick={() => approve.mutate()}><Icon name="check" size={18} />Approve payment</Button><Button variant="outline" onClick={() => setRejecting(true)}>Reject…</Button></>}
                {o.status === 'CANCELLATION_REQUESTED' && canPay && <>
                  <Button variant="danger" loading={resolveCancellation.isPending} onClick={() => resolveCancellation.mutate({ approved: true })}>Approve cancellation</Button>
                  <Button variant="outline" onClick={() => setReviewingCancellation(true)}>Decline request…</Button>
                </>}
                {next && <Button loading={move.isPending} onClick={() => move.mutate({ status: next.to })}>{next.label}<Icon name="arrow" size={18} /></Button>}
                {canPay && !['COMPLETED', 'CANCELLED', 'CANCELLATION_REQUESTED'].includes(o.status) && <Button variant="ghost" className="text-danger" onClick={() => setCancelling(true)}>Cancel order</Button>}
                <Button variant="ghost" className="ml-auto" onClick={() => window.print()}><Icon name="receipt" size={18} />Print ticket</Button>
              </div>)}
          </div>
        )}>
        {isLoading || !o ? <div className="space-y-4"><Skeleton className="h-8 w-1/2" /><Skeleton className="h-72" /><Skeleton className="h-40" /></div> : (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center gap-3"><Badge tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge><span className="text-sm text-muted">{dateTime(o.createdAt)}</span>{o.scheduledFor && <Badge tone="gold"><Icon name="clock" size={12} />Scheduled {dateTime(o.scheduledFor)}</Badge>}</div>
            {o.rejectionReason && <p className="rounded-xl bg-danger/10 p-3 text-sm"><b>Reason:</b> {o.rejectionReason}</p>}
            {o.status === 'CANCELLATION_REQUESTED' && <p className="rounded-xl bg-gold/10 p-3 text-sm">The customer may already have transferred money. If approving, verify the bank transfer and arrange any refund manually.</p>}
            {o.duplicates.length > 0 && <div role="alert" className="flex gap-3 rounded-2xl border border-danger/40 bg-danger/10 p-4 text-sm"><Icon name="alert" className="shrink-0 text-danger" /><p><b>This exact receipt image was also used on {o.duplicates.map((d) => d.code).join(', ')}.</b> Check the transaction details before approving.</p></div>}
            <section aria-label="Payment proof"><h3 className="mb-3 font-display text-2xl">Proof of transfer</h3>
              <p className="mb-3 rounded-xl bg-gold/10 p-3 text-sm">Expected amount: <b className="tnum">{fmt(o.totalMinor)}</b>. Match it against the receipt and your bank account before approving.</p>
              <ProofViewer proofs={o.proofs} /></section>
            <section><h3 className="mb-3 font-display text-2xl">Items</h3>
              <ul className="divide-y divide-line/10">{o.items.map((i) => (<li key={i.id} className="flex justify-between gap-4 py-3"><div><p className="font-bold">{i.quantity} × {i.itemName}</p>{i.selectedOptions.length > 0 && <p className="text-xs text-muted">{i.selectedOptions.map((s) => s.name).join(' · ')}</p>}{i.note && <p className="text-xs italic text-muted">“{i.note}”</p>}</div><p className="tnum font-bold">{fmt(i.lineTotalMinor)}</p></li>))}</ul>
              <dl className="tnum mt-3 space-y-1 text-sm"><div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{fmt(o.subtotalMinor)}</dd></div><div className="flex justify-between"><dt className="text-muted">Delivery{o.deliveryZone ? ` (${o.deliveryZone})` : ''}</dt><dd>{fmt(o.deliveryFeeMinor)}</dd></div><div className="flex justify-between border-t border-line/10 pt-2 text-lg font-bold"><dt>Total</dt><dd>{fmt(o.totalMinor)}</dd></div></dl></section>
            <section><h3 className="mb-3 font-display text-2xl">Customer</h3>
              <dl className="grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-muted">Name</dt><dd className="font-semibold">{o.customerName}</dd></div><div><dt className="text-muted">Phone</dt><dd className="font-semibold"><a className="underline" href={`tel:${o.phone}`}>{o.phone}</a></dd></div>
                <div><dt className="text-muted">Fulfilment</dt><dd className="font-semibold">{o.fulfillment === 'DELIVERY' ? 'Delivery' : 'Pickup'}</dd></div>
                {o.address && <div><dt className="text-muted">Address</dt><dd className="font-semibold">{o.address}{o.landmark ? ` (near ${o.landmark})` : ''}</dd></div>}
                <div><dt className="text-muted">WhatsApp updates</dt><dd className="font-semibold">{o.whatsappUpdates ? 'Customer opted in' : 'Not opted in'}</dd></div>
                {o.notes && <div className="sm:col-span-2"><dt className="text-muted">Customer notes</dt><dd className="font-semibold">{o.notes}</dd></div>}</dl></section>
            <section><h3 className="mb-3 font-display text-2xl">Timeline</h3>
              <ol className="space-y-3 border-l border-line/20 pl-5">{o.events.filter((e) => e.type !== 'NOTE').map((e) => (<li key={e.id} className="relative text-sm"><span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-brass" /><b>{e.meta?.status ? STATUS_LABEL[e.meta.status] : e.type === 'PROOF_UPLOADED' ? 'Proof uploaded' : e.type}</b>{e.actor && <span className="text-muted"> · {e.actor}</span>}<span className="tnum block text-xs text-muted">{dateTime(e.createdAt)}{e.meta?.reason ? ` · ${e.meta.reason}` : ''}</span></li>))}</ol></section>
            <section><h3 className="mb-3 font-display text-2xl">Internal notes</h3><Textarea aria-label="Internal notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Only staff can see this" maxLength={1000} />
              <Button variant="outline" size="sm" className="mt-2" loading={saveNotes.isPending} disabled={notes === (o.internalNotes ?? '')} onClick={() => saveNotes.mutate()}>Save notes</Button></section>
          </div>
        )}
      </Dialog>
      {o && open && (
        <div id="print-area" className="print-only">
          <p style={{ textAlign: 'center', fontWeight: 700, fontSize: 16 }}>WHITE HOUSE</p>
          <p style={{ textAlign: 'center' }}>KITCHEN TICKET</p><hr />
          <p><b>{o.code}</b> · {o.fulfillment}</p><p>{dateTime(o.createdAt)}</p>
          {o.scheduledFor && <p>FOR: {dateTime(o.scheduledFor)}</p>}<hr />
          {o.items.map((i) => (<div key={i.id} style={{ marginBottom: 6 }}><b>{i.quantity} x {i.itemName}</b>{i.selectedOptions.map((s, k) => <div key={k}>&nbsp;&nbsp;+ {s.name}</div>)}{i.note && <div>&nbsp;&nbsp;NOTE: {i.note}</div>}</div>))}
          <hr /><p>{o.customerName} · {o.phone}</p>{o.address && <p>{o.address}</p>}{o.notes && <p>NOTE: {o.notes}</p>}<hr /><p><b>TOTAL {fmt(o.totalMinor)}</b></p>
        </div>
      )}
    </>
  );
}
