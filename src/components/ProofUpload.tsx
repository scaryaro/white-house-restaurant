'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

export const MAX_PROOF = 5 * 1024 * 1024;
const OK_EXT = /\.(jpe?g|png|webp|pdf)$/i;
export function validateProof(f: File): string | null {
  const typeOk = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(f.type) || (f.type === '' && OK_EXT.test(f.name));
  if (!typeOk || !OK_EXT.test(f.name)) return 'Use a JPG, PNG, WEBP or PDF file.';
  if (f.size > MAX_PROOF) return `That file is ${(f.size / 1048576).toFixed(1)} MB. The limit is 5 MB.`;
  if (f.size < 1024) return 'That file looks empty.';
  return null;
}

export function ProofUpload({ file, onChange, error, progress }: { file: File | null; onChange: (f: File | null) => void; error?: string | null; progress?: number | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) { setUrl(null); return; }
    const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u);
  }, [file]);
  const take = (f?: File | null) => {
    if (!f) return;
    const e = validateProof(f); setMsg(e);
    if (!e) onChange(f);
  };
  const shown = msg || error;
  return (
    <div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf" className="sr-only" id="proof" onChange={(e) => { take(e.target.files?.[0]); e.target.value = ''; }} aria-describedby="proof-help" />
      <AnimatePresence mode="wait" initial={false}>
        {!file ? (
          <motion.label key="drop" htmlFor="proof" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files?.[0]); }}
            className={`grid cursor-pointer place-items-center rounded-[1.6rem] border-2 border-dashed px-6 py-12 text-center transition-colors ${drag ? 'border-accent bg-accent/10' : 'border-line/30 hover:border-line/60'}`}>
            <div>
              <motion.span animate={drag ? { y: -6, scale: 1.1 } : { y: 0, scale: 1 }} className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-ink text-bg"><Icon name="upload" /></motion.span>
              <p className="font-display text-2xl">Drop your transfer receipt</p>
              <p id="proof-help" className="mt-1 text-sm text-muted">or tap to choose. JPG, PNG, WEBP or PDF, up to 5 MB.</p>
            </div>
          </motion.label>
        ) : (
          <motion.div key="file" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-4 rounded-[1.6rem] border border-line/20 bg-surface p-4">
            <div className="relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-line/10">
              {url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={url} alt="Preview of your receipt" className="h-full w-full object-cover" /> : <Icon name="file" size={34} />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{file.name}</p>
              <p className="tnum text-sm text-muted">{(file.size / 1024).toFixed(0)} KB · {file.type.split('/')[1]?.toUpperCase() || 'FILE'}</p>
              {progress != null && (
                <div className="mt-3" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
                  <div className="h-2 overflow-hidden rounded-full bg-line/15"><motion.div className="h-full bg-accent" animate={{ width: `${progress}%` }} transition={{ ease: 'easeOut' }} /></div>
                  <p className="tnum mt-1 text-xs text-muted">{progress < 100 ? `Uploading ${progress}%` : 'Processing…'}</p>
                </div>
              )}
            </div>
            {progress == null && <div className="flex flex-col gap-1"><button onClick={() => input.current?.click()} className="btn btn-ghost btn-sm">Replace</button><button onClick={() => { onChange(null); setMsg(null); }} className="btn btn-ghost btn-sm text-danger">Remove</button></div>}
          </motion.div>
        )}
      </AnimatePresence>
      {shown && <p role="alert" className="mt-2 text-sm font-semibold text-danger">{shown}</p>}
    </div>
  );
}
