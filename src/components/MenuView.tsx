'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCart, useUI } from '@/lib/cart';
import { useMenu, useMoney } from '@/lib/hooks';
import { ease, spring } from '@/lib/motion';
import { Category, MenuItem, Tag } from '@/lib/types';
import { lenis } from './SmoothScroll';
import { FoodImage } from './FoodImage';
import { Icon } from './Icon';
import { ItemSheet } from './ItemSheet';
import { Button, EmptyState, Input, Skeleton, toast } from './ui';

const needsChoice = (i: MenuItem) => i.optionGroups.some((g) => g.required && g.minSelect >= 0);

function ItemCard({ item, index, eager = false }: { item: MenuItem; index: number; eager?: boolean }) {
  const fmt = useMoney();
  const openItem = useUI((s) => s.openItem);
  const add = useCart((s) => s.add);
  const quick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (needsChoice(item)) return openItem(item.id);
    add({ itemId: item.id, name: item.name, basePriceMinor: item.priceMinor, imageUrl: item.imageUrl, qty: 1, note: '', choices: [] });
    toast.ok(`${item.name} added`);
  };
  return (
    <motion.article layout initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-5% 0px' }} transition={{ duration: 0.7, ease, delay: (index % 3) * 0.06 }}
      className="group relative cursor-pointer" onClick={() => openItem(item.id)} data-cursor>
      <div className={`relative aspect-[4/3] overflow-hidden rounded-2xl border border-line/15 ${!item.isAvailable ? 'grayscale' : ''}`}>
        <FoodImage src={item.imageUrl} name={item.name} priority={eager} className="h-full w-full transition-transform duration-[900ms] [transition-timing-function:var(--ease)] group-hover:scale-[1.06]" sizes="(max-width: 768px) 92vw, (max-width: 1280px) 45vw, 30vw" />
        <div className="absolute left-3 top-3 flex gap-1.5">
          {item.tags.includes('popular') && <span className="inline-flex items-center gap-1 rounded-full bg-bg/90 px-2.5 py-1 text-[11px] font-bold backdrop-blur"><Icon name="star" size={11} className="text-gold" fill="currentColor" />Popular</span>}
          {item.tags.includes('spicy') && <span className="grid h-7 w-7 place-items-center rounded-full bg-flame text-flame-ink" title="Spicy"><Icon name="flame" size={14} /></span>}
          {item.tags.includes('veg') && <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-accent-ink" title="Vegetarian"><Icon name="leaf" size={14} /></span>}
        </div>
        {!item.isAvailable && <div className="absolute inset-0 grid place-items-center bg-bg/70 backdrop-blur-sm"><span className="rounded-full bg-ink px-4 py-1.5 text-sm font-bold text-bg">Sold out</span></div>}
        <button onClick={quick} disabled={!item.isAvailable} aria-label={`Add ${item.name}`} className="absolute bottom-3 right-3 grid h-12 w-12 place-items-center rounded-full bg-bg text-ink shadow-soft transition-all hover:bg-accent hover:text-accent-ink disabled:hidden">
          <Icon name="plus" />
        </button>
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0"><h3 className="font-display text-2xl leading-tight">{item.name}</h3><p className="mt-1 line-clamp-2 text-sm text-muted">{item.description}</p></div>
        <p className="tnum shrink-0 font-display text-xl">{fmt(item.priceMinor)}</p>
      </div>
    </motion.article>
  );
}

