import Image from 'next/image';
import { DishArt } from './DishArt';

export function FoodImage({ src, name, className = '', priority = false, sizes = '(max-width: 768px) 90vw, 33vw' }: { src?: string | null; name: string; className?: string; priority?: boolean; sizes?: string }) {
  return (
    <div className={`relative overflow-hidden bg-surface ${className}`}>
      {src ? <Image src={src} alt={name} fill sizes={sizes} priority={priority} unoptimized className="object-cover" />
        : <DishArt seed={name} className="absolute inset-0 h-full w-full" />}
    </div>
  );
}
