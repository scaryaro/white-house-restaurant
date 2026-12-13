import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="grid min-h-[100dvh] place-items-center px-5 py-16">
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-line/15 bg-surface p-6 text-center shadow-soft md:p-10">
        <p className="font-display text-6xl font-extrabold leading-none text-gradient md:text-7xl">404</p>
        <h1 className="mt-4 font-display text-2xl md:text-3xl">This table is not set.</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm text-muted md:text-base">The page you were looking for has moved or never existed. The kitchen is still open.</p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/menu" className="btn btn-primary">See the menu</Link>
          <Link href="/" className="btn btn-outline">Back home</Link>
        </div>
      </div>
    </main>
  );
}
