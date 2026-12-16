'use client';
import { motion, useScroll, useTransform } from 'framer-motion';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { DAY_NAMES, DAY_ORDER, to12h } from '@/lib/format';
import { todayHours, useMenu, useSettings } from '@/lib/hooks';
import { useReduced } from '@/lib/motion';
import { Category } from '@/lib/types';
import { FoodImage } from '../FoodImage';
import { Icon } from '../Icon';
import { Magnetic, Marquee, Reveal } from '../motion-kit';

export function WhyChoose() {
  const reasons = [
    { icon: 'flame', title: 'Delicious food', body: 'Freshly prepared, full of flavour.' },
    { icon: 'clock', title: 'Fast service', body: 'Quick, reliable ordering from our kitchen.' },
    { icon: 'bike', title: 'Delivery & pickup', body: 'Choose what is most convenient for you.' },
    { icon: 'shield', title: 'Safe & hygienic', body: 'A clean, welcoming experience from order to table.' },
  ];
  return (
    <section id="why-us" className="home-benefits scroll-mt-24 border-b border-white/10 bg-bg py-5 text-ink md:py-6">
      <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-y-4 px-5 sm:gap-5 md:px-10 lg:grid-cols-4">
          {reasons.map((reason, i) => (
            <Reveal key={reason.title} delay={i * 0.04} className={i % 2 === 1 ? 'border-l border-white/20 pl-4 sm:pl-6 lg:pl-8' : i === 2 ? 'pr-3 lg:border-l lg:border-white/20 lg:pl-8' : 'pr-3'}>
              <article className="flex h-full items-center gap-3 sm:gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center text-accent sm:h-12 sm:w-12"><Icon name={reason.icon} size={25} /></span>
                <div>
                  <h3 className="font-display text-sm font-bold leading-tight text-white sm:text-base">{reason.title}</h3>
                  <p className="mt-1 text-[11px] leading-snug text-white/65 sm:text-xs">{reason.body}</p>
                </div>
              </article>
            </Reveal>
          ))}
      </div>
    </section>
  );
}

