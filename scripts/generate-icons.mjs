// Generates the PWA icons, favicon, Apple touch icon and Open Graph card.
// Run with `npm run icons` after changing the brand mark.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const icons = join(root, 'public', 'icons');
const appDir = join(root, 'src', 'app');
const GREEN = '#173F35';
const CREAM = '#FAF6ED';
const GOLD = '#D6B46A';

const mark = (stroke = 30, inner = 16, base = 28) => `
  <path d="M116 430V262c0-77 63-140 140-140s140 63 140 140v168" fill="none" stroke="url(#gold)" stroke-width="${stroke}" stroke-linecap="round"/>
  <path d="M190 430V270c0-46 29-75 66-75s66 29 66 75v160" fill="none" stroke="${CREAM}" stroke-width="${inner}" stroke-linecap="round" opacity=".92"/>
  <path d="M84 430h344" fill="none" stroke="url(#gold)" stroke-width="${base}" stroke-linecap="round"/>
  <path d="M256 58l8 19 19 8-19 8-8 19-8-19-19-8 19-8z" fill="${GOLD}"/>
`;

function iconSvg({ source = 512, rounded = false, maskable = false, simplified = false } = {}) {
  const scale = maskable ? 0.84 : 1;
  const radius = rounded ? 72 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${source}" height="${source}" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0F2E26"/><stop offset=".55" stop-color="${GREEN}"/><stop offset="1" stop-color="#1E5344"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#EDD79E"/><stop offset="1" stop-color="#BE9240"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${radius}" fill="url(#bg)"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)" ${simplified ? 'opacity="1"' : ''}>
    ${mark(simplified ? 38 : 30, simplified ? 22 : 16, simplified ? 34 : 28)}
  </g>
</svg>`;
}

async function render(svg, size) {
  return sharp(Buffer.from(svg)).resize(size, size, { fit: 'fill' }).png({ compressionLevel: 9 }).toBuffer();
}

// Minimal ICO writer that embeds PNG frames (supported by every current browser).
function ico(frames) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(frames.length, 4);
  let offset = 6 + frames.length * 16;
  const entries = frames.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e[0] = size >= 256 ? 0 : size; e[1] = size >= 256 ? 0 : size;
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8); e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...frames.map((f) => f.data)]);
}

function ogSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0D2A23"/><stop offset=".55" stop-color="${GREEN}"/><stop offset="1" stop-color="#1F5647"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#EDD79E"/><stop offset="1" stop-color="#BE9240"/>
    </linearGradient>
    <pattern id="lines" width="52" height="52" patternUnits="userSpaceOnUse">
      <path d="M52 0H0V52" fill="none" stroke="${CREAM}" stroke-opacity=".045" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#lines)"/>
  <circle cx="900" cy="315" r="238" fill="none" stroke="${GOLD}" stroke-opacity=".22" stroke-width="1.5"/>
  <g transform="translate(900 315) scale(1.16) translate(-256 -256)" opacity=".97">
    ${mark(26, 14, 24)}
  </g>
  <text x="80" y="142" fill="${GOLD}" font-family="Georgia, 'Times New Roman', serif" font-size="21" font-weight="700" letter-spacing="6.5">WHITE HOUSE RESTAURANT</text>
  <text x="80" y="262" fill="${CREAM}" font-family="Georgia, 'Times New Roman', serif" font-size="78" font-weight="700">Good Food.</text>
  <text x="80" y="348" fill="${CREAM}" font-family="Georgia, 'Times New Roman', serif" font-size="78" font-weight="700">Great Moments.</text>
  <text x="80" y="430" fill="${GOLD}" font-family="Georgia, 'Times New Roman', serif" font-size="50" font-style="italic">Unforgettable Taste.</text>
  <path d="M80 474h560" stroke="${CREAM}" stroke-opacity=".18" stroke-width="1"/>
  <text x="80" y="522" fill="${CREAM}" fill-opacity=".78" font-family="Arial, Helvetica, sans-serif" font-size="23" letter-spacing=".6">Nigerian kitchen · Delivery or pickup · Pay by transfer</text>
  <text x="80" y="568" fill="${GOLD}" fill-opacity=".9" font-family="Arial, Helvetica, sans-serif" font-size="17" font-weight="700" letter-spacing="4">WHITE-HOUSE-RESTAURANT-PTEZ.VERCEL.APP</text>
</svg>`;
}

await mkdir(icons, { recursive: true });

const square = iconSvg();
const maskable = iconSvg({ maskable: true });
const touch = iconSvg();
const small = iconSvg({ rounded: true, simplified: true });

const outputs = [
  ['icon-192.png', await render(square, 192)],
  ['icon-512.png', await render(square, 512)],
  ['maskable-512.png', await render(maskable, 512)],
  ['apple-touch-icon.png', await render(touch, 180)],
  ['favicon-16.png', await render(small, 16)],
  ['favicon-32.png', await render(small, 32)],
  ['og.png', await sharp(Buffer.from(ogSvg())).png({ compressionLevel: 9 }).toBuffer()],
];
for (const [name, data] of outputs) await writeFile(join(icons, name), data);

const frames = await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await render(small, size) })));
await writeFile(join(appDir, 'favicon.ico'), ico(frames));

console.log(`wrote ${outputs.length} icons + favicon.ico`);
