'use client';
import { useEffect } from 'react';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="grid min-h-[100dvh] place-items-center px-5 py-16">
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-line/15 bg-surface p-6 text-center shadow-soft md:p-10">
        <p className="label !text-danger">Something went wrong</p>
        <h1 className="mt-2 font-display text-2xl leading-tight md:text-3xl">The kitchen hit a snag.</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm text-muted md:text-base">This page could not load. Try again — if it keeps happening, call the restaurant and we will take your order directly.</p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={reset} className="btn btn-primary">Try again</button>
          <a href="/" className="btn btn-outline">Back home</a>
        </div>
      </div>
    </main>
  );
}
