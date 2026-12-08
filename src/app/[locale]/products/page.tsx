import { getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { prisma } from '@/lib/prisma';
import { lt } from '@/lib/lt';
import { toPlain } from '@/lib/serialize';
import { getGrainAppearance } from '@/domains/content/GrainContentService';
import { Package } from 'lucide-react';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return {
    title: lt(locale, {
      fa: 'محصولات | بازرگانی غلات',
      en: 'Products | Grain Trading',
      ar: 'المنتجات',
      zh: '产品',
      ru: 'Товары',
    }),
    description: lt(locale, {
      fa: 'فهرست محصولات بازرگانی ذرات و دانه‌های غلات',
      en: 'Our catalog of grain and cereal trading products',
      ar: 'فهرس منتجاتنا',
      zh: '产品目录',
      ru: 'Каталог продукции',
    }),
  };
}

export default async function PublicProductsPage() {
  const locale = await getLocale();
  const appearance = await getGrainAppearance();

  let products: Array<{
    id: string;
    name: string;
    slug: string;
    shortDescription: string | null;
    mainImage: string | null;
    isFeatured: boolean;
    displayOrder: number;
    category: { name: string; slug: string } | null;
    _count: { leads: number };
  }> = [];
  try {
    products = (await prisma.product.findMany({
      where: { isPublished: true, isActive: true },
      orderBy: [{ displayOrder: 'asc' }, { isFeatured: 'desc' }, { createdAt: 'desc' }],
      include: {
        category: { select: { name: true, slug: true } },
        _count: { select: { leads: true } },
      },
    })) as typeof products;
  } catch (err) {
    console.error('[grain.products] product fetch failed:', err);
    products = [];
  }
  let categories: Array<{ id: string; name: string; slug: string; description: string | null; image: string | null; isActive: boolean; displayOrder: number; productCount: number }> = [];
  try {
    categories = (await prisma.productCategory.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    })) as typeof categories;
  } catch (err) {
    console.error('[grain.products] category fetch failed:', err);
    categories = [];
  }

  const plainProducts = toPlain(products) as unknown as Array<{
    id: string;
    name: string;
    slug: string;
    shortDescription: string | null;
    mainImage: string | null;
    isFeatured: boolean;
    displayOrder: number;
    category: { name: string; slug: string } | null;
    _count: { leads: number };
  }>;

  const t = (fa: string, en: string) => lt(locale, { fa, en, ar: en, zh: en, ru: en });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <h1 className="text-2xl font-black text-ink sm:text-3xl">{t('محصولات', 'Products')}</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-sub">
          {t(
            'فهرست کامل دانه‌ها و محصولات غلات. برای استعلام قیمت، روی هر محصول کلیک کنید.',
            'Full catalog of grain products. Click any product to request pricing.',
          )}
        </p>
      </header>

      {categories.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {categories.map((c) => (
            <span key={c.id} className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-bold text-sub">
              {c.name}
            </span>
          ))}
        </div>
      )}


      {plainProducts.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center">
          <Package size={32} className="mx-auto text-sub/40" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold text-sub">{t('محصولی در دسترس نیست', 'No products available')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plainProducts.map((p) => (
            <Link
              key={p.id}
              href={`/products/${p.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-elev-1 transition hover:-translate-y-0.5 hover:shadow-elev-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-soft">
                {p.mainImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.mainImage}
                    alt={p.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center text-sub/30">
                    <Package size={40} aria-hidden="true" />
                  </div>
                )}
                {p.isFeatured && appearance.showFeatured && (
                  <span className="absolute top-3 start-3 rounded-full bg-gold-soft px-2.5 py-1 text-[10px] font-black text-price shadow-sm">
                    {t('منتخب', 'Featured')}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col p-4">
                {p.category && (
                  <span className="mb-1 text-[11px] font-black text-brand-dark">{p.category.name}</span>
                )}
                <h3 className="text-sm font-black text-ink">{p.name}</h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-sub">{p.shortDescription}</p>
                <div className="mt-3 flex items-center justify-between border-t border-line/50 pt-3">
                  <span className="text-[11px] font-black text-sub">
                    {t('استعلام قیمت', 'Request price')}
                  </span>
                  <span className="text-[11px] font-bold text-brand-dark" dir="ltr">
                    {p._count.leads}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
