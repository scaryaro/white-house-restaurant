'use client';
import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Button, toast } from '../ui';

/** Pick a photo, pan/zoom it inside a fixed frame, then upload the cropped result. */
export function ImageCropper({ value, aspect = 4 / 3, onChange, label = 'Photo' }: { value: string | null | undefined; aspect?: number; onChange: (url: string) => void; label?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const W = 360, H = Math.round(W / aspect);

  useEffect(() => { if (!src) return; const i = new Image(); i.onload = () => { setImg(i); setZoom(1); setOff({ x: 0, y: 0 }); }; i.src = src; return () => URL.revokeObjectURL(src); }, [src]);
  const draw = (c: HTMLCanvasElement, w: number, h: number) => {
    if (!img) return;
    const ctx = c.getContext('2d')!; c.width = w; c.height = h;
    const base = Math.max(w / img.width, h / img.height) * zoom;
    const sc = w / W; // offsets are stored in preview pixels
    const dw = img.width * base, dh = img.height * base;
    const x = Math.min(0, Math.max(w - dw, (w - dw) / 2 + off.x * sc)), y = Math.min(0, Math.max(h - dh, (h - dh) / 2 + off.y * sc));
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, x, y, dw, dh);
  };
  useEffect(() => { if (cv.current) draw(cv.current, W, H); }); // eslint-disable-line

  const apply = async () => {
    const out = document.createElement('canvas'); draw(out, 1200, Math.round(1200 / aspect));
    setBusy(true);
    try {
      const blob: Blob = await new Promise((r, j) => out.toBlob((b) => (b ? r(b) : j(new Error('Could not crop'))), 'image/webp', 0.9));
      const fd = new FormData(); fd.append('file', blob, 'photo.webp');
      const r = await api<{ url: string }>('/admin/menu/upload', { method: 'POST', form: fd });
      onChange(r.url); setSrc(null); setImg(null); toast.ok('Photo uploaded');
    } catch (e) { toast.error((e as ApiError).message || 'Upload failed'); } finally { setBusy(false); }
  };

  return (
    <div>
      <p className="label">{label}</p>
      {!img ? (
        <div className="flex items-center gap-4">
          <div className="grid h-24 w-32 shrink-0 place-items-center overflow-hidden rounded-xl border border-line/15 bg-line/10 text-xs text-muted">{value ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={value} alt="" className="h-full w-full object-cover" /> : 'No photo'}</div>
          <div className="space-x-2"><label className="btn btn-outline btn-sm cursor-pointer">{value ? 'Replace photo' : 'Choose photo'}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) setSrc(URL.createObjectURL(f)); e.target.value = ''; }} /></label>{value && <button type="button" className="btn btn-ghost btn-sm text-danger" onClick={() => onChange('')}>Remove</button>}</div>
        </div>
      ) : (
        <div className="space-y-3">
          <canvas ref={cv} width={W} height={H} className="max-w-full cursor-move touch-none rounded-xl border border-line/20" style={{ width: W, height: H }} aria-label="Crop area. Drag to reposition."
            onPointerDown={(e) => { drag.current = { x: e.clientX - off.x, y: e.clientY - off.y }; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => drag.current && setOff({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y })} onPointerUp={() => (drag.current = null)} />
          <label className="flex items-center gap-3 text-sm font-semibold">Zoom<input type="range" min={1} max={3} step={0.02} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-[rgb(var(--accent))]" aria-label="Zoom" /></label>
          <div className="flex gap-2"><Button type="button" size="sm" loading={busy} onClick={apply}>Crop & upload</Button><Button type="button" size="sm" variant="ghost" onClick={() => { setSrc(null); setImg(null); }}>Cancel</Button></div>
        </div>
      )}
    </div>
  );
}
