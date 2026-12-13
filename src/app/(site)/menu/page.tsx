import { Suspense } from 'react';
import { MenuView } from '@/components/MenuView';
import { serverGet } from '@/lib/api';
import { Category } from '@/lib/types';

export const metadata = { title: 'Menu', description: 'Browse the White House menu and order for delivery or pickup.' };
export const revalidate = 20;

export default async function MenuPage() {
  const menu = await serverGet<Category[]>('/menu', 20);
  return <Suspense fallback={null}><MenuView initial={menu} /></Suspense>;
}
