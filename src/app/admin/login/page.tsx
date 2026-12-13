'use client';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useSettings } from '@/lib/hooks';
import { Logo } from '@/components/SiteChrome';
import { Button, Field, Input } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { ease } from '@/lib/motion';

export default function AdminLogin() {
  const router = useRouter();
  const qc = useQueryClient();
  const { data: settings } = useSettings();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try { await api('/admin/auth/login', { method: 'POST', body: { email, password } }); qc.removeQueries({ queryKey: ['me'] }); router.replace('/admin'); }
    catch (err) { const a = err as ApiError; setError(a.status === 429 ? 'Too many attempts. Wait a few minutes and try again.' : a.status === 401 ? 'Incorrect email or password.' : a.message); setBusy(false); }
  };
  return (
    <main className="relative grid min-h-[100dvh] overflow-hidden lg:grid-cols-2">
      <div className="ambient"><i style={{ width: 520, height: 520, left: '-10%', top: '-10%', background: 'rgb(var(--accent))' }} /><i style={{ width: 460, height: 460, right: '-8%', bottom: '-12%', background: 'rgb(var(--brass))', animationDelay: '-8s' }} /></div>
      <section className="relative z-10 hidden flex-col justify-between p-14 lg:flex">
        <Logo logoImage={settings?.brand.logoImage} />
        <div>
          <motion.h1 initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease }} className="font-display text-6xl leading-[0.9] xl:text-7xl">The <em className="text-brass">pass</em>,<br />in your hands.</motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-6 max-w-md text-lg text-muted">Verify payments, move orders through the kitchen and watch the day unfold in real time.</motion.p>
        </div>
        <p className="text-sm text-muted">Staff area · authorised use only</p>
      </section>
      <section className="relative z-10 grid place-items-center p-6">
        <motion.form onSubmit={submit} initial={{ opacity: 0, y: 30, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, ease }} className="w-full max-w-md space-y-5 rounded-3xl border border-line/15 bg-surface p-6 shadow-2xl md:space-y-6 md:p-10" noValidate>
          <div className="lg:hidden"><Logo logoImage={settings?.brand.logoImage} /></div>
          <div><h2 className="font-display text-3xl md:text-4xl">Sign in</h2><p className="mt-1 text-sm text-muted">Use the account your owner created for you.</p></div>
          <Field label="Email" htmlFor="email"><Input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></Field>
          <Field label="Password" htmlFor="pw">
            <div className="relative"><Input id="pw" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required className="pr-12" />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"><Icon name="eye" size={18} /></button></div>
          </Field>
          {error && <motion.p initial={{ x: -8 }} animate={{ x: [0, -8, 8, -4, 4, 0] }} role="alert" className="rounded-xl bg-danger/10 p-3 text-sm font-semibold text-danger">{error}</motion.p>}
          <Button type="submit" loading={busy} className="w-full !py-4" disabled={!email || !password}>Enter the House <Icon name="arrow" size={18} /></Button>
        </motion.form>
      </section>
    </main>
  );
}