export function HowItWorks() {
  const { data: s } = useSettings();
  const acct = s!.bank.accountNumber || '0000000000';
  return (
    <section id="how" className="mx-auto max-w-[1400px] scroll-mt-24 px-5 py-16 md:px-10 md:py-24">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
          <Reveal><p className="label !text-brass-ink">How ordering works</p></Reveal>
          <Reveal delay={0.05}><h2 className="display-2">Three steps. <em className="text-gradient accent-serif">No card</em> required.</h2></Reveal>
          <Reveal delay={0.1}><p className="mt-5 max-w-md text-base leading-relaxed text-muted md:text-lg">We take payment the old-fashioned, reliable way: a bank transfer. You send it, show us the receipt, and we get cooking.</p></Reveal>
        </div>
        <ol className="space-y-5 lg:col-span-7">
          <Reveal as="li"><div className="flex gap-4 border-t border-line/20 pt-6 md:gap-6 md:pt-8"><span className="font-display text-4xl leading-none text-line/40 md:text-6xl">01</span><div><h3 className="display-3">Choose your food</h3><p className="mt-2 max-w-md text-sm leading-6 text-muted md:text-[15px]">Build your order from the menu. Pick sizes and extras, choose delivery or pickup, and set a time if you are planning ahead.</p></div></div></Reveal>
          <Reveal as="li" delay={0.05}>
            <div className="relative overflow-hidden rounded-3xl border border-accent/25 bg-surface p-5 text-ink shadow-[0_24px_60px_-40px_rgb(var(--accent)/.45)] md:ml-8 md:p-8">
              <div className="relative flex gap-4 md:gap-6"><span className="font-display text-4xl leading-none text-line/40 md:text-6xl">02</span>
                <div><h3 className="display-3">Transfer, then show us</h3><p className="mt-2 max-w-md text-sm leading-6 text-muted md:text-[15px]">At checkout you will see our account number and the exact amount. Make the transfer in your banking app, then upload the receipt screenshot with your order.</p></div></div>
              <div className="relative mt-6 grid gap-3 rounded-2xl border border-line/10 bg-bg p-4 sm:grid-cols-3 sm:p-5">
                <div><p className="text-[10px] font-bold uppercase tracking-widest text-brass">Bank</p><p className="mt-1 text-sm font-semibold">{s!.bank.bankName || 'Shown at checkout'}</p></div>
                <div><p className="text-[10px] font-bold uppercase tracking-widest text-brass">Account</p><p className="tnum mt-1 text-sm font-semibold tracking-widest">••••••{acct.slice(-4)}</p></div>
                <div><p className="text-[10px] font-bold uppercase tracking-widest text-brass">Proof</p><p className="mt-1 flex items-center gap-2 text-sm font-semibold"><Icon name="upload" size={15} /> Receipt upload</p></div>
              </div>
            </div>
          </Reveal>
          <Reveal as="li" delay={0.05}><div className="flex gap-4 border-t border-line/20 pt-6 md:gap-6 md:pt-8"><span className="font-display text-4xl leading-none text-line/40 md:text-6xl">03</span><div><h3 className="display-3">Watch it come together</h3><p className="mt-2 max-w-md text-sm leading-6 text-muted md:text-[15px]">We verify your payment, then you can follow the order live: confirmed, preparing, ready or on its way. Your order code is all you need.</p></div></div></Reveal>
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
    <section className="relative overflow-hidden border-y border-line/10 bg-surface py-16 text-ink md:py-24">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-5 md:px-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <Reveal><p className="label !text-brass">The menu</p></Reveal>
          <Reveal delay={0.05}><h2 className="display-2 mt-2 max-w-xl">Pick a <em className="text-gradient accent-serif">section.</em> We&apos;ll do the rest.</h2></Reveal>
          <ul className="mt-8">
            {cats.map((c) => (
              <li key={c.id} onMouseEnter={() => setHover(c.id)} onFocus={() => setHover(c.id)} className="border-t border-line/10 last:border-b">
                <Link href={`/menu#${c.slug}`} data-cursor className="group flex items-baseline justify-between gap-3 py-4 md:gap-6 md:py-6">
                  <span className="font-display text-2xl leading-none transition-transform duration-500 [transition-timing-function:var(--ease)] group-hover:translate-x-2 md:text-4xl">{c.name}</span>
                  <span className="flex shrink-0 items-center gap-2 text-xs text-muted md:gap-4 md:text-sm"><span className="tnum">{c.items.length} dishes</span><Icon name="arrow" className="-translate-x-2 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" /></span>
                </Link>
              </li>
            ))}
          </ul>
          <Reveal delay={0.1}>
            <Link href="/menu" data-cursor className="group mt-8 inline-flex items-center gap-3 text-sm font-semibold">
              <span className="ink-underline">Explore the full menu</span>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-accent text-accent-ink transition-transform duration-500 group-hover:-rotate-45"><Icon name="arrow" size={17} /></span>
            </Link>
          </Reveal>
        </div>
        <div className="hidden lg:col-span-5 lg:block">
          <div className="sticky top-28">
            <motion.div key={active.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }} className="arch relative aspect-[4/5] overflow-hidden border border-line/10">
              <FoodImage src={active.items[0]?.imageUrl} name={active.items[0]?.name || active.name} className="h-full w-full" sizes="40vw" />
            </motion.div>
            <p className="mt-3 text-center font-display text-lg font-medium text-muted">{active.items[0]?.name}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function About() {
  const { data: s } = useSettings();
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReduced();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], reduced ? ['0%', '0%'] : ['8%', '-8%']);
  return (
    <section id="about" ref={ref} className="home-about mx-auto grid max-w-[1400px] scroll-mt-24 items-center gap-10 px-5 py-16 md:px-10 md:py-24 lg:grid-cols-12 lg:gap-14">
      <div className="lg:col-span-5">
        <div className="about-photo-frame relative mx-auto aspect-[4/3] w-full max-w-md overflow-hidden rounded-[2rem] border border-line/15 shadow-soft lg:max-w-none">
          <motion.div style={{ y }} className="absolute inset-[-10%]"><FoodImage src={s!.brand.aboutImage || s!.brand.heroImage} name="White House Eatery dining room" className="h-full w-full" sizes="40vw" /></motion.div>
        </div>
      </div>
      <div className="lg:col-span-7 lg:pl-10">
        <Reveal><p className="label !text-brass-ink">About us</p></Reveal>
        <Reveal delay={0.05}><h2 className="display-2">More than a restaurant — <em className="text-gradient accent-serif">a place for good food and great vibes.</em></h2></Reveal>
        <Reveal delay={0.1}><p className="mt-5 max-w-xl text-base leading-relaxed text-muted md:text-lg">At White House Eatery, we bring freshly prepared Nigerian favourites, easy online ordering and a warm welcome together around one table.</p></Reveal>
        <div className="mt-6 grid max-w-2xl grid-cols-3 gap-2 sm:gap-3">
          {[
            ['dish', 'Quality food', 'Fresh and flavourful'],
            ['spark', 'Friendly service', 'Here to make it easy'],
            ['shield', 'Your satisfaction', 'Always our priority'],
          ].map(([icon, title, detail]) => (
            <div key={title} className="rounded-xl border border-line/10 bg-white/65 px-2 py-3 text-center sm:px-3 sm:py-4">
              <Icon name={icon} size={19} className="mx-auto text-accent" />
              <p className="mt-1.5 text-[11px] font-bold leading-tight sm:text-xs">{title}</p>
              <p className="mt-1 text-[10px] leading-tight text-muted sm:text-[11px]">{detail}</p>
            </div>
          ))}
        </div>
        <Reveal delay={0.15}><Link href="/#why-us" className="btn btn-primary mt-5 !rounded-full text-sm">Learn more <Icon name="arrow" size={16} /></Link></Reveal>
      </div>
    </section>
  );
}

