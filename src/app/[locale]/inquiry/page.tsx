import { getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { lt } from '@/lib/lt';
import { prisma } from '@/lib/prisma';
import { safeAuth } from '@/auth';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return {
    title: lt(locale, { fa: 'درخواست استعلام | بازرگانی غلات', en: 'Price inquiry', ar: 'طلب', zh: '询价', ru: 'Запрос' }),
  };
}

export default async function InquiryPage() {
  const locale = await getLocale();
  const session = await safeAuth();

  const t = (fa: string, en: string) => lt(locale, { fa, en, ar: en, zh: en, ru: en });

  // Published products for the dropdown. Only fetched when the visitor is
  // authenticated (unauthenticated users see the sign-in CTA, no product list
  // needed). Guarded so a transient DB error degrades to an empty list rather
  // than a 500 on the public inquiry page.
  let products: Array<{ id: string; name: string; slug: string }> = [];
  if (session) {
    try {
      products = await prisma.product.findMany({
        where: { isPublished: true, isActive: true },
        orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
        select: { id: true, name: true, slug: true },
      });
    } catch (err) {
      console.error('[inquiry] product list fetch failed:', err);
      products = [];
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-black text-ink sm:text-3xl">{t('درخواست استعلام قیمت', 'Price inquiry')}</h1>
      <p className="mt-2 text-sm text-sub">
        {t('اطلاعات زیر را ثبت کنید تا تیم فروش با شما تماس بگیرد.', 'Submit your details and our sales team will contact you with pricing.')}
      </p>

      {!session ? (
        <div className="mt-6 rounded-2xl border border-line bg-mint/30 p-5 text-center">
          <p className="text-sm font-bold text-ink">{t('برای ثبت درخواست، وارد حساب خود شوید', 'Sign in to submit an inquiry')}</p>
          <Link
            href={`/auth?callbackUrl=${encodeURIComponent('/inquiry')}`}
            className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-deep px-5 text-sm font-black text-surface shadow-elev-1 transition hover:bg-brand-dark active:scale-[0.98]"
          >
            {t('ورود / ثبت‌نام', 'Sign in / Register')}
          </Link>
        </div>
      ) : (
        <InquiryForm products={products} />
      )}
    </div>
  );
}

import { InquiryForm } from './inquiry-form';
