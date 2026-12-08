import { getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { lt } from '@/lib/lt';
import { getGrainAbout, getGrainAppearance } from '@/domains/content/GrainContentService';
import { CheckCircle2, ShieldCheck } from 'lucide-react';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return {
    title: lt(locale, { fa: 'درباره ما | بازرگانی غلات', en: 'About us', ar: 'معلومات عنا', zh: '关于我们', ru: 'О нас' }),
    description: lt(locale, {
      fa: 'معرفی شرکت بازرگانی ذرات و دانه‌های غلات',
      en: 'About our grain trading company',
      ar: 'تعريف شركتنا',
      zh: '关于我们',
      ru: 'О компании',
    }),
  };
}

export default async function AboutPage() {
  const locale = await getLocale();
  const about = await getGrainAbout();
  const appearance = await getGrainAppearance();

  const t = (fa: string, en: string) => lt(locale, { fa, en, ar: en, zh: en, ru: en });

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-black text-ink sm:text-3xl">{about.title || t('درباره ما', 'About us')}</h1>

      {about.companyIntro && (
        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-sub">{about.companyIntro}</p>
      )}

      {about.history && (
        <div className="mt-6">
          <h2 className="text-lg font-black text-ink">{t('تاریخچه', 'History')}</h2>
          <p className="mt-2 text-sm leading-relaxed text-sub">{about.history}</p>
        </div>
      )}

      {about.mission && (
        <div className="mt-6">
          <h2 className="text-lg font-black text-ink">{t('مأموریت', 'Mission')}</h2>
          <p className="mt-2 text-sm leading-relaxed text-sub">{about.mission}</p>
        </div>
      )}

      {about.values && about.values.length > 0 && (
        <div className="mt-6">
          <h2 className="text-lg font-black text-ink">{t('ارزش‌های ما', 'Our values')}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {about.values.map((v) => (
              <span
                key={v}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-mint/40 px-3 py-1.5 text-xs font-bold text-brand-dark"
              >
                <CheckCircle2 size={13} aria-hidden="true" />
                {v}
              </span>
            ))}
          </div>
        </div>
      )}

      {about.images && about.images.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-3">
          {about.images.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={src} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-2xl object-cover" />
          ))}
        </div>
      )}

      {appearance.showContactSection && (
        <div className="mt-8 rounded-2xl border border-line bg-mint/30 p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-brand-dark" aria-hidden="true" />
            <h2 className="text-sm font-black text-ink">{t('با ما در ارتباط باشید', 'Get in touch')}</h2>
          </div>
          <p className="mt-1.5 text-xs text-sub">{t('برای استعلام قیمت یا همکاری، با ما در تماس باشید.', 'Contact us for pricing or partnership inquiries.')}</p>
          <Link
            href="/inquiry"
            className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-deep px-5 text-sm font-black text-surface shadow-elev-1 transition hover:bg-brand-dark active:scale-[0.98]"
          >
            {t('درخواست استعلام', 'Request inquiry')}
          </Link>
        </div>
      )}
    </div>
  );
}
