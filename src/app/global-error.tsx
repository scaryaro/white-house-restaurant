'use client';

// Last-resort boundary: rendered when the root layout itself fails, so it must not rely on Tailwind or global CSS.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: '100dvh', display: 'grid', placeItems: 'center', background: '#FFF5E9', color: '#21110D', fontFamily: 'system-ui, sans-serif', padding: 24 }}>
        <main style={{ width: '100%', maxWidth: 480, borderRadius: 28, border: '1px solid rgba(255,194,41,.3)', background: '#32150F', color: '#FFF5E9', padding: 40, textAlign: 'center' }}>
          <p style={{ margin: 0, color: '#FFC229', fontSize: 13, fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase' }}>White House Eatery</p>
          <h1 style={{ margin: '12px 0 0', fontSize: 30, letterSpacing: '-.03em' }}>We could not open the app.</h1>
          <p style={{ margin: '12px 0 0', color: '#E2D3C4', lineHeight: 1.6 }}>Please try again. If it keeps happening, contact the restaurant and we will take your order directly.</p>
          {error.digest && <p style={{ margin: '12px 0 0', color: '#E2D3C4', fontSize: 12 }}>Reference: {error.digest}</p>}
          <button type="button" onClick={reset} style={{ marginTop: 28, border: 0, borderRadius: 999, padding: '14px 26px', fontWeight: 700, fontSize: 15, color: '#21110D', background: '#FFC229', cursor: 'pointer' }}>Try again</button>
        </main>
      </body>
    </html>
  );
}