export function Reviews() {
  return (
    <section className="border-y border-line/10 py-14 md:py-20">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-5 md:flex-row md:items-center md:justify-between md:gap-8 md:px-10">
        <div className="max-w-2xl">
          <Reveal><p className="label !text-brass-ink">Customer stories</p></Reveal>
          <Reveal delay={0.05}><h2 className="display-2">Your experience <em className="text-gradient accent-serif">matters.</em></h2></Reveal>
          <Reveal delay={0.1}><p className="mt-3 max-w-xl text-sm leading-6 text-muted md:text-base">We don&apos;t have verified customer reviews to share yet. When you have ordered, we would love to hear from you.</p></Reveal>
        </div>
        <Link href="/#visit" className="btn btn-outline w-fit text-sm">Get in touch <Icon name="arrow" size={16} /></Link>
      </div>
    </section>
  );
}

export function Gallery({ menu }: { menu: Category[] | null }) {
  const { data } = useMenu(menu);
  const { data: settings } = useSettings();
  const configured = [
    ...(settings?.brand.heroImage ? [{ src: settings.brand.heroImage, name: 'White House dining' }] : []),
    ...(settings?.brand.aboutImage ? [{ src: settings.brand.aboutImage, name: 'From the White House kitchen' }] : []),
    ...(data ?? []).flatMap((category) => category.items
      .flatMap((item) => item.imageUrl ? [{ src: item.imageUrl, name: item.name }] : [])),
  ];
  const images = Array.from(new Map(configured.map((image) => [image.src, image])).values()).slice(0, 6);
  if (!images.length) return null;
  return (
    <section className="mx-auto max-w-[1400px] px-5 py-14 md:px-10 md:py-20">
      <Reveal><p className="label !text-brass-ink">A look inside</p></Reveal>
      <Reveal delay={0.05}><h2 className="display-2">Made for the <em className="text-gradient accent-serif">table.</em></h2></Reveal>
      <div className="mt-7 grid grid-cols-2 gap-2 sm:gap-3 md:mt-9 md:grid-cols-3 md:gap-4">
        {images.map((image, i) => (
          <figure key={image.src} className={`overflow-hidden rounded-xl bg-surface sm:rounded-2xl ${i === 0 ? 'row-span-2 aspect-[3/4]' : 'aspect-[4/3]'}`}>
            <FoodImage src={image.src} name={image.name} className="h-full w-full transition-transform duration-700 hover:scale-[1.03]" sizes="(max-width: 768px) 48vw, 32vw" />
          </figure>
        ))}
      </div>
    </section>
  );
}

