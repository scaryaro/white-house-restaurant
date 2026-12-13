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
  title: { default: 'White House Restaurant | Nigerian Food Delivery & Pickup', template: '%s | White House Restaurant' },
  description: 'Order freshly prepared Nigerian meals from White House Restaurant. Choose delivery or pickup, pay by bank transfer, and track your order.',
  keywords: ['Nigerian restaurant', 'Nigerian food ordering', 'fresh Nigerian meals', 'restaurant food delivery'],
  applicationName: 'White House',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'White House', statusBarStyle: 'default' },
  icons: {
    icon: [{ url: BRAND_IMAGE, sizes: `${BRAND_IMAGE_SIZE}x${BRAND_IMAGE_SIZE}`, type: 'image/jpeg' }],
    apple: BRAND_IMAGE,
  },
  openGraph: { type: 'website', siteName: 'White House Restaurant', title: 'White House Restaurant', description: 'Fresh Nigerian meals for delivery or pickup. Order online and track your meal from the kitchen.', images: [{ url: BRAND_IMAGE, width: BRAND_IMAGE_SIZE, height: BRAND_IMAGE_SIZE }] },
  twitter: { card: 'summary_large_image', title: 'White House Restaurant', images: [BRAND_IMAGE] },
};
export const viewport: Viewport = { themeColor: '#173F35', width: 'device-width', initialScale: 1, viewportFit: 'cover', colorScheme: 'light' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
