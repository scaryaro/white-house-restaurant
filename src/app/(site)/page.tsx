import type { Metadata } from 'next';
import { serverGet } from '@/lib/api';
import { Category } from '@/lib/types';
import { Hero } from '@/components/home/Hero';
import { Signature } from '@/components/home/Signature';
import { About, Gallery, HowItWorks, MenuTeaser, OrderBanner, Reviews, Visit, WhyChoose } from '@/components/home/Sections';

export const revalidate = 30;
export const metadata: Metadata = {
  title: 'Nigerian Food & Dining',
  description: 'Enjoy freshly prepared Nigerian meals at White House Eatery. Dine in or order online for delivery or pickup.',
  alternates: { canonical: '/' },
};

export default async function Home() {
  const menu = await serverGet<Category[]>('/menu', 30);
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://white-house-restaurant-ptez.vercel.app';
  const restaurant = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: 'White House Eatery',
    url: site,
    servesCuisine: ['Nigerian'],
    menu: `${site.replace(/\/$/, '')}/menu`,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurant).replace(/</g, '\\u003c') }} />
      <Hero menu={menu} />
      <WhyChoose />
      <Signature menu={menu} />
      <HowItWorks />
      <MenuTeaser menu={menu} />
      <About />
      <Reviews />
      <Gallery menu={menu} />
      <OrderBanner />
      <Visit />
    </>
  );
}
