'use client';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { FoodImage } from '../FoodImage';
import { Icon } from '../Icon';
import { Reveal } from '../motion-kit';
import { useMenu, useMoney } from '@/lib/hooks';
import { useReduced } from '@/lib/motion';
import { Category } from '@/lib/types';

gsap.registerPlugin(ScrollTrigger);

export function Signature({ menu }: { menu: Category[] | null }) {
  const { data } = useMenu(menu);
  const fmt = useMoney();
  const reduced = useReduced();
  const wrap = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const available = (data ?? []).flatMap((c) => c.items).filter((item) => item.isAvailable);
  const picks = available
    .filter((item) => item.isFeatured || item.tags.includes('popular'))
    .slice(0, 6);

  useEffect(() => {
    if (reduced || !picks.length) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      const el = track.current!, section = wrap.current!;
      const dist = () => Math.max(0, el.scrollWidth - window.innerWidth + 80);
      const tween = gsap.to(el, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: section, pin: true, scrub: 0.8, start: 'top top', end: () => `+=${dist()}`, invalidateOnRefresh: true, anticipatePin: 1 } });
      gsap.utils.toArray<HTMLElement>('[data-card] .plate', el).forEach((p) => gsap.fromTo(p, { yPercent: 6, rotate: -2 }, { yPercent: -6, rotate: 2, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } }));
      return () => { tween.scrollTrigger?.kill(); tween.kill(); };
    });
    return () => mm.revert();
  }, [reduced, picks.length]);

  if (!picks.length) return null;
  return (
    <section ref={wrap} id="signatures" className="relative overflow-hidden border-y border-line/10 bg-white py-14 md:py-20 lg:flex lg:min-h-screen lg:flex-col lg:justify-center lg:py-0">
      <div className="mx-auto w-full max-w-[1400px] px-5 md:px-10">
        <Reveal><p className="label !text-brass-ink">{picks.some((item) => item.tags.includes('popular')) ? 'Customer favourites' : 'Featured from the kitchen'}</p></Reveal>
        <Reveal delay={0.05}><h2 className="display-2 max-w-3xl">A taste of the <em className="text-gradient accent-serif">House.</em></h2></Reveal>
      </div>
      <div ref={track} className="no-scrollbar mt-8 flex w-full gap-4 overflow-x-auto px-5 pb-5 snap-x snap-mandatory sm:gap-5 md:mt-10 lg:w-max lg:overflow-visible lg:px-[max(2.5rem,calc((100vw-1400px)/2+2.5rem))]">
        {picks.map((it, i) => (
          <Link key={it.id} href={`/menu?item=${it.id}`} data-card data-cursor className="group relative block w-[82vw] shrink-0 snap-center sm:w-[46vw] lg:w-[26vw] lg:max-w-[420px]">
            <div className="plate relative aspect-[4/3] overflow-hidden rounded-2xl border border-line/10 bg-surface shadow-soft transition-transform duration-700 [transition-timing-function:var(--ease)] group-hover:-translate-y-2">
              <FoodImage src={it.imageUrl} name={it.name} className="h-full w-full transition-transform duration-[1200ms] group-hover:scale-105" sizes="(max-width: 1024px) 80vw, 26vw" />
            </div>
            <div className="mt-4 flex items-start justify-between gap-3 md:gap-4">
              <div className="min-w-0"><p className="tnum text-[10px] font-bold tracking-widest text-brass-ink">{String(i + 1).padStart(2, '0')} · AVAILABLE</p><h3 className="mt-1 font-display text-xl leading-tight md:text-2xl">{it.name}</h3><p className="mt-1.5 line-clamp-2 max-w-xs text-xs text-muted md:text-sm">{it.description}</p></div>
              <div className="shrink-0 text-right"><p className="tnum font-display text-lg md:text-xl">{fmt(it.priceMinor)}</p><span className="mt-2 inline-grid h-9 w-9 place-items-center rounded-full border border-line/25 transition-colors group-hover:bg-accent group-hover:text-accent-ink md:h-10 md:w-10"><Icon name="arrow" size={16} /></span></div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
