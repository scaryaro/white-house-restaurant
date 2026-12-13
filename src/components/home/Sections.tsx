'use client';
import { motion, useScroll, useTransform } from 'framer-motion';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { REVIEWS } from '@/content/reviews';
import { DAY_NAMES, DAY_ORDER, to12h } from '@/lib/format';
import { todayHours, useMenu, useSettings } from '@/lib/hooks';
import { useReduced } from '@/lib/motion';
import { Category } from '@/lib/types';
import { FoodImage } from '../FoodImage';
import { Icon } from '../Icon';
import { CountUp, Magnetic, Marquee, Reveal } from '../motion-kit';

export function HowItWorks() {
  const { data: s } = useSettings();
  const acct = s!.bank.accountNumber || '0000000000';
  return (
    <section id="how" className="mx-auto max-w-[1400px] scroll-mt-24 px-5 py-28 md:px-10">
      <div className="grid gap-16 lg:grid-cols-12">
        <div className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
          <Reveal><p className="label !text-brass-ink">How ordering works</p></Reveal>
          <Reveal delay={0.05}><h2 className="font-display text-5xl leading-[0.95] md:text-7xl">Three steps. <em className="text-gradient not-italic">No card</em> required.</h2></Reveal>
          <Reveal delay={0.1}><p className="mt-6 max-w-md text-lg text-muted">We take payment the old-fashioned, reliable way: a bank transfer. You send it, show us the receipt, and we get cooking.</p></Reveal>
        </div>
        <ol className="space-y-6 lg:col-span-7">
          <Reveal as="li"><div className="flex gap-6 border-t border-line/20 pt-8"><span className="font-display text-7xl leading-none text-line/40 md:text-8xl">01</span><div><h3 className="font-display text-3xl">Choose your food</h3><p className="mt-2 max-w-md text-muted">Build your order from the menu. Pick sizes and extras, choose delivery or pickup, and set a time if you are planning ahead.</p></div></div></Reveal>
          <Reveal as="li" delay={0.05}>
            <div className="relative overflow-hidden rounded-[2rem] border border-accent/25 bg-surface/60 p-8 text-ink shadow-[0_30px_80px_-40px_rgb(var(--accent)/.6)] backdrop-blur-xl md:ml-14 md:p-10">
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent/15 blur-3xl" />
              <div className="relative flex gap-6"><span className="font-display text-7xl leading-none text-line/40 md:text-8xl">02</span>
                <div><h3 className="font-display text-3xl">Transfer, then show us</h3><p className="mt-2 max-w-md text-muted">At checkout you will see our account number and the exact amount. Make the transfer in your banking app, then upload the receipt screenshot with your order.</p></div></div>
              <div className="relative mt-8 grid gap-3 rounded-2xl border border-line/10 bg-bg/40 p-5 sm:grid-cols-3">
                <div><p className="text-[11px] font-bold uppercase tracking-widest text-brass">Bank</p><p className="mt-1 font-semibold">{s!.bank.bankName || 'Shown at checkout'}</p></div>
                <div><p className="text-[11px] font-bold uppercase tracking-widest text-brass">Account</p><p className="tnum mt-1 font-semibold tracking-widest">••••••{acct.slice(-4)}</p></div>
                <div><p className="text-[11px] font-bold uppercase tracking-widest text-brass">Proof</p><p className="mt-1 flex items-center gap-2 font-semibold"><Icon name="upload" size={16} /> Receipt upload</p></div>
              </div>
            </div>
          </Reveal>
          <Reveal as="li" delay={0.05}><div className="flex gap-6 border-t border-line/20 pt-8"><span className="font-display text-7xl leading-none text-line/40 md:text-8xl">03</span><div><h3 className="font-display text-3xl">Watch it come together</h3><p className="mt-2 max-w-md text-muted">We verify your payment, then you can follow the order live: confirmed, preparing, ready or on its way. Your order code is all you need.</p></div></div></Reveal>
        </ol>
      </div>
    </section>
  );
}