export function OrderBanner() {
  return (
    <section className="relative overflow-hidden bg-accent text-accent-ink">
      <div className="grain absolute inset-0" />
      <div aria-hidden="true" className="absolute -left-24 -top-24 h-80 w-80 rounded-full border border-accent-ink/15" />
      <div aria-hidden="true" className="absolute -bottom-40 right-[-6rem] h-[30rem] w-[30rem] rounded-full border border-accent-ink/15" />
      <div className="relative mx-auto flex max-w-[1400px] flex-col gap-8 px-5 py-16 md:px-10 md:py-24 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
        <div>
          <Reveal><p className="label !text-accent-ink/60">From our fire to your table</p></Reveal>
          <Reveal delay={0.05}><h2 className="display-1 mt-2 font-extrabold leading-[0.92]">Hungry <em className="accent-serif">yet?</em></h2></Reveal>
          <Reveal delay={0.1}><p className="mt-5 max-w-lg text-base text-accent-ink/75 md:text-lg">Order in a few taps. Pay by transfer, upload your receipt, and follow your food from the kitchen to your door.</p></Reveal>
        </div>
        <Reveal delay={0.15} className="shrink-0">
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-4">
            <Magnetic><Link href="/menu" className="btn bg-bg text-ink !px-6 !py-3.5 text-sm hover:!bg-surface sm:text-base">Build your order <Icon name="arrow" size={17} /></Link></Magnetic>
            <Link href="/#how" className="ink-underline text-center text-sm font-semibold text-accent-ink/80 sm:text-left">How ordering works</Link>
          </div>
        </Reveal>
      </div>
      <Marquee className="relative border-t border-accent-ink/15 py-3.5 font-display text-base font-medium text-accent-ink/60 md:text-lg" items={['No card needed', 'Bank transfer', 'Delivery or pickup', 'Cooked to order']} />
    </section>
  );
}

export function Visit() {
  const { data: s } = useSettings();
  const st = s!.store;
  const today = todayHours(s!).day;
  const maps = st.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(st.address)}` : null;
  return (
    <section id="visit" className="mx-auto grid max-w-[1400px] scroll-mt-24 gap-10 px-5 py-16 md:px-10 md:py-24 lg:grid-cols-12 lg:gap-14">
      <div className="lg:col-span-6">
        <Reveal><p className="label !text-brass-ink">Visit & contact</p></Reveal>
        <Reveal delay={0.05}><h2 className="display-2">Come to the <em className="text-gradient accent-serif">door.</em></h2></Reveal>
        <Reveal delay={0.1}>
          <div className="mt-7 space-y-4 text-base md:text-lg">
            <p className="flex gap-3"><Icon name="pin" className="mt-1 shrink-0 text-accent" />{st.address || 'Our address will appear here once it is set in the admin.'}</p>
            {st.phone && <p className="flex gap-3"><Icon name="phone" className="mt-1 shrink-0 text-accent" /><a href={`tel:${st.phone}`} className="ink-underline">{st.phone}</a></p>}
            {st.whatsapp && <p className="flex gap-3"><Icon name="bell" className="mt-1 shrink-0 text-accent" /><a href={`https://wa.me/${st.whatsapp.replace(/\D/g, '')}`} className="ink-underline">WhatsApp us</a></p>}
            {st.email && <p><a href={`mailto:${st.email}`} className="ink-underline break-words">{st.email}</a></p>}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            {maps && <a href={maps} target="_blank" rel="noreferrer" className="btn btn-outline text-sm">Open in Maps <Icon name="external" size={15} /></a>}
            <Magnetic><Link href="/menu" className="btn btn-primary text-sm">Order for delivery</Link></Magnetic>
          </div>
        </Reveal>
      </div>
      <Reveal className="lg:col-span-6" delay={0.1}>
        <div className="rounded-3xl border border-line/10 bg-surface p-5 md:p-8">
          <p className="mb-4 flex items-center gap-2 font-display text-xl md:text-2xl"><Icon name="clock" />Opening hours</p>
          <table className="w-full text-left text-sm">
            <tbody>
              {DAY_ORDER.map((d) => { const h = s!.hours[d]; return (
                <tr key={d} className={`border-t border-line/10 ${d === today ? 'bg-accent/10' : ''}`}>
                  <th scope="row" className="py-2.5 font-semibold">
                    {DAY_NAMES[d]}
                    {d === today && <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 align-middle text-[9px] font-bold uppercase tracking-wider text-accent">Today</span>}
                  </th>
                  <td className="tnum py-2.5 text-right text-muted">{h.closed ? <span className="text-danger">Closed</span> : `${to12h(h.open)} – ${to12h(h.close)}`}</td>
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      </Reveal>
    </section>
  );
}