export function MenuView({ initial }: { initial: Category[] | null }) {
  const { data, isLoading, isError, refetch } = useMenu(initial);
  const fmt = useMoney();
  const params = useSearchParams();
  const router = useRouter();
  const openItem = useUI((s) => s.openItem);
  const [q, setQ] = useState('');
  const [tags, setTags] = useState<Tag[]>([]);
  const all = useMemo(() => (data ?? []).flatMap((c) => c.items), [data]);
  const maxPrice = useMemo(() => Math.max(0, ...all.map((i) => i.priceMinor)), [all]);
  const [cap, setCap] = useState<number | null>(null);
  const limit = cap ?? maxPrice;
  const [active, setActive] = useState('');
  const railRef = useRef<HTMLDivElement>(null);

  const cats = useMemo(() => (data ?? []).map((c) => ({
    ...c, items: c.items.filter((i) => (!q || (i.name + ' ' + i.description).toLowerCase().includes(q.toLowerCase())) && tags.every((t) => i.tags.includes(t)) && i.priceMinor <= limit),
  })).filter((c) => c.items.length), [data, q, tags, limit]);

  useEffect(() => { const id = params.get('item'); if (id && all.some((i) => i.id === id)) { openItem(id); router.replace('/menu', { scroll: false }); } }, [params, all, openItem, router]);
  useEffect(() => { if (location.hash && data) setTimeout(() => scrollTo(location.hash.slice(1)), 350); /* eslint-disable-next-line */ }, [!!data]);

  // scroll-spy
  useEffect(() => {
    const els = cats.map((c) => document.getElementById(c.slug)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const io = new IntersectionObserver((entries) => { const v = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (v) setActive(v.target.id); }, { rootMargin: '-130px 0px -65% 0px' });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [cats]);
  useEffect(() => { railRef.current?.querySelector<HTMLElement>(`[data-slug="${active}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }, [active]);

  const scrollTo = useCallback((slug: string) => {
    const el = document.getElementById(slug); if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -130 }); else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 130, behavior: 'smooth' });
  }, []);
  const toggleTag = (t: Tag) => setTags((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]));
  const filtered = q || tags.length || limit < maxPrice;

  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-10 pt-28 md:px-10 md:pt-32">
      <header className="mb-10 grid gap-6 md:grid-cols-12 md:items-end">
        <h1 className="font-display text-6xl font-extrabold leading-[0.9] md:col-span-7 md:text-8xl">The <em className="text-gradient not-italic">menu.</em></h1>
        <p className="max-w-md text-muted md:col-span-5 md:justify-self-end">Cooked to order. Pay by bank transfer at checkout and upload your receipt. We start once it is verified.</p>
      </header>

      <div className="sticky top-[60px] z-30 -mx-5 border-y border-line/10 bg-bg/90 px-5 py-3 backdrop-blur-md md:-mx-10 md:px-10">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-3 lg:flex-row lg:items-center">
          <div ref={railRef} role="tablist" aria-label="Menu sections" className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto lg:flex-1">
            {(data ?? []).filter((c) => cats.some((x) => x.id === c.id)).map((c) => (
              <button key={c.id} data-slug={c.slug} role="tab" aria-selected={active === c.slug} onClick={() => scrollTo(c.slug)} className={`relative shrink-0 rounded-full px-4 py-2 text-sm font-bold transition-colors ${active === c.slug ? 'text-bg' : 'text-ink/70 hover:text-ink'}`}>
                {active === c.slug && <motion.span layoutId="rail" transition={spring} className="absolute inset-0 rounded-full bg-ink" />}
                <span className="relative">{c.name}</span>
              </button>
            ))}
          </div>
          <div className="relative lg:w-72"><Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><Input aria-label="Search the menu" placeholder="Search dishes" value={q} onChange={(e) => setQ(e.target.value)} className="!rounded-full !py-2.5 pl-10" /></div>
        </div>
        <div className="mx-auto mt-3 flex max-w-[1400px] flex-wrap items-center gap-2">
          {(['veg', 'spicy', 'popular'] as Tag[]).map((t) => <button key={t} className="chip capitalize" aria-pressed={tags.includes(t)} onClick={() => toggleTag(t)}>{t === 'veg' ? 'Vegetarian' : t}</button>)}
          {maxPrice > 0 && <label className="ml-1 flex items-center gap-3 text-sm font-semibold"><span className="text-muted">Up to</span><input type="range" min={0} max={maxPrice} step={50000} value={limit} onChange={(e) => setCap(Number(e.target.value))} aria-label="Maximum price" className="w-32 accent-[rgb(var(--accent))]" /><span className="tnum w-20">{fmt(limit)}</span></label>}
          {filtered && <button className="ml-auto text-sm font-bold text-accent underline underline-offset-4" onClick={() => { setQ(''); setTags([]); setCap(null); }}>Clear filters</button>}
        </div>
      </div>

      {isLoading && <div className="mt-12 grid gap-8 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <div key={i}><Skeleton className="aspect-[4/3] !rounded-2xl" /><Skeleton className="mt-4 h-6 w-2/3" /><Skeleton className="mt-2 h-4 w-full" /></div>)}</div>}
      {isError && <div className="mt-12"><EmptyState title="The menu would not load." body="Check your connection and try again." action={<Button onClick={() => refetch()}>Retry</Button>} /></div>}
      {!isLoading && !isError && cats.length === 0 && <div className="mt-12"><EmptyState title="No dishes match." body="Try removing a filter or searching for something else." action={<Button variant="outline" onClick={() => { setQ(''); setTags([]); setCap(null); }}>Clear filters</Button>} /></div>}

      <AnimatePresence mode="popLayout">
        {cats.map((c, ci) => (
          <section key={c.id} id={c.slug} className="scroll-mt-36 pt-14">
            <div className="mb-8 flex items-baseline gap-4 border-b border-line/15 pb-4"><h2 className="font-display text-4xl md:text-5xl">{c.name}</h2><span className="tnum text-sm text-muted">{c.items.length}</span></div>
            <div className="grid gap-x-7 gap-y-12 md:grid-cols-2 xl:grid-cols-3">{c.items.map((it, i) => <ItemCard key={it.id} item={it} index={i} eager={ci === 0 && i < 2} />)}</div>
          </section>
        ))}
      </AnimatePresence>
      <ItemSheet items={all} />
    </div>
  );
}
