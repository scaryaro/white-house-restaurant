import { Settings } from '@/lib/types';

export function SupportLinks({ settings, className = '', heading = 'Need help with your order?', headingClassName = 'font-semibold', callLabel, prominentCall = false }: { settings: Settings; className?: string; heading?: string; headingClassName?: string; callLabel?: string; prominentCall?: boolean }) {
  const phone = settings.store.phone.trim().replace(/[^\d+]/g, '');
  const whatsapp = settings.store.whatsapp.trim();
  const whatsappDigits = whatsapp.replace(/\D/g, '');
  const email = settings.store.email.trim();
  const hasPhone = /\d/.test(phone);
  const hasWhatsApp = whatsappDigits.length >= 7;
  if (!hasPhone && !hasWhatsApp && !email) return null;

  return (
    <div className={className}>
      <p className={headingClassName}>{heading}</p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {hasPhone && <a className={prominentCall ? 'inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-bold text-accent-ink transition-transform hover:-translate-y-0.5' : 'underline underline-offset-4'} href={`tel:${phone}`}>{callLabel || `Call ${settings.store.phone.trim()}`}</a>}
        {hasWhatsApp && <a className="underline underline-offset-4" href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noreferrer">WhatsApp</a>}
        {email && <a className="underline underline-offset-4" href={`mailto:${email}`}>Email support</a>}
      </div>
    </div>
  );
}
