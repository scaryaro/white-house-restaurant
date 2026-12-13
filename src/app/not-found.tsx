import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="grid min-h-[100dvh] place-items-center px-5 py-16">
      <div className="glass relative w-full max-w-lg overflow-hidden rounded-[2rem] p-8 text-center md:p-12">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-accent/20 blur-3xl" />
        <p className="font-display text-7xl font-extrabold leading-none text-gradient">404</p>
        <h1 className="mt-5 font-display text-3xl">This table is not set.</h1>
        <p className="mx-auto mt-3 max-w-sm text-muted">The page you were looking for has moved or never existed. The kitchen is still open.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/menu" className="btn btn-primary">See the menu</Link>
          <Link href="/" className="btn btn-outline">Back home</Link>
        </div>
      </div>
    </main>
  );
}