export function MenuTeaser({ menu }: { menu: Category[] | null }) {
  const { data } = useMenu(menu);
  const [hover, setHover] = useState<string | null>(null);
  const cats = (data ?? []).filter((c) => c.items.length);
  if (!cats.length) return null;
  const active = cats.find((c) => c.id === hover) ?? cats[0];
  return (
    <section className="relative overflow-hidden border-y border-line/10 bg-surface/40 py-28 text-ink backdrop-blur-xl">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-accent/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute right-0 top-1/3 h-72 w-72 rounded-full bg-sage/10 blur-3xl" />
      <div className="mx-auto grid max-w-[1400px] gap-12 px-5 md:px-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Reveal><p className="label !text-brass">The menu</p></Reveal>
          <Reveal delay={0.05}><h2 className="mt-4 max-w-xl font-display text-5xl leading-[0.95] md:text-6xl">Pick a <em className="text-gradient not-italic">section.</em> We&apos;ll do the rest.</h2></Reveal>
          <ul className="mt-12">
            {cats.map((c) => (
              <li key={c.id} onMouseEnter={() => setHover(c.id)} onFocus={() => setHover(c.id)} className="border-t border-line/10 last:border-b">
                <Link href={`/menu#${c.slug}`} data-cursor className="group flex items-baseline justify-between gap-6 py-6 md:py-8">
                  <span className="font-display text-4xl leading-none transition-transform duration-500 [transition-timing-function:var(--ease)] group-hover:translate-x-4 md:text-6xl">{c.name}</span>
                  <span className="flex items-center gap-4 text-sm text-muted"><span className="tnum">{c.items.length} dishes</span><Icon name="arrow" className="-translate-x-2 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" /></span>
                </Link>
              </li>
            ))}
          </ul>
          <Reveal delay={0.1}>
            <Link href="/menu" data-cursor className="group mt-10 inline-flex items-center gap-4 font-semibold">
              <span className="ink-underline">Explore the full menu</span>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-accent text-accent-ink transition-transform duration-500 group-hover:-rotate-45"><Icon name="arrow" size={18} /></span>
            </Link>
          </Reveal>
        </div>
        <div className="hidden lg:col-span-5 lg:block">
          <div className="sticky top-28">
            <motion.div key={active.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }} className="arch relative aspect-[4/5] overflow-hidden border border-line/10">
              <FoodImage src={active.items[0]?.imageUrl} name={active.items[0]?.name || active.name} className="h-full w-full" sizes="40vw" />
            </motion.div>
            <p className="mt-4 text-center font-display text-xl font-medium text-muted">{active.items[0]?.name}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function About({ menu }: { menu: Category[] | null }) {
  const { data: s } = useSettings();
  const { data } = useMenu(menu);
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReduced();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], reduced ? ['0%', '0%'] : ['8%', '-8%']);
  const dishes = (data ?? []).reduce((n, c) => n + c.items.length, 0);
  return (
    <section ref={ref} className="mx-auto grid max-w-[1400px] items-center gap-14 px-5 py-28 md:px-10 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <div className="arch relative aspect-[4/5] overflow-hidden border border-line/20 shadow-soft">
          <motion.div style={{ y }} className="absolute inset-[-10%]"><FoodImage src={s!.brand.aboutImage} name="Egusi Soup" className="h-full w-full" sizes="40vw" /></motion.div>
        </div>
      </div>
      <div className="lg:col-span-7 lg:pl-10">
        <Reveal><p className="label !text-brass-ink">The kitchen</p></Reveal>
        <Reveal delay={0.05}><h2 className="font-display text-5xl leading-[0.95] md:text-7xl">Cooked slowly, <em className="text-gradient not-italic">served warmly.</em></h2></Reveal>
        <Reveal delay={0.1}><p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">At White House the stew is started before sunrise, the rice is smoked over real fire, and nothing leaves the pass until it is right. It is home cooking with the standards of a proper dining room.</p></Reveal>
        <dl className="mt-12 grid max-w-xl grid-cols-3 gap-6 border-t border-line/20 pt-8">
          {[[dishes, 'dishes on the menu', ''], [(data ?? []).length, 'menu sections', ''], [s!.store.prepMinutes, 'minutes, average prep', '~']].map(([n, l, p], i) => (
            <div key={String(l)}><dt className={`font-display text-5xl ${i === 1 ? 'text-gold' : i === 2 ? 'text-sage' : 'text-accent'}`}><span>{p as string}</span><CountUp value={Number(n)} /></dt><dd className="mt-1 text-sm text-muted">{l}</dd></div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Reviews() {
  return (
    <section className="relative overflow-hidden border-y border-line/10 bg-surface/40 py-28 backdrop-blur-xl">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <Reveal><p className="label !text-brass-ink">Kind words</p></Reveal>
        <Reveal delay={0.05}><h2 className="max-w-2xl font-display text-5xl leading-[0.95] md:text-6xl">Tables we have <em className="text-gradient not-italic">set.</em></h2></Reveal>
        <div className="mt-14 columns-1 gap-6 md:columns-2">
          {REVIEWS.map((r, i) => (
            <Reveal key={i} delay={i * 0.06} className="mb-6 break-inside-avoid">
              <figure className={`rounded-[1.75rem] border p-8 backdrop-blur-xl ${i % 3 === 1 ? 'border-accent/30 bg-[linear-gradient(135deg,rgb(var(--brass)),rgb(var(--accent)))] text-accent-ink' : 'border-line/10 bg-surface/60'}`}>
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div className={`flex gap-1 ${i % 3 === 1 ? 'text-accent-ink' : 'text-gold'}`} role="img" aria-label="5 stars">{Array.from({ length: 5 }, (_, k) => <Icon key={k} name="star" size={16} fill="currentColor" />)}</div>
                  <span aria-hidden="true" className="font-display text-5xl leading-[0.6] opacity-20">”</span>
                </div>
                <blockquote className="font-display text-2xl leading-snug">“{r.quote}”</blockquote>
                <figcaption className="mt-5 flex items-center gap-3 text-sm opacity-70">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-ink/10 text-[11px] font-extrabold tracking-wide">{r.who.split('· ').pop()}</span>
                  <span>{r.who}</span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function OrderBanner() {
  return (
    <section className="relative overflow-hidden bg-[linear-gradient(120deg,rgb(var(--brass)),rgb(var(--accent))_55%,rgb(var(--accent)))] text-accent-ink">
      <div className="grain absolute inset-0" />
      <div aria-hidden="true" className="absolute -left-24 -top-24 h-80 w-80 rounded-full border border-accent-ink/15" />
      <div aria-hidden="true" className="absolute -bottom-40 right-[-6rem] h-[30rem] w-[30rem] rounded-full border border-accent-ink/15" />
      <div className="relative mx-auto flex max-w-[1400px] flex-col gap-10 px-5 py-24 md:px-10 md:py-32 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Reveal><p className="label !text-accent-ink/60">From our fire to your table</p></Reveal>
          <Reveal delay={0.05}><h2 className="mt-3 font-display text-[clamp(3.4rem,8.6vw,7.6rem)] font-extrabold leading-[0.9] tracking-tightest">Hungry <em className="not-italic">yet?</em></h2></Reveal>
          <Reveal delay={0.1}><p className="mt-6 max-w-lg text-lg text-accent-ink/75">Order in a few taps. Pay by transfer, upload your receipt, and follow your food from the kitchen to your door.</p></Reveal>
        </div>
        <Reveal delay={0.15} className="shrink-0">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <Magnetic><Link href="/menu" className="btn bg-bg text-ink !px-8 !py-4 text-base hover:!bg-surface">Build your order <Icon name="arrow" size={18} /></Link></Magnetic>
            <Link href="/#how" className="ink-underline font-semibold text-accent-ink/80">How ordering works</Link>
          </div>
        </Reveal>
      </div>
      <Marquee className="relative border-t border-accent-ink/15 py-4 font-display text-xl font-medium text-accent-ink/60" items={['No card needed', 'Bank transfer', 'Delivery or pickup', 'Cooked to order']} />
    </section>
  );
}

export function Visit() {
  const { data: s } = useSettings();
  const st = s!.store;
  const today = todayHours(s!).day;
  const maps = st.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(st.address)}` : null;
  return (
    <section id="visit" className="mx-auto grid max-w-[1400px] scroll-mt-24 gap-14 px-5 py-28 md:px-10 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <Reveal><p className="label !text-brass-ink">Visit & contact</p></Reveal>
        <Reveal delay={0.05}><h2 className="font-display text-5xl leading-[0.95] md:text-7xl">Come to the <em className="text-gradient not-italic">door.</em></h2></Reveal>
        <Reveal delay={0.1}>
          <div className="mt-10 space-y-5 text-lg">
            <p className="flex gap-3"><Icon name="pin" className="mt-1 shrink-0 text-accent" />{st.address || 'Our address will appear here once it is set in the admin.'}</p>
            {st.phone && <p className="flex gap-3"><Icon name="phone" className="mt-1 shrink-0 text-accent" /><a href={`tel:${st.phone}`} className="ink-underline">{st.phone}</a></p>}
            {st.whatsapp && <p className="flex gap-3"><Icon name="bell" className="mt-1 shrink-0 text-accent" /><a href={`https://wa.me/${st.whatsapp.replace(/\D/g, '')}`} className="ink-underline">WhatsApp us</a></p>}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            {maps && <a href={maps} target="_blank" rel="noreferrer" className="btn btn-outline">Open in Maps <Icon name="external" size={16} /></a>}
            <Magnetic><Link href="/menu" className="btn btn-primary">Order for delivery</Link></Magnetic>
          </div>
        </Reveal>
      </div>
      <Reveal className="lg:col-span-6" delay={0.1}>
        <div className="rounded-[2rem] border border-line/10 bg-surface/60 p-8 backdrop-blur-xl md:p-10">
          <p className="mb-5 flex items-center gap-2 font-display text-2xl"><Icon name="clock" />Opening hours</p>
          <table className="w-full text-left"><tbody>
            {DAY_ORDER.map((d) => { const h = s!.hours[d]; return (
              <tr key={d} className={`border-t border-line/10 ${d === today ? 'bg-accent/10' : ''}`}>
                <th scope="row" className="py-3 font-semibold">
                  {DAY_NAMES[d]}
                  {d === today && <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wider text-accent">Today</span>}
                </th>
                <td className="tnum py-3 text-right text-muted">{h.closed ? <span className="text-danger">Closed</span> : `${to12h(h.open)} – ${to12h(h.close)}`}</td>
              </tr>
            ); })}
          </tbody></table>
        </div>
      </Reveal>
    </section>
  );
}
