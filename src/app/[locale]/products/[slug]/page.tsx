import { notFound } from 'next/navigation';
import { Link } from '@/i18n/routing';
import { prisma } from '@/lib/prisma';
import { lt } from '@/lib/lt';
import { toPlain } from '@/lib/serialize';
import { ArrowLeft, Phone, Tag } from 'lucide-react';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: _locale, slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug, isPublished: true, isActive: true },
    select: { name: true, shortDescription: true },
  });
  if (!product) return {};
  return {
    title: `${product.name} | بازرگانی غلات`,
    description: product.shortDescription || undefined,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  let product: Awaited<ReturnType<typeof prisma.product.findUnique<{ slug: string }> | Promise<unknown>>> = null;
  try {
    product = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: { select: { name: true, slug: true } },
        _count: { select: { leads: true } },
      },
    });
  } catch (err) {
    console.error('[grain.products.detail] product fetch failed:', err);
    product = null;
  }

  // Only show published + active products publicly; 404 otherwise (including
  // when the DB is unreachable — a transient error must not surface a 500).
  if (!product || !product.isPublished || !product.isActive) {
    notFound();
  }

  const plain = toPlain(product) as unknown as {
    name: string;
    slug: string;
    shortDescription: string | null;
    fullDescription: string | null;
    mainImage: string | null;
    gallery: string[];
    specs: string | null;
    isFeatured: boolean;
    category: { name: string; slug: string } | null;
    _count: { leads: number };
  };

  // specs is stored as a JSON string in the DB column.
  let specs: Record<string, string> = {};
  if (plain.specs) {
    try {
      specs = JSON.parse(plain.specs) as Record<string, string>;
    } catch {
      specs = {};
    }
  }

  const specEntries = Object.entries(specs).filter(([, v]) => v);

  const t = (fa: string, en: string) => lt(locale, { fa, en, ar: en, zh: en, ru: en });

  const images = [plain.mainImage, ...(plain.gallery || [])].filter(Boolean) as string[];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link
        href="/products"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-bold text-sub transition hover:text-ink"
      >
        <ArrowLeft size={14} className="rtl:rotate-180" aria-hidden="true" />
        {t('فهرست محصولات', 'All products')}
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Images */}
        <div className="space-y-3">
          {images.length > 0 ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={images[0]}
                alt={plain.name}
                className="aspect-[4/3] w-full rounded-2xl object-cover shadow-elev-1"
              />
              {images.slice(1).map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} alt={`${plain.name} — ${i + 2}`} className="aspect-[4/3] w-full rounded-2xl object-cover" loading="lazy" />
              ))}
            </>
          ) : (
            <div className="grid aspect-[4/3] w-full place-items-center rounded-2xl border border-line bg-soft text-sub/30">
              <Tag size={48} aria-hidden="true" />
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          {plain.category && (
            <Link href={`/products?cat=${plain.category.slug}`} className="text-xs font-black text-brand-dark hover:underline">
              {plain.category.name}
            </Link>
          )}
          <h1 className="mt-1 text-2xl font-black text-ink sm:text-3xl">{plain.name}</h1>
          {plain.shortDescription && (
            <p className="mt-2 text-sm font-medium text-sub">{plain.shortDescription}</p>
          )}

          {/* No price shown — CTA requires login */}
          <div className="mt-5 rounded-2xl border border-line bg-mint/30 p-4">
            <p className="text-xs font-bold text-brand-dark">
              {t('برای مشاهده قیمت، درخواست استعلام ثبت کنید', 'To see pricing, submit a price-inquiry request')}
            </p>
            <Link
              href={`/inquiry?product=${plain.slug}`}
              className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-deep px-5 text-sm font-black text-surface shadow-elev-1 transition hover:bg-brand-dark active:scale-[0.98]"
            >
              <Phone size={15} aria-hidden="true" />
              {t('درخواست قیمت', 'Request price')}
            </Link>
          </div>

          {specEntries.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-black text-ink">{t('مشخصات', 'Specifications')}</h2>
              <dl className="mt-3 grid grid-cols-2 gap-3">
                {specEntries.map(([k, v]) => (
                  <div key={k} className="rounded-xl border border-line bg-surface p-3">
                    <dt className="text-[11px] font-black text-sub">{specLabel(k, t)}</dt>
                    <dd className="mt-0.5 text-sm font-bold text-ink" dir="ltr">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {plain.fullDescription && (
            <div className="mt-6">
              <h2 className="text-sm font-black text-ink">{t('توضیحات کامل', 'Full description')}</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-sub">{plain.fullDescription}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function specLabel(key: string, t: (fa: string, en: string) => string): string {
  switch (key) {
    case 'moisture':
      return t('رطوبت', 'Moisture');
    case 'protein':
      return t('پروتئین', 'Protein');
    case 'origin':
      return t('مبدأ', 'Origin');
    case 'packaging':
      return t('بسته‌بندی', 'Packaging');
    case 'grade':
      return t('درجه', 'Grade');
    case 'other':
      return t('سایر', 'Other');
    default:
      return key;
  }
}
