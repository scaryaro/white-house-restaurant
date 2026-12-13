import type { MetadataRoute } from 'next';
import { BRAND_IMAGE, BRAND_IMAGE_SIZE } from '@/lib/brand';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'White House', short_name: 'White House', description: 'Order food for delivery or pickup. Pay by transfer.',
    start_url: '/menu', scope: '/', display: 'standalone', background_color: '#FAF6ED', theme_color: '#173F35', orientation: 'portrait',
    icons: [{ src: BRAND_IMAGE, sizes: `${BRAND_IMAGE_SIZE}x${BRAND_IMAGE_SIZE}`, type: 'image/jpeg', purpose: 'any' }],
    shortcuts: [{ name: 'Track order', url: '/track', icons: [{ src: BRAND_IMAGE, sizes: `${BRAND_IMAGE_SIZE}x${BRAND_IMAGE_SIZE}`, type: 'image/jpeg' }] }],
  };
}
