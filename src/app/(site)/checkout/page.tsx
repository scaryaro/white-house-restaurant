import { CheckoutFlow } from '@/components/CheckoutFlow';
import { serverGet } from '@/lib/api';
import { Category } from '@/lib/types';

export const metadata = { title: 'Checkout', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  return <CheckoutFlow initialMenu={await serverGet<Category[]>('/menu', 0)} />;
}
