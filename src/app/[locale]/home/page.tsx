import { getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { prisma } from '@/lib/prisma';
import { lt } from '@/lib/lt';
import { toPlain } from '@/lib/serialize';
import {
  getGrainHero,
  getGrainAbout,
  getGrainAppearance,
} from '@/domains/content/GrainContentService';
import { Package, CheckCircle2, Phone, Mail, ArrowLeft } from 'lucide-react';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return {
    title: lt(locale, {
      fa: 'بازرگانی ذرات و دانه‌های غلات',
      en: 'Grain & Cereal Trading',
      ar: 'تجارة الحبوب',
      zh: '谷物贸易',
      ru: 'Торговля зерном',
    }),
    description: lt(locale, {
      fa: 'تأمین پایدار، باکیفیت و قابل اعتماد دانه‌های غلات به سراسر کشور و بازارهای صادراتی',
      en: 'Sustainable, high-quality grain supply for domestic and export markets',
      ar: 'توريد حبوب عالي الجودة',
      zh: '高品质谷物供应',
      ru: 'Поставка зерна высокого качества',
    }),
  };
}

export default async function GrainHomePage() {
  const locale = await getLocale();
  const [hero, about, appearance] = await Promise.all([
    getGrainHero(),
    getGrainAbout(),
    getGrainAppearance(),
  ]);

  const t = (fa: string, en: string) => lt(locale, { fa, en, ar: en, zh: en, ru: en });

  // Featured / published products. Guarded so the homepage degrades to an
  // empty product grid (no 500) when the database is unreachable / unconfigured.
  let products: Array<{
    id: string;
    name: string;
    slug: string;
    shortDescription: string | null;
    mainImage: string | null;
    isFeatured: boolean;
    displayOrder: number;
    createdAt: Date;
    category: { name: string } | null;
  }> = [];
  try {
    products = (await prisma.product.findMany({
      where: { isPublished: true, isActive: true },
      orderBy: [{ isFeatured: 'desc' }, { displayOrder: 'asc' }, { createdAt: 'desc' }],
      include: { category: { select: { name: true } } },
      take: 12,
    })) as typeof products;
  } catch (err) {
    console.error('[grain.home] product fetch failed:', err);
    products = [];
  }
  const plainProducts = toPlain(products) as unknown as Array<{
    id: string;
    name: string;
    slug: string;
    shortDescription: string | null;
    mainImage: string | null;
    isFeatured: boolean;
    category: { name: string } | null;
  }>;

  const featured = appearance.showFeatured
    ? plainProducts.filter((p) => p.isFeatured)
    : [];
  const showFeaturedBlock = appearance.showFeatured && featured.length > 0;

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line bg-deep">
        {hero.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={hero.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
        ) : null}
        <div className="relative mx-auto max-w-4xl px-4 py-16 text-center sm:py-24">
          {hero.badge && (
            <span className="mb-4 inline-block rounded-full border border-brand/30 bg-mint/10 px-3.5 py-1.5 text-[11px] font-black text-mint">
              {hero.badge}
            </span>
          )}
          <h1 className="text-3xl font-black leading-tight text-surface sm:text-4xl md:text-5xl">
            {hero.title}
          </h1>
          {hero.subtitle && (
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-surface/80 sm:text-base">
              {hero.subtitle}
            </p>
          )}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {hero.ctaLabel && hero.ctaHref ? (
              <Link
                href={hero.ctaHref}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-action px-6 text-sm font-black text-ink shadow-elev-2 transition hover:brightness-95 active:scale-[0.98]"
              >
                <Phone size={15} aria-hidden="true" />
                {hero.ctaLabel}
              </Link>
            ) : null}
            <Link
              href="/products"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-surface/25 px-6 text-sm font-black text-surface transition hover:bg-surface/10 active:scale-[0.98]"
            >
              {t('مشاهده محصولات', 'View products')}
              <ArrowLeft size={14} className="rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* About section */}
      {appearance.showAboutSection && about.companyIntro && (
        <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <h2 className="text-xl font-black text-ink sm:text-2xl">{about.title || t('درباره ما', 'About us')}</h2>
          <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-sub sm:text-base">{about.companyIntro}</p>
          {about.values && about.values.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {about.values.map((v) => (
                <span key={v} className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-mint/40 px-3 py-1.5 text-xs font-bold text-brand-dark">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  {v}
                </span>
              ))}
            </div>
          )}
          <Link
            href="/about"
            className="mt-6 inline-flex items-center gap-1.5 text-xs font-black text-brand-dark hover:underline"
          >
            {t('بیشتر بدانید', 'Learn more')}
            <ArrowLeft size={13} className="rtl:rotate-180" aria-hidden="true" />
          </Link>
        </section>
      )}

      {/* Featured products */}
      {showFeaturedBlock && (
        <section className="border-t border-line bg-soft/40">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-black text-ink sm:text-2xl">{t('محصولات منتخب', 'Featured products')}</h2>
              <Link href="/products" className="text-xs font-black text-brand-dark hover:underline">
                {t('مشاهده همه', 'View all')}
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((p) => (
                <Link
                  key={p.id}
                  href={`/products/${p.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-elev-1 transition hover:-translate-y-0.5 hover:shadow-elev-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-soft">
                    {p.mainImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.mainImage} alt={p.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" loading="lazy" />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-sub/30">
                        <Package size={36} aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    {p.category && <span className="mb-1 text-[11px] font-black text-brand-dark">{p.category.name}</span>}
                    <h3 className="text-sm font-black text-ink">{p.name}</h3>
                    <span className="mt-auto pt-3 text-[11px] font-bold text-sub">{t('استعلام قیمت', 'Request price')}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Contact / CTA band */}
      {appearance.showContactSection && (
        <section className="border-t border-line">
          <div className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6">
            <h2 className="text-xl font-black text-ink sm:text-2xl">{t('با ما در ارتباط باشید', 'Get in touch')}</h2>
            <p className="mt-2 text-sm text-sub">{t('برای استعلام قیمت یا همکاری با تیم ما تماس بگیرید.', 'Contact us for pricing or partnership inquiries.')}</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/inquiry"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-deep px-6 text-sm font-black text-surface shadow-elev-1 transition hover:bg-brand-dark active:scale-[0.98]"
              >
                <Phone size={15} aria-hidden="true" />
                {t('درخواست استعلام', 'Request inquiry')}
              </Link>
              <Link href="/contact" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-6 text-sm font-black text-sub transition hover:border-brand/40 hover:text-ink">
                <Mail size={15} aria-hidden="true" />
                {t('صفحه تماس', 'Contact page')}
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
