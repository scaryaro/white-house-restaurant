'use client';
import { motion, useMotionValue } from 'framer-motion';
import { useState } from 'react';
import { OrderDetail } from '@/lib/types';
import { dateTime } from '@/lib/format';
import { Icon } from '../Icon';
import { Badge } from '../ui';

type Proof = OrderDetail['proofs'][number];

export function ProofViewer({ proofs }: { proofs: Proof[] }) {
  const [idx, setIdx] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const x = useMotionValue(0), y = useMotionValue(0);
  const p = proofs[idx];
  if (!p) return <p className="rounded-2xl border border-dashed border-line/25 p-6 text-center text-muted">No proof uploaded.</p>;
  const pdf = p.mimeType === 'application/pdf';
  const reset = () => { setZoom(1); setRot(0); x.set(0); y.set(0); };
  const tone = p.status === 'APPROVED' ? 'sage' : p.status === 'REJECTED' ? 'danger' : 'gold';
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2"><Badge tone={tone}>{p.status.toLowerCase()}</Badge><span className="tnum text-xs text-muted">{dateTime(p.createdAt)} · {(p.size / 1024).toFixed(0)} KB</span></div>
        <div className="flex gap-1" role="toolbar" aria-label="Proof controls">
          {!pdf && <>
            <button className="btn btn-ghost btn-sm !px-2.5" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(5, z + 0.5))}><Icon name="zoomIn" size={18} /></button>
            <button className="btn btn-ghost btn-sm !px-2.5" aria-label="Zoom out" onClick={() => { setZoom((z) => Math.max(1, z - 0.5)); if (zoom <= 1.5) { x.set(0); y.set(0); } }}><Icon name="zoomOut" size={18} /></button>
            <button className="btn btn-ghost btn-sm !px-2.5" aria-label="Rotate" onClick={() => setRot((r) => r + 90)}><Icon name="rotate" size={18} /></button>
            <button className="btn btn-ghost btn-sm" onClick={reset}>Reset</button></>}
          <a href={p.url} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm"><Icon name="external" size={15} />Full size</a>
        </div>
      </div>
      <div className="relative h-[420px] overflow-hidden rounded-2xl border border-line/15 bg-line/10" data-lenis-prevent>
        {pdf ? <iframe src={p.url} title="Proof of transfer (PDF)" className="h-full w-full bg-white" /> : (
          <motion.img src={p.url} alt="Proof of transfer" drag={zoom > 1} dragMomentum={false} onDoubleClick={() => (zoom > 1 ? reset() : setZoom(2.5))}
            style={{ x, y }} animate={{ scale: zoom, rotate: rot }} transition={{ type: 'spring', stiffness: 220, damping: 26 }} className={`absolute inset-0 m-auto max-h-full max-w-full select-none object-contain ${zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'}`} draggable={false} />
        )}
      </div>
      {!pdf && <p className="mt-2 text-xs text-muted">Double-click to zoom. Drag to pan when zoomed.</p>}
      {proofs.length > 1 && <div className="mt-3 flex gap-2">{proofs.map((q, i) => <button key={q.id} onClick={() => { setIdx(i); reset(); }} aria-pressed={i === idx} className="chip">{i === 0 ? 'Latest' : `Earlier ${i}`}</button>)}</div>}
    </div>
  );
}
