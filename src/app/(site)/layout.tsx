import { SiteChrome } from '@/components/SiteChrome';
import { serverGet } from '@/lib/api';
import { Settings } from '@/lib/types';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await serverGet<Settings>('/settings', 20);
  return <SiteChrome settings={settings}>{children}</SiteChrome>;
}
