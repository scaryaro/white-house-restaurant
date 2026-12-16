'use client';
import { motion, useScroll, useTransform } from 'framer-motion';
import Link from 'next/link';
import { useRef } from 'react';
import { FoodImage } from '../FoodImage';
import { Icon } from '../Icon';
import { Magnetic } from '../motion-kit';
import { todayHours, useMenu, useSettings } from '@/lib/hooks';
import { to12h } from '@/lib/format';
import { ease, useReduced } from '@/lib/motion';
import { Category } from '@/lib/types';

export function Hero({ menu }: { menu: Category[] | null }) {
  const { data: s } = useSettings();
  const { data } = useMenu(menu);
  const ref = useRef<HTMLElement>(null);
  const reduced = useReduced();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const yImg = useTransform(scrollYProgress, [0, 1], ['0%', reduced ? '0%' : '8%']);
  const yText = useTransform(scrollYProgress, [0, 1], ['0%', reduced ? '0%' : '-5%']);
  const scale = useTransform(scrollYProgress, [0, 1], [1, reduced ? 1 : 1.08]);
  const t = todayHours(s!).hours;
  const open = s!.isOpenNow;
  const dishes = (data ?? []).flatMap((c) => c.items);
  const pick = dishes.find((i) => i.isFeatured && i.isAvailable) ?? dishes.find((i) => i.isAvailable);

  return (
    <section ref={ref} className="home-hero relative isolate overflow-hidden bg-bg pt-28 text-ink sm:pt-32 lg:pt-28">
      <div className="absolute inset-y-0 right-0 w-full lg:w-[72%]" aria-hidden="true">
        <motion.div style={{ y: yImg, scale }} className="absolute inset-[-4%]">
          <FoodImage src={s!.brand.heroImage || pick?.imageUrl} name={pick?.name || 'A White House Eatery meal'} className="h-full w-full" priority sizes="(max-width: 1024px) 100vw, 72vw" />
        </motion.div>
        <div className="hero-photo-veil absolute inset-0" />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-28 h-[30rem] w-[30rem] rounded-full border border-accent/10" />
      <div className="relative mx-auto grid min-h-[610px] max-w-[1400px] items-center px-5 py-14 sm:min-h-[660px] md:px-10 md:py-16 lg:min-h-[690px] lg:grid-cols-12 lg:py-20">
        <motion.div style={{ y: yText }} className="relative z-10 max-w-[670px] lg:col-span-7">
          <motion.div initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mb-7 inline-flex flex-wrap items-center gap-x-3 gap-y-1.5 border-l-2 border-accent pl-3 text-[11px] font-semibold text-white/85 sm:text-xs">
            <span className="inline-flex items-center gap-1.5"><span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-accent' : 'bg-danger'}`} />{open ? 'Open now' : 'Closed right now'}</span>
            {t && !t.closed && <span className="text-white/65">{to12h(t.open)} – {to12h(t.close)}</span>}
            <span className="text-white/65">Delivery · Pickup</span>
          </motion.div>
          <p className="accent-serif text-3xl leading-none text-accent sm:text-4xl">Welcome to</p>
          <h1 className="mt-3 font-display text-[clamp(2.7rem,7.1vw,6.5rem)] font-bold leading-[.88] tracking-[-.055em] text-white">
            <span className="block">White House</span>
            <span className="mt-1 block text-accent">Eatery</span>
          </h1>
          <h2 className="mt-5 font-display text-xl leading-tight text-white sm:text-2xl">Great food, sweet moments.</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75 sm:text-base md:text-lg">
            Enjoy delicious meals, fast service, and a welcoming dining experience — dine in or order online.
          </p>
          <motion.div initial={reduced ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.8, ease }} className="mt-7 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-4">
            <Magnetic><Link href="/menu" className="btn btn-primary w-full !rounded-full !px-6 !py-3.5 text-sm sm:w-auto sm:text-base"><Icon name="dish" size={17} /> Order now <Icon name="arrow" size={18} /></Link></Magnetic>
            <Link href="/menu" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/65 px-6 text-sm font-semibold text-white transition-colors hover:border-accent hover:text-accent sm:text-base">View menu</Link>
          </motion.div>
          <p className="mt-6 flex items-center gap-2 text-xs font-medium text-white/65"><Icon name="clock" size={15} className="text-accent" /> Made fresh to order <span aria-hidden="true">·</span> Ready in ~{s!.store.prepMinutes} min</p>
        </motion.div>
      </div>
    </section>
  );
}
