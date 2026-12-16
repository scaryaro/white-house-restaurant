import type { MetadataRoute } from 'next';
import { BRAND_IMAGE, BRAND_IMAGE_SIZE } from '@/lib/brand';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'White House Eatery', short_name: 'Eatery', description: 'Order food for delivery or pickup. Pay by transfer.',
    start_url: '/menu', scope: '/', display: 'standalone', background_color: '#FFF5E9', theme_color: '#32150F', orientation: 'portrait',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: BRAND_IMAGE, sizes: `${BRAND_IMAGE_SIZE}x${BRAND_IMAGE_SIZE}`, type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [{ name: 'Track order', url: '/track', icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }] }],
  };
}
