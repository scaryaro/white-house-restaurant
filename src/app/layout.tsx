import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import './globals.css';
import { Providers } from '@/components/Providers';

const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'White House: food, ordered by transfer', template: '%s · White House' },
  description: 'Order from White House for delivery or pickup. Pay by bank transfer, upload your proof, and track your order live.',
  applicationName: 'White House',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'White House', statusBarStyle: 'default' },
  icons: {
    icon: [
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
  openGraph: { type: 'website', siteName: 'White House', title: 'White House', description: 'Dine at the House. Order for delivery or pickup, pay by transfer.', images: [{ url: '/icons/og.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', title: 'White House', images: ['/icons/og.png'] },
};
export const viewport: Viewport = { themeColor: '#080D18', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
