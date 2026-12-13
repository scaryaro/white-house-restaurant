'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, Reorder } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { can, useMe } from '@/lib/admin';
import { fromMinor, toMinor } from '@/lib/format';
import { useMoney } from '@/lib/hooks';
import { spring } from '@/lib/motion';
import { Category, MenuItem, Tag } from '@/lib/types';
import { FoodImage } from '../FoodImage';
import { Icon } from '../Icon';
import { Button, Dialog, EmptyState, Field, Input, Select, Skeleton, Switch, Textarea, toast } from '../ui';
import { PageHead } from './AdminShell';
import { ImageCropper } from './ImageCropper';

interface GroupForm { name: string; required: boolean; minSelect: number; maxSelect: number; choices: { name: string; price: string }[] }
interface ItemForm { id?: string; categoryId: string; name: string; description: string; price: string; imageUrl: string; isAvailable: boolean; isFeatured: boolean; tags: Tag[]; groups: GroupForm[] }
const TAGS: [Tag, string][] = [['veg', 'Vegetarian'], ['spicy', 'Spicy'], ['popular', 'Popular'], ['chef', 'Chef’s pick'], ['new', 'New']];
const blank = (categoryId: string): ItemForm => ({ categoryId, name: '', description: '', price: '', imageUrl: '', isAvailable: true, isFeatured: false, tags: [], groups: [] });
const toForm = (i: MenuItem): ItemForm => ({ id: i.id, categoryId: i.categoryId, name: i.name, description: i.description, price: fromMinor(i.priceMinor), imageUrl: i.imageUrl ?? '', isAvailable: i.isAvailable, isFeatured: i.isFeatured, tags: i.tags,
  groups: i.optionGroups.map((g) => ({ name: g.name, required: g.required, minSelect: g.minSelect, maxSelect: g.maxSelect, choices: g.choices.map((c) => ({ name: c.name, price: fromMinor(c.priceDeltaMinor) })) })) });

