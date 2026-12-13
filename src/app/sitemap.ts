import type { MetadataRoute } from 'next';
export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://white-house-restaurant-ptez.vercel.app';
  return ['', '/menu', '/track', '/checkout'].map((p) => ({ url: site + p, changeFrequency: 'daily', priority: p === '' ? 1 : 0.7 }));
}
