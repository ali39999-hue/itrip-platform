import { getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { lt } from '@/lib/lt';
import { getGrainContact } from '@/domains/content/GrainContentService';
import { Phone, Mail, MapPin, Clock, Send, AtSign, MessageCircle } from 'lucide-react';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return {
    title: lt(locale, { fa: 'تماس با ما | بازرگانی غلات', en: 'Contact us', ar: 'اتصل بنا', zh: '联系我们', ru: 'Контакты' }),
    description: lt(locale, {
      fa: 'راه‌های ارتباط با شرکت بازرگانی غلات',
      en: 'Contact our grain trading company',
      ar: 'تواصل معنا',
      zh: '联系我们',
      ru: 'Связаться с нами',
    }),
  };
}

export default async function ContactPage() {
  const locale = await getLocale();
  const contact = await getGrainContact();
  const t = (fa: string, en: string) => lt(locale, { fa, en, ar: en, zh: en, ru: en });

  const rows = [
    contact.phone && { icon: <Phone size={16} aria-hidden="true" />, label: t('تلفن', 'Phone'), value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, '')}` },
    contact.email && { icon: <Mail size={16} aria-hidden="true" />, label: t('ایمیل', 'Email'), value: contact.email, href: `mailto:${contact.email}` },
    contact.address && { icon: <MapPin size={16} aria-hidden="true" />, label: t('آدرس', 'Address'), value: contact.address },
    contact.hours && { icon: <Clock size={16} aria-hidden="true" />, label: t('ساعات کاری', 'Hours'), value: contact.hours },
    contact.telegram && { icon: <Send size={16} aria-hidden="true" />, label: 'Telegram', value: contact.telegram, href: `https://t.me/${contact.telegram}` },
    contact.whatsapp && { icon: <MessageCircle size={16} aria-hidden="true" />, label: 'WhatsApp', value: contact.whatsapp, href: `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}` },
    contact.instagram && { icon: <AtSign size={16} aria-hidden="true" />, label: 'Instagram', value: contact.instagram, href: `https://instagram.com/${contact.instagram}` },
  ].filter(Boolean) as Array<{ icon: React.ReactNode; label: string; value: string; href?: string }>;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-black text-ink sm:text-3xl">{t('تماس با ما', 'Contact us')}</h1>
      <p className="mt-2 text-sm text-sub">
        {t('از طریق راه‌های زیر با ما در ارتباط باشید یا درخواست استعلام ثبت کنید.', 'Reach us via the channels below, or submit a price-inquiry request.')}
      </p>

      <dl className="mt-6 space-y-3">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 shadow-elev-1">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-mint text-brand-dark">
                {r.icon}
              </span>
              <div>
                <dt className="text-[11px] font-black text-sub">{r.label}</dt>
                <dd className="text-sm font-bold text-ink" dir="ltr">{r.value}</dd>
              </div>
            </div>
            {r.href && (
              <a href={r.href} target="_blank" rel="noreferrer" className="text-xs font-bold text-brand-dark hover:underline">
                {t('باز کردن', 'Open')}
              </a>
            )}
          </div>
        ))}
      </dl>

      <div className="mt-8 rounded-2xl border border-line bg-mint/30 p-5 text-center">
        <p className="text-sm font-bold text-ink">{t('برای استعلام قیمت یک محصول', 'To request pricing for a product')}</p>
        <Link
          href="/inquiry"
          className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-deep px-6 text-sm font-black text-surface shadow-elev-1 transition hover:bg-brand-dark active:scale-[0.98]"
        >
          <MessageCircle size={15} aria-hidden="true" />
          {t('درخواست استعلام', 'Request inquiry')}
        </Link>
      </div>
    </div>
  );
}
