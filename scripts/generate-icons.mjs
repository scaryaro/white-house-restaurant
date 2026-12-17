// Build the app icons and social preview from the supplied White House badge.
// Run with `npm run icons` after replacing the source badge image.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const icons = join(root, 'public', 'icons');
const appDir = join(root, 'src', 'app');
const source = join(icons, 'photo_2026-12-13_22-07-32.jpg');

async function brandImage(size) {
  return sharp(source).rotate().resize(size, size, { fit: 'cover' }).ensureAlpha().png({ compressionLevel: 9 }).toBuffer();
}

function ogSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#760B18"/><stop offset="1" stop-color="#3A080D"/></linearGradient>
    <pattern id="texture" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M0 12 48 0M-12 48 48 24" fill="none" stroke="#FFF5E9" stroke-opacity=".035"/></pattern>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/><rect width="1200" height="630" fill="url(#texture)"/>
  <text x="76" y="124" fill="#E3A22B" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="700" letter-spacing="5">WHITE HOUSE</text>
  <text x="76" y="260" fill="#FFF5E9" font-family="Georgia, 'Times New Roman', serif" font-size="76" font-weight="700">Good Food.</text>
  <text x="76" y="350" fill="#FFF5E9" font-family="Georgia, 'Times New Roman', serif" font-size="76" font-weight="700">Good Mood.</text>
  <path d="M76 394h470" stroke="#E3A22B" stroke-opacity=".65" stroke-width="2"/>
  <text x="76" y="450" fill="#FFF5E9" fill-opacity=".88" font-family="Arial, Helvetica, sans-serif" font-size="25">Fresh Nigerian favourites, made for the table.</text>
  <text x="76" y="510" fill="#E3A22B" font-family="Arial, Helvetica, sans-serif" font-size="19" font-weight="700" letter-spacing="2">RESTAURANT · DELIVERY · PICKUP</text>
  </svg>`;
}

// Minimal ICO writer that embeds PNG frames (supported by current browsers).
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

await mkdir(icons, { recursive: true });
const outputs = [
  ['icon-192.png', await brandImage(192)],
  ['icon-512.png', await brandImage(512)],
  ['maskable-512.png', await brandImage(512)],
  ['apple-touch-icon.png', await brandImage(180)],
  ['favicon-16.png', await brandImage(16)],
  ['favicon-32.png', await brandImage(32)],
  ['og.png', await sharp(Buffer.from(ogSvg())).composite([{ input: await brandImage(440), left: 700, top: 95 }]).png({ compressionLevel: 9 }).toBuffer()],
];
for (const [name, data] of outputs) await writeFile(join(icons, name), data);

const frames = await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await brandImage(size) })));
await writeFile(join(appDir, 'favicon.ico'), ico(frames));

console.log(`wrote ${outputs.length} brand assets + favicon.ico`);
