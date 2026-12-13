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
    <section ref={ref} className="grid-glow relative overflow-hidden pb-0 pt-28 md:pt-32">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-24 h-[28rem] w-[28rem] rounded-full bg-accent/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-1/3 h-[24rem] w-[24rem] rounded-full bg-sage/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/3 top-1/2 h-[20rem] w-[20rem] rounded-full bg-violet/10 blur-3xl" />
      <div className="relative mx-auto grid min-h-[calc(100svh-8rem)] max-w-[1400px] items-center gap-10 px-5 md:px-10 lg:grid-cols-12">
        <motion.div style={{ y: yText }} className="lg:col-span-7">
          <motion.div initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mb-8 inline-flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-line/10 bg-surface/50 px-4 py-3 text-sm font-semibold backdrop-blur-xl">
            <span className="inline-flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${open ? 'bg-accent shadow-[0_0_12px_rgb(var(--accent))]' : 'bg-danger'}`} />{open ? 'Open now' : 'Closed right now'}</span>
            {t && !t.closed && <span className="text-muted">Today {to12h(t.open)} – {to12h(t.close)}</span>}
            <span className="text-muted">Delivery · Pickup</span>
            <span className="inline-flex items-center gap-1.5 text-brass-ink"><Icon name="flame" size={15} /> Slow fire</span>
          </motion.div>
          <h1 className="font-display text-[clamp(3.4rem,9.8vw,9rem)] font-extrabold leading-[0.9] tracking-tightest">
            <RevealLines lines={['Dine at', <span key="h">the <em className="text-gradient not-italic">House.</em></span>]} delay={0.1} />
          </h1>
          <motion.p initial={reduced ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.9, ease }} className="mt-8 max-w-xl text-lg leading-relaxed text-muted md:text-xl">
            {s!.brand.tagline} Slow-fired jollof, charcoal suya and soups cooked the long way — delivered hot, or ready when you are.
          </motion.p>
          <motion.div initial={reduced ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.9, ease }} className="mt-10 flex flex-wrap items-center gap-4">
            <Magnetic><Link href="/menu" className="btn btn-primary !px-8 !py-4 text-base">Order now <Icon name="arrow" size={18} /></Link></Magnetic>
            <Link href="/#how" className="ink-underline py-1 font-semibold">How ordering works</Link>
          </motion.div>
          <motion.ul initial={reduced ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05, duration: 0.9, ease }} className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-[13px] font-semibold text-muted">
            <li className="inline-flex items-center gap-2"><Icon name="receipt" size={16} className="text-brass-ink" /> Bank transfer only</li>
            <li className="inline-flex items-center gap-2"><Icon name="clock" size={16} className="text-brass-ink" /> About {s!.store.prepMinutes} min prep</li>
            <li className="inline-flex items-center gap-2"><Icon name="bike" size={16} className="text-brass-ink" /> Delivery or pickup</li>
          </motion.ul>
        </motion.div>

        <div className="relative isolate mx-auto w-full max-w-[520px] lg:col-span-5 lg:max-w-none">
          <div aria-hidden="true" className="absolute inset-x-[8%] bottom-[-4%] top-[12%] z-0 rounded-[50%] bg-accent/25 blur-3xl" />
          <motion.div initial={reduced ? false : { clipPath: 'inset(100% 0 0 0)' }} animate={{ clipPath: 'inset(0% 0 0 0)' }} transition={{ duration: 1.4, ease, delay: 0.25 }} className="arch relative z-10 aspect-[4/5] overflow-hidden border-[5px] border-line/15 bg-surface shadow-2xl shadow-accent/20">
            <motion.div style={{ y: yImg, scale }} className="absolute inset-[-8%]">
              <FoodImage src={s!.brand.heroImage} name="White House Jollof" className="h-full w-full" priority sizes="(max-width: 1024px) 90vw, 40vw" />
            </motion.div>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg/70 via-transparent to-transparent" />
            <div className="grain absolute inset-0" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-3 arch-sm border border-line/20" />
            <span className="absolute left-5 top-5 z-20 inline-flex items-center gap-2 rounded-full border border-line/10 bg-bg/80 px-3.5 py-2 text-xs font-bold shadow-sm backdrop-blur-xl">
              <Icon name="clock" size={14} className="text-brass-ink" /> Ready in ~{s!.store.prepMinutes} min
            </span>
          </motion.div>

          {pick && (
            <motion.div initial={reduced ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 0.9, ease }} className="absolute -right-2 bottom-6 z-20 w-[min(16rem,72%)] rounded-2xl border border-line/10 bg-surface/85 p-4 shadow-soft backdrop-blur-xl md:-right-6">
              <p className="text-[10px] font-bold uppercase tracking-[.16em] text-brass-ink">Tonight&apos;s fire</p>
              <p className="mt-1 font-display text-xl leading-tight">{pick.name}</p>
              <div className="mt-3 flex items-center justify-between">
                <span className="tnum text-sm font-bold">{fmt(pick.priceMinor)}</span>
                <Link href={`/menu?item=${pick.id}`} aria-label={`View ${pick.name}`} className="grid h-8 w-8 place-items-center rounded-full bg-accent text-accent-ink transition-transform duration-500 hover:-rotate-45"><Icon name="arrow" size={15} /></Link>
              </div>
            </motion.div>
          )}

          <div className="absolute bottom-8 -left-8 z-20 hidden h-36 w-36 place-items-center md:grid" aria-hidden="true">
            <svg viewBox="0 0 120 120" className="absolute inset-0 animate-spin360 text-ink"><defs><path id="c" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" /></defs><text fontSize="10.4" fontWeight="700" letterSpacing="3.1" fill="currentColor"><textPath href="#c">PAY BY TRANSFER · NO CARD NEEDED · </textPath></text></svg>
            <span className="grid h-16 w-16 place-items-center rounded-full bg-accent text-accent-ink"><Icon name="arrow" size={22} className="-rotate-45" /></span>
          </div>
        </div>
      </div>
      <Marquee className="mt-16 border-y border-line/10 bg-surface/50 py-5 font-display text-2xl font-semibold uppercase tracking-tight text-muted backdrop-blur-xl md:text-3xl" items={['Slow fire', 'Bold flavour', 'Made with heart']} />
    </section>
  );
}
