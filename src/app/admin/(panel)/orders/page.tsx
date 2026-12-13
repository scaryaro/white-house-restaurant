import { Suspense } from 'react';
import { OrdersPage } from '@/components/admin/OrdersPage';
export const metadata = { title: 'Orders' };
export default function Page() { return <Suspense fallback={null}><OrdersPage /></Suspense>; }
