import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/fraunces/wght-italic.css';
import './globals.css';
import { Providers } from '@/components/Providers';
import { BRAND_IMAGE, BRAND_IMAGE_SIZE } from '@/lib/brand';

const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://white-house-restaurant-ptez.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'White House Eatery | Nigerian Food & Dining', template: '%s | White House Eatery' },
  description: 'Enjoy freshly prepared Nigerian meals at White House Eatery. Dine in or order for delivery or pickup.',
  keywords: ['Nigerian restaurant', 'Nigerian food ordering', 'fresh Nigerian meals', 'restaurant food delivery'],
  applicationName: 'White House Eatery',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Eatery', statusBarStyle: 'default' },
  icons: {
    icon: [
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: BRAND_IMAGE, sizes: `${BRAND_IMAGE_SIZE}x${BRAND_IMAGE_SIZE}`, type: 'image/png' },
    ],
    apple: BRAND_IMAGE,
  },
  openGraph: { type: 'website', siteName: 'White House Eatery', title: 'White House Eatery', description: 'Fresh Nigerian meals for delivery or pickup. Order online and track your meal from the kitchen.', images: [{ url: '/icons/og.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', title: 'White House Eatery', images: ['/icons/og.png'] },
};
export const viewport: Viewport = { themeColor: '#32150F', width: 'device-width', initialScale: 1, viewportFit: 'cover', colorScheme: 'light' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
