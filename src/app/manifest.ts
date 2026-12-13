import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'White House', short_name: 'White House', description: 'Order food for delivery or pickup. Pay by transfer.',
    start_url: '/menu', scope: '/', display: 'standalone', background_color: '#080D18', theme_color: '#10B981', orientation: 'portrait',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [{ name: 'Track order', url: '/track', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] }],
  };
}