function ItemEditor({ form, setForm, cats, onClose, onSave, saving }: { form: ItemForm | null; setForm: (f: ItemForm) => void; cats: Category[]; onClose: () => void; onSave: () => void; saving: boolean }) {
  if (!form) return <Dialog open={false} onClose={onClose} title="">{null}</Dialog>;
  const set = <K extends keyof ItemForm>(k: K, v: ItemForm[K]) => setForm({ ...form, [k]: v });
  const setG = (i: number, g: Partial<GroupForm>) => set('groups', form.groups.map((x, k) => (k === i ? { ...x, ...g } : x)));
  const valid = form.name.trim().length >= 2 && form.price !== '' && Number(form.price) >= 0 && form.categoryId && form.groups.every((g) => g.name.trim() && g.choices.length && g.choices.every((c) => c.name.trim()) && g.minSelect <= g.maxSelect && g.maxSelect <= g.choices.length);
  return (
    <Dialog open onClose={onClose} title={form.id ? 'Edit dish' : 'New dish'} width="max-w-3xl" variant="right"
      footer={<div className="flex justify-end gap-3"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={saving} disabled={!valid} onClick={onSave}>{form.id ? 'Save changes' : 'Create dish'}</Button></div>}>
      <div className="space-y-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Name" htmlFor="n"><Input id="n" value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={120} /></Field>
          <Field label="Category" htmlFor="c"><Select id="c" value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        </div>
        <Field label="Description" htmlFor="d"><Textarea id="d" value={form.description} onChange={(e) => set('description', e.target.value)} maxLength={600} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Price" htmlFor="p" hint="Major units, e.g. 4500 or 4500.50"><Input id="p" type="number" min={0} step="0.01" inputMode="decimal" value={form.price} onChange={(e) => set('price', e.target.value)} /></Field>
          <div className="flex items-end gap-6 pb-1"><label className="flex items-center gap-3 text-sm font-bold"><Switch checked={form.isAvailable} onChange={(v) => set('isAvailable', v)} label="Available" />Available</label><label className="flex items-center gap-3 text-sm font-bold"><Switch checked={form.isFeatured} onChange={(v) => set('isFeatured', v)} label="Featured on home page" />Featured</label></div>
        </div>
        <ImageCropper value={form.imageUrl} aspect={4 / 3} onChange={(u) => set('imageUrl', u)} label="Photo (cropped to 4:3)" />
        <fieldset><legend className="label">Tags</legend><div className="flex flex-wrap gap-2">{TAGS.map(([t, l]) => <button type="button" key={t} className="chip" aria-pressed={form.tags.includes(t)} onClick={() => set('tags', form.tags.includes(t) ? form.tags.filter((x) => x !== t) : [...form.tags, t])}>{l}</button>)}</div></fieldset>
        <div>
          <div className="mb-3 flex items-center justify-between"><p className="font-display text-2xl">Options & extras</p><Button type="button" size="sm" variant="outline" onClick={() => set('groups', [...form.groups, { name: '', required: false, minSelect: 0, maxSelect: 1, choices: [{ name: '', price: '0' }] }])}><Icon name="plus" size={16} />Add group</Button></div>
          <div className="space-y-4">
            {form.groups.map((g, gi) => (
              <div key={gi} className="rounded-2xl border border-line/15 bg-surface/60 p-4">
                <div className="grid gap-3 sm:grid-cols-[1fr_auto]"><Input aria-label="Group name" placeholder="e.g. Size, Protein, Extras" value={g.name} onChange={(e) => setG(gi, { name: e.target.value })} /><Button type="button" variant="ghost" size="sm" className="text-danger" onClick={() => set('groups', form.groups.filter((_, k) => k !== gi))}><Icon name="trash" size={16} />Remove</Button></div>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm"><label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={g.required} className="accent-[rgb(var(--accent))]" onChange={(e) => setG(gi, { required: e.target.checked, minSelect: e.target.checked ? Math.max(1, g.minSelect) : 0 })} />Required</label>
                  <label className="flex items-center gap-2">Min<Input type="number" min={0} max={20} value={g.minSelect} onChange={(e) => setG(gi, { minSelect: Number(e.target.value) })} className="!w-16 !py-1.5" /></label>
                  <label className="flex items-center gap-2">Max<Input type="number" min={1} max={20} value={g.maxSelect} onChange={(e) => setG(gi, { maxSelect: Number(e.target.value) })} className="!w-16 !py-1.5" /></label></div>
                <ul className="mt-3 space-y-2">{g.choices.map((c, ci) => (
                  <li key={ci} className="flex gap-2"><Input aria-label="Choice name" placeholder="Choice" value={c.name} onChange={(e) => setG(gi, { choices: g.choices.map((x, k) => (k === ci ? { ...x, name: e.target.value } : x)) })} /><Input aria-label="Price change" type="number" step="0.01" placeholder="+0" value={c.price} onChange={(e) => setG(gi, { choices: g.choices.map((x, k) => (k === ci ? { ...x, price: e.target.value } : x)) })} className="!w-28" />
                    <button type="button" aria-label="Remove choice" className="px-2 text-muted hover:text-danger" disabled={g.choices.length === 1} onClick={() => setG(gi, { choices: g.choices.filter((_, k) => k !== ci) })}><Icon name="close" size={16} /></button></li>))}</ul>
                <button type="button" className="mt-3 text-sm font-bold text-accent" onClick={() => setG(gi, { choices: [...g.choices, { name: '', price: '0' }] })}>+ Add choice</button>
                {g.maxSelect > g.choices.length && <p className="mt-2 text-xs font-semibold text-danger">Max cannot exceed the number of choices.</p>}
              </div>))}
          </div>
        </div>
      </div>
    </Dialog>
  );
}

