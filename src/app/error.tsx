'use client';
import { useEffect } from 'react';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="grid min-h-[100dvh] place-items-center px-5 py-16">
      <div className="glass relative w-full max-w-lg overflow-hidden rounded-[2rem] p-8 text-center md:p-12">
        <div aria-hidden="true" className="pointer-events-none absolute -left-16 -bottom-20 h-56 w-56 rounded-full bg-danger/15 blur-3xl" />
        <p className="label !text-danger">Something went wrong</p>
        <h1 className="mt-2 font-display text-4xl leading-tight">The kitchen hit a snag.</h1>
        <p className="mx-auto mt-3 max-w-sm text-muted">This page could not load. Try again — if it keeps happening, call the restaurant and we will take your order directly.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="btn btn-primary">Try again</button>
          <a href="/" className="btn btn-outline">Back home</a>
        </div>
      </div>
    </main>
  );
}
