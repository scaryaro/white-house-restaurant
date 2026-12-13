'use client';
import { motion, useScroll, useTransform } from 'framer-motion';
import Link from 'next/link';
import { useRef } from 'react';
import { FoodImage } from '../FoodImage';
import { Icon } from '../Icon';
import { Magnetic, Marquee, RevealLines } from '../motion-kit';
import { todayHours, useMenu, useMoney, useSettings } from '@/lib/hooks';
import { to12h } from '@/lib/format';
import { ease, useReduced } from '@/lib/motion';
import { Category } from '@/lib/types';

export function Hero({ menu }: { menu: Category[] | null }) {
  const { data: s } = useSettings();
  const { data } = useMenu(menu);
  const fmt = useMoney();
  const ref = useRef<HTMLElement>(null);
  const reduced = useReduced();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const yImg = useTransform(scrollYProgress, [0, 1], ['0%', reduced ? '0%' : '14%']);
  const yText = useTransform(scrollYProgress, [0, 1], ['0%', reduced ? '0%' : '-12%']);
  const scale = useTransform(scrollYProgress, [0, 1], [1, reduced ? 1 : 1.12]);
  const t = todayHours(s!).hours;
  const open = s!.isOpenNow;
  const dishes = (data ?? []).flatMap((c) => c.items);
  const pick = dishes.find((i) => i.isFeatured && i.isAvailable) ?? dishes.find((i) => i.isAvailable);
  return (
    <section ref={ref} className="relative overflow-hidden border-b border-line/10 bg-bg pb-0 pt-36 md:pt-40 lg:pt-32">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-24 hidden h-[26rem] w-[26rem] rounded-t-full border border-line/10 md:block" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 top-40 hidden h-[18rem] w-[18rem] rounded-t-full border border-accent/15 lg:block" />
      <div className="relative mx-auto grid max-w-[1400px] items-center gap-10 px-5 py-8 md:px-10 md:py-12 lg:min-h-[calc(100svh-9rem)] lg:grid-cols-12">
        <motion.div style={{ y: yText }} className="lg:col-span-7">
          <motion.div initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mb-6 inline-flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-full border border-line/15 bg-surface px-3.5 py-2 text-[11px] font-semibold sm:text-xs">
            <span className="inline-flex items-center gap-1.5"><span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-accent' : 'bg-danger'}`} />{open ? 'Open now' : 'Closed right now'}</span>
            {t && !t.closed && <span className="text-muted">Today {to12h(t.open)} – {to12h(t.close)}</span>}
            <span className="hidden text-muted sm:inline">Delivery · Pickup</span>
            <span className="inline-flex items-center gap-1 text-brass-ink"><Icon name="flame" size={13} /> Made to order</span>
          </motion.div>
          <p className="label !text-brass-ink">Welcome to White House Restaurant</p>
          <h1 className="display-1 mt-3 max-w-[15ch]">
            <RevealLines lines={['Good Food.', 'Great Moments.', <em key="h" className="text-gradient accent-serif">Unforgettable Taste.</em>]} delay={0.1} />
          </h1>
          <motion.p initial={reduced ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.9, ease }} className="mt-5 max-w-lg text-base leading-relaxed text-muted md:text-lg">
            {s!.brand.tagline || 'Experience the rich flavours of freshly prepared Nigerian meals, made with passion and served with love.'}
          </motion.p>
          <motion.div initial={reduced ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.9, ease }} className="mt-7 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <Magnetic><Link href="/menu" className="btn btn-primary w-full !px-6 !py-3.5 text-sm sm:w-auto sm:text-base">Explore our menu <Icon name="arrow" size={18} /></Link></Magnetic>
            <Link href="/#how" className="ink-underline py-1 text-center text-sm font-semibold sm:text-left">How ordering works</Link>
          </motion.div>
          <motion.ul initial={reduced ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05, duration: 0.9, ease }} className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-semibold text-muted sm:text-xs">
            <li className="inline-flex items-center gap-1.5"><Icon name="flame" size={14} className="text-brass-ink" /> Freshly prepared</li>
            <li className="inline-flex items-center gap-1.5"><Icon name="leaf" size={14} className="text-brass-ink" /> Quality ingredients</li>
            <li className="inline-flex items-center gap-1.5"><Icon name="bag" size={14} className="text-brass-ink" /> Easy online ordering</li>
          </motion.ul>
        </motion.div>

        <div className="relative isolate mx-auto w-full max-w-[430px] lg:col-span-5 lg:max-w-none">
          <motion.div initial={reduced ? false : { clipPath: 'inset(100% 0 0 0)' }} animate={{ clipPath: 'inset(0% 0 0 0)' }} transition={{ duration: 1.4, ease, delay: 0.25 }} className="arch relative z-10 aspect-[5/6] overflow-hidden border-[4px] border-line/15 bg-surface shadow-2xl shadow-accent/15 sm:aspect-[4/5]">
            <motion.div style={{ y: yImg, scale }} className="absolute inset-[-8%]">
              <FoodImage src={s!.brand.heroImage || pick?.imageUrl} name="White House Nigerian meal" className="h-full w-full" priority sizes="(max-width: 1024px) 90vw, 40vw" />
            </motion.div>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg/60 via-transparent to-transparent" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-3 arch-sm border border-line/20" />
            <span className="absolute left-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-line/10 bg-bg px-3 py-1.5 text-[11px] font-bold shadow-sm">
              <Icon name="clock" size={13} className="text-brass-ink" /> Ready in ~{s!.store.prepMinutes} min
            </span>
          </motion.div>

          {pick && (
            <motion.div initial={reduced ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 0.9, ease }} className="absolute -right-1 bottom-5 z-20 w-[min(14.5rem,74%)] rounded-2xl border border-line/10 bg-surface p-3.5 shadow-soft md:-right-5">
              <p className="text-[9px] font-bold uppercase tracking-[.16em] text-brass-ink">Tonight&apos;s fire</p>
              <p className="mt-1 line-clamp-2 font-display text-lg leading-tight">{pick.name}</p>
              <div className="mt-2.5 flex items-center justify-between">
                <span className="tnum text-sm font-bold">{fmt(pick.priceMinor)}</span>
                <Link href={`/menu?item=${pick.id}`} aria-label={`View ${pick.name}`} className="grid h-7 w-7 place-items-center rounded-full bg-accent text-accent-ink transition-transform duration-500 hover:-rotate-45"><Icon name="arrow" size={14} /></Link>
              </div>
            </motion.div>
          )}

          <div className="absolute bottom-8 -left-8 z-20 hidden h-32 w-32 place-items-center md:grid" aria-hidden="true">
            <svg viewBox="0 0 120 120" className="absolute inset-0 animate-spin360 text-ink"><defs><path id="c" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" /></defs><text fontSize="10.4" fontWeight="700" letterSpacing="3.1" fill="currentColor"><textPath href="#c">PAY BY TRANSFER · NO CARD NEEDED · </textPath></text></svg>
            <span className="grid h-14 w-14 place-items-center rounded-full bg-accent text-accent-ink"><Icon name="arrow" size={20} className="-rotate-45" /></span>
          </div>
        </div>
      </div>
      <Marquee className="mt-10 border-y border-line/10 bg-surface py-3.5 font-display text-lg font-semibold uppercase tracking-tight text-muted md:mt-14 md:text-2xl" items={['Slow fire', 'Bold flavour', 'Made with heart']} />
    </section>
  );
}