export function MenuManager() {
  const qc = useQueryClient();
  const role = useMe().data?.role;
  const manage = can.manage(role);
  const fmt = useMoney();
  const { data, isLoading } = useQuery({ queryKey: ['admin-menu'], queryFn: () => api<Category[]>('/admin/menu') });
  const [cats, setCats] = useState<Category[]>([]);
  const [sel, setSel] = useState<string>('all');
  const [picked, setPicked] = useState<string[]>([]);
  const [form, setForm] = useState<ItemForm | null>(null);
  const [catDlg, setCatDlg] = useState<{ id?: string; name: string; isActive: boolean } | null>(null);
  const [moveTo, setMoveTo] = useState('');
  useEffect(() => { if (data) setCats(data); }, [data]);
  const refresh = () => { qc.invalidateQueries({ queryKey: ['admin-menu'] }); qc.invalidateQueries({ queryKey: ['menu'] }); };
  const err = (e: unknown) => toast.error((e as ApiError).message);

  const saveItem = useMutation({
    mutationFn: (f: ItemForm) => { const body = { categoryId: f.categoryId, name: f.name.trim(), description: f.description.trim(), priceMinor: toMinor(f.price), imageUrl: f.imageUrl || null, isAvailable: f.isAvailable, isFeatured: f.isFeatured, tags: f.tags,
      optionGroups: f.groups.map((g) => ({ name: g.name.trim(), required: g.required, minSelect: g.required ? Math.max(1, g.minSelect) : g.minSelect, maxSelect: g.maxSelect, choices: g.choices.map((c) => ({ name: c.name.trim(), priceDeltaMinor: toMinor(c.price || 0) })) })) };
      return f.id ? api(`/admin/menu/items/${f.id}`, { method: 'PUT', body }) : api('/admin/menu/items', { method: 'POST', body }); },
    onSuccess: () => { toast.ok('Dish saved'); setForm(null); refresh(); }, onError: err,
  });
  const avail = useMutation({
    mutationFn: (v: { id: string; isAvailable: boolean }) => api(`/admin/menu/items/${v.id}/availability`, { method: 'PATCH', body: { isAvailable: v.isAvailable } }),
    onMutate: (v) => setCats((c) => c.map((x) => ({ ...x, items: x.items.map((i) => (i.id === v.id ? { ...i, isAvailable: v.isAvailable } : i)) }))), onSuccess: refresh, onError: (e) => { err(e); refresh(); },
  });
  const bulk = useMutation({
    mutationFn: (v: { action: string; categoryId?: string }) => api('/admin/menu/items/bulk', { method: 'POST', body: { ids: picked, ...v } }),
    onSuccess: () => { toast.ok('Updated'); setPicked([]); refresh(); }, onError: err,
  });
  const saveCat = useMutation({
    mutationFn: (c: NonNullable<typeof catDlg>) => (c.id ? api(`/admin/menu/categories/${c.id}`, { method: 'PUT', body: { name: c.name, isActive: c.isActive } }) : api('/admin/menu/categories', { method: 'POST', body: { name: c.name, isActive: c.isActive } })),
    onSuccess: () => { setCatDlg(null); refresh(); }, onError: err,
  });
  const delCat = useMutation({ mutationFn: (id: string) => api(`/admin/menu/categories/${id}`, { method: 'DELETE' }), onSuccess: () => { toast.ok('Category deleted'); setSel('all'); refresh(); }, onError: err });
  const reorder = (ids: string[]) => api('/admin/menu/categories/reorder', { method: 'PUT', body: { ids } }).then(refresh).catch(err);

  const items = useMemo(() => cats.filter((c) => sel === 'all' || c.id === sel).flatMap((c) => c.items.map((i) => ({ ...i, cat: c.name }))), [cats, sel]);
  const togglePick = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <>
      <PageHead title="Menu" sub={manage ? 'Categories, dishes, photos and options.' : 'You can mark dishes sold out or back on.'} actions={manage && <><Button variant="outline" onClick={() => setCatDlg({ name: '', isActive: true })}><Icon name="plus" size={18} />Category</Button><Button disabled={!cats.length} onClick={() => setForm(blank(sel !== 'all' ? sel : cats[0]?.id))}><Icon name="plus" size={18} />New dish</Button></>} />
      {isLoading ? <Skeleton className="h-96 !rounded-3xl" /> : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="min-w-0 rounded-3xl border border-line/10 bg-surface/80 p-3 backdrop-blur-xl">
            <button onClick={() => setSel('all')} aria-pressed={sel === 'all'} className={`mb-1 w-full rounded-xl px-4 py-3 text-left text-sm font-bold ${sel === 'all' ? 'bg-ink text-bg' : 'hover:bg-line/10'}`}>All dishes <span className="tnum float-right opacity-70">{cats.reduce((n, c) => n + c.items.length, 0)}</span></button>
            <Reorder.Group axis="y" values={cats} onReorder={setCats} className="space-y-1">
              {cats.map((c) => (
                <Reorder.Item key={c.id} value={c} dragListener={manage} onDragEnd={() => manage && reorder(cats.map((x) => x.id))} transition={spring} whileDrag={{ scale: 1.03, boxShadow: '0 12px 30px rgb(0 0 0 / .25)' }} className="list-none">
                  <div className={`group flex items-center gap-2 rounded-xl px-2 py-1 ${sel === c.id ? 'bg-ink text-bg' : 'hover:bg-line/10'}`}>
                    {manage && <span className="cursor-grab p-1 opacity-50" aria-hidden="true"><Icon name="drag" size={16} /></span>}
                    <button className="flex-1 truncate py-2 text-left text-sm font-bold" aria-pressed={sel === c.id} onClick={() => setSel(c.id)}>{c.name}{!c.isActive && <span className="ml-2 text-[10px] uppercase opacity-70">hidden</span>}</button>
                    <span className="tnum text-xs opacity-70">{c.items.length}</span>
                    {manage && <button aria-label={`Edit ${c.name}`} className="p-1 opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100" onClick={() => setCatDlg({ id: c.id, name: c.name, isActive: c.isActive })}><Icon name="edit" size={15} /></button>}
                  </div>
                </Reorder.Item>))}
            </Reorder.Group>
            {manage && <p className="mt-3 px-2 text-xs text-muted">Drag to reorder how sections appear on the site.</p>}
          </aside>

          <section className="min-w-0">
            <AnimatePresence>{manage && picked.length > 0 && (
              <motion.div initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} className="sticky top-2 z-20 mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-brass bg-raised p-3 shadow-glow">
                <b className="px-2 text-sm">{picked.length} selected</b>
                <Button size="sm" variant="outline" onClick={() => bulk.mutate({ action: 'available' })}>Mark available</Button><Button size="sm" variant="outline" onClick={() => bulk.mutate({ action: 'unavailable' })}>Mark sold out</Button>
                <Button size="sm" variant="outline" onClick={() => bulk.mutate({ action: 'feature' })}>Feature</Button><Button size="sm" variant="outline" onClick={() => bulk.mutate({ action: 'unfeature' })}>Unfeature</Button>
                <Select aria-label="Move to category" value={moveTo} onChange={(e) => { setMoveTo(''); if (e.target.value) bulk.mutate({ action: 'move', categoryId: e.target.value }); }} className="!w-44 !py-1.5 text-sm"><option value="">Move to…</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
                <Button size="sm" variant="danger" onClick={() => { if (confirm(`Delete ${picked.length} dishes? This cannot be undone.`)) bulk.mutate({ action: 'delete' }); }}>Delete</Button><button className="ml-auto px-2 text-sm font-bold text-muted" onClick={() => setPicked([])}>Clear</button>
              </motion.div>)}</AnimatePresence>
            {items.length === 0 ? <EmptyState title="No dishes yet." body={cats.length ? 'Add your first dish to this section.' : 'Create a category first, then add dishes.'} /> : (
              <div className="overflow-hidden rounded-3xl border border-line/10 bg-surface/80 backdrop-blur-xl"><ul className="divide-y divide-line/10">
                {items.map((i) => (
                  <motion.li key={i.id} layout className="flex items-center gap-4 p-4">
                    {manage && <input type="checkbox" aria-label={`Select ${i.name}`} checked={picked.includes(i.id)} onChange={() => togglePick(i.id)} className="h-4 w-4 accent-[rgb(var(--accent))]" />}
                    <FoodImage src={i.imageUrl} name={i.name} className="h-16 w-20 shrink-0 rounded-xl" sizes="80px" />
                    <div className="min-w-0 flex-1"><p className="truncate font-bold">{i.name}{i.isFeatured && <Icon name="star" size={14} className="ml-2 inline text-gold" fill="currentColor" />}</p><p className="truncate text-xs text-muted">{i.cat} · {i.optionGroups.length} option group{i.optionGroups.length === 1 ? '' : 's'}</p></div>
                    <p className="tnum hidden font-bold sm:block">{fmt(i.priceMinor)}</p>
                    <label className="flex items-center gap-2 text-xs font-bold"><Switch checked={i.isAvailable} onChange={(v) => avail.mutate({ id: i.id, isAvailable: v })} label={`${i.name} available`} /><span className="hidden w-14 md:block">{i.isAvailable ? 'Available' : 'Sold out'}</span></label>
                    {manage && <button aria-label={`Edit ${i.name}`} className="grid h-10 w-10 place-items-center rounded-full hover:bg-line/10" onClick={() => setForm(toForm(i))}><Icon name="edit" size={18} /></button>}
                  </motion.li>))}
              </ul></div>)}
          </section>
        </div>
      )}
      <ItemEditor form={form} setForm={setForm as (f: ItemForm) => void} cats={cats} onClose={() => setForm(null)} saving={saveItem.isPending} onSave={() => form && saveItem.mutate(form)} />
      <Dialog open={!!catDlg} onClose={() => setCatDlg(null)} title={catDlg?.id ? 'Edit category' : 'New category'}
        footer={<div className="flex justify-between">{catDlg?.id ? <Button variant="ghost" className="text-danger" onClick={() => { if (confirm('Delete this category? It must be empty.')) { delCat.mutate(catDlg.id!); setCatDlg(null); } }}>Delete</Button> : <span />}<Button loading={saveCat.isPending} disabled={!catDlg || catDlg.name.trim().length < 2} onClick={() => catDlg && saveCat.mutate(catDlg)}>Save</Button></div>}>
        {catDlg && <div className="space-y-5"><Field label="Name" htmlFor="cn"><Input id="cn" value={catDlg.name} onChange={(e) => setCatDlg({ ...catDlg, name: e.target.value })} maxLength={60} /></Field><label className="flex items-center gap-3 text-sm font-bold"><Switch checked={catDlg.isActive} onChange={(v) => setCatDlg({ ...catDlg, isActive: v })} label="Visible on the site" />Visible on the site</label></div>}
      </Dialog>
    </>
  );
}
