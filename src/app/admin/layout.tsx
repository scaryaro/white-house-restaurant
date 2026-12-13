import type { Metadata } from 'next';
import { ThemeRoot } from '@/components/admin/ThemeRoot';

export const metadata: Metadata = { title: { default: 'Admin', template: '%s · White House Admin' }, robots: { index: false, follow: false } };
export default function AdminRoot({ children }: { children: React.ReactNode }) { return <ThemeRoot>{children}</ThemeRoot>; }
