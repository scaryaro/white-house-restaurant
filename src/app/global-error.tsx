'use client';

// Last-resort boundary: rendered when the root layout itself fails, so it must not rely on Tailwind or global CSS.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: '100dvh', display: 'grid', placeItems: 'center', background: '#080D18', color: '#F1F5F9', fontFamily: 'system-ui, sans-serif', padding: 24 }}>
        <main style={{ width: '100%', maxWidth: 480, borderRadius: 28, border: '1px solid rgba(226,232,240,.12)', background: 'rgba(15,23,42,.72)', padding: 40, textAlign: 'center' }}>
          <p style={{ margin: 0, color: '#34D399', fontSize: 13, fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase' }}>White House</p>
          <h1 style={{ margin: '12px 0 0', fontSize: 30, letterSpacing: '-.03em' }}>We could not open the app.</h1>
          <p style={{ margin: '12px 0 0', color: '#94A3B8', lineHeight: 1.6 }}>Please try again. If it keeps happening, contact the restaurant and we will take your order directly.</p>
          {error.digest && <p style={{ margin: '12px 0 0', color: '#64748B', fontSize: 12 }}>Reference: {error.digest}</p>}
          <button type="button" onClick={reset} style={{ marginTop: 28, border: 0, borderRadius: 12, padding: '14px 26px', fontWeight: 700, fontSize: 15, color: '#03140E', background: 'linear-gradient(100deg,#6EE7B7,#10B981)', cursor: 'pointer' }}>Try again</button>
        </main>
      </body>
    </html>
  );
}
