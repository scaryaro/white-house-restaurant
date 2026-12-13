import Image from 'next/image';

export function FoodImage({ src, name, className = '', priority = false, sizes = '(max-width: 768px) 90vw, 33vw' }: { src?: string | null; name: string; className?: string; priority?: boolean; sizes?: string }) {
  return (
    <div className={`relative overflow-hidden bg-surface ${className}`}>
      {src ? <Image src={src} alt={name} fill sizes={sizes} priority={priority} unoptimized className="object-cover" />
        : <div role="img" aria-label={`${name}: photo coming soon`} className="absolute inset-0 grid place-items-center overflow-hidden bg-accent/5 p-5 text-center">
          <span aria-hidden="true" className="absolute aspect-square h-[72%] rounded-full border border-brass/25 bg-white/70 shadow-inner" />
          <span aria-hidden="true" className="absolute aspect-square h-[56%] rounded-full border border-line/10" />
          <span className="relative mt-[55%] rounded-full bg-bg/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.16em] text-muted">Photo coming soon</span>
        </div>}
    </div>
  );
}
