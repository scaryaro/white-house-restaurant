import { Suspense } from 'react';
import { MenuView } from '@/components/MenuView';
import { serverGet } from '@/lib/api';
import { Category } from '@/lib/types';

export const metadata = {
  title: 'Nigerian Food Menu',
  description: 'Browse Nigerian meals from White House Restaurant. Choose delivery or pickup and order online.',
  alternates: { canonical: '/menu' },
};
export const revalidate = 20;

export default async function MenuPage() {
  const menu = await serverGet<Category[]>('/menu', 20);
  return <Suspense fallback={null}><MenuView initial={menu} /></Suspense>;
}
