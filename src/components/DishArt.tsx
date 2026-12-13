/** Deterministic, hand-built plate illustration. Used wherever a dish has no photograph yet. */
const PALETTES = [
  ['#064E3B', '#34D399', '#0B1220'], ['#0F766E', '#6EE7B7', '#0B1220'], ['#047857', '#A7F3D0', '#111827'],
  ['#134E4A', '#34D399', '#0B1220'], ['#065F46', '#5EEAD4', '#0F172A'], ['#064E3B', '#6EE7B7', '#0B1220'],
  ['#7C2D12', '#FB923C', '#0B1220'], ['#78350F', '#FBBF24', '#111827'], ['#881337', '#FDA4AF', '#0B1220'],
  ['#1E3A5F', '#60A5FA', '#0B1220'],
];
function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rnd(seed: number) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Round generated coordinates so SSR and hydration serialise identical attribute values.
const q = (n: number) => Math.round(n * 1000) / 1000;

export function DishArt({ seed, className }: { seed: string; className?: string }) {
  const h = hash(seed);
  const [a, b, c] = PALETTES[h % PALETTES.length];
  const r = rnd(h);
  const grains = Array.from({ length: 46 }, () => {
    const ang = r() * Math.PI * 2; const d = Math.sqrt(r()) * 92;
    return { x: q(200 + Math.cos(ang) * d), y: q(200 + Math.sin(ang) * d), rot: q(r() * 180), s: q(4 + r() * 5), o: q(0.55 + r() * 0.45) };
  });
  const bits = Array.from({ length: 7 }, () => { const ang = r() * Math.PI * 2; const d = 30 + r() * 70; return { x: q(200 + Math.cos(ang) * d), y: q(200 + Math.sin(ang) * d), s: q(10 + r() * 14) }; });
  return (
    <svg viewBox="0 0 400 400" className={className} role="img" aria-label={`Illustration of ${seed}`} preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="400" fill={c} />
      <circle cx="200" cy="200" r="178" fill="none" stroke={b} strokeOpacity=".35" strokeWidth="1" />
      <circle cx="200" cy="214" r="150" fill="#02150F" opacity=".18" />
      <circle cx="200" cy="200" r="150" fill="#F8FAFC" stroke={a} strokeOpacity=".25" />
      <circle cx="200" cy="200" r="124" fill="none" stroke={b} strokeOpacity=".5" strokeDasharray="2 7" />
      <circle cx="200" cy="200" r="104" fill={a} opacity=".9" />
      {grains.map((g, i) => <ellipse key={i} cx={g.x} cy={g.y} rx={g.s} ry={g.s * 0.42} transform={`rotate(${g.rot} ${g.x} ${g.y})`} fill={i % 3 === 0 ? c : b} opacity={g.o} />)}
      {bits.map((p, i) => <path key={i} d={`M${p.x} ${p.y} q ${p.s} ${-p.s} ${p.s * 1.6} 0 q ${-p.s * 0.6} ${p.s} ${-p.s * 1.6} 0z`} fill={i % 2 ? b : c} opacity=".85" />)}
      <circle cx="200" cy="200" r="104" fill="none" stroke="#F8FAFC" strokeOpacity=".25" strokeWidth="2" />
    </svg>
  );
}
