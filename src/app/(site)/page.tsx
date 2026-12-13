import { serverGet } from '@/lib/api';
import { Category } from '@/lib/types';
import { Hero } from '@/components/home/Hero';
import { Signature } from '@/components/home/Signature';
import { About, HowItWorks, MenuTeaser, OrderBanner, Reviews, Visit } from '@/components/home/Sections';

export const revalidate = 30;

export default async function Home() {
  const menu = await serverGet<Category[]>('/menu', 30);
  return (
    <>
      <Hero menu={menu} />
      <Signature menu={menu} />
      <HowItWorks />
      <MenuTeaser menu={menu} />
      <About menu={menu} />
      <Reviews />
      <OrderBanner />
      <Visit />
    </>
  );
}
