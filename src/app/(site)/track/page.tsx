import { Suspense } from 'react';
import { TrackView } from '@/components/TrackView';

export const metadata = { title: 'Track your order', robots: { index: false } };
export default function TrackPage() { return <Suspense fallback={null}><TrackView /></Suspense>; }
