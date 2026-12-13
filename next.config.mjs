const API = process.env.INTERNAL_API_URL || 'http://localhost:4000';
const DEV = process.env.NODE_ENV !== 'production';

function socketOrigins() {
  const raw = (process.env.NEXT_PUBLIC_WS_URL || '').trim();
  const origins = [];
  if (raw) {
    try {
      const url = new URL(raw);
      origins.push(url.origin, `${url.protocol === 'https:' ? 'wss' : 'ws'}://${url.host}`);
    } catch {}
  }
  // `next dev` talks to the API on :4000 directly (see lib/socket.ts).
  if (DEV) origins.push('http://localhost:4000', 'ws://localhost:4000');
  return origins;
}

// Next injects inline bootstrap scripts, so 'unsafe-inline' is required without a nonce.
// Media is served from Cloudinary/S3 or the local /api proxy, hence https: and blob:.
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  `script-src 'self' 'unsafe-inline'${DEV ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' data: blob: https:",
  `connect-src ${["'self'", ...socketOrigins()].join(' ')}`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: 'standalone',
  images: { unoptimized: true },
  // Keep Turbopack scoped to this app (there is a stray lockfile further up the tree).
  turbopack: { root: process.cwd() },
  // Next 16's automatic trailing-slash redirect breaks the /socket.io/ proxy (and WebSocket upgrades).
  // With this on, both /path and /path/ return 200 and the rewrites below still apply.
  skipTrailingSlashRedirect: true,
  async rewrites() {
    // Browser talks to same-origin /api/*, so auth cookies stay first-party. Works with any API host.
    // The socket.io route is proxied too; set NEXT_PUBLIC_WS_URL to the API origin to use direct WebSockets.
    return [
      { source: '/api/:path*', destination: `${API}/api/:path*` },
      // Next 16 redirects the trailing-slash form (/socket.io/ -> /socket.io), so match both.
      // The Engine.IO endpoint itself requires the trailing slash, hence the destination here.
      { source: '/socket.io', destination: `${API}/socket.io/` },
      { source: '/socket.io/:path*', destination: `${API}/socket.io/:path*` },
    ];
  },
  async headers() {
    return [
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Service-Worker-Allowed', value: '/' }] },
      { source: '/(.*)', headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(), gyroscope=(), magnetometer=()' },
        // Browsers only honour this over HTTPS; the proxy can extend it to includeSubDomains/preload.
        { key: 'Strict-Transport-Security', value: 'max-age=15552000' },
      ] },
    ];
  },
};
export default nextConfig;
