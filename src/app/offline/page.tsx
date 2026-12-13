import Link from 'next/link';
export const metadata = { title: 'Offline' };
export default function Offline() {
  return (
    <main className="grid min-h-[100svh] place-items-center bg-bg px-6 text-center">
      <div>
        <p className="display-2 text-gradient">You&apos;re offline.</p>
        <p className="mx-auto mt-4 max-w-sm text-sm text-muted md:text-base">You appear to be offline. Menus you have already opened are still available. Reconnect to place an order.</p>
        <Link href="/menu" className="btn btn-primary mt-7">Try the menu</Link>
      </div>
    </main>
  );
}
