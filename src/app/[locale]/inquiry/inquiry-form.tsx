'use client';

import React, { useState, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { createLeadAction } from '@/actions/leads';
import { lt } from '@/lib/lt';
import { cn } from '@/lib/utils';

interface ProductOption {
  id: string;
  name: string;
  slug: string;
}

function InquiryFormInner({ products }: { products: ProductOption[] }) {
  const locale = useLocale();
  const searchParams = useSearchParams();
  const productSlug = searchParams.get('product');
  const defaultProductId = products.find((p) => p.slug === productSlug)?.id ?? '';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [subject, setSubject] = useState('');
  const [productId, setProductId] = useState(defaultProductId);
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const t = useCallback((fa: string, en: string) => lt(locale, { fa, en, ar: en, zh: en, ru: en }), [locale]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await createLeadAction({
      name: name.trim(),
      phone: phone.trim(),
      companyName: companyName.trim() || undefined,
      subject: subject.trim() || undefined,
      productId: productId || undefined,
      description: description.trim() || undefined,
    });
    setSubmitting(false);
    if (res.ok) {
      setDone(true);
    } else {
      setError(res.error || t('خطا در ثبت درخواست', 'Error submitting inquiry'));
    }
  };

  if (done) {
    return (
      <div className="mt-6 rounded-2xl border border-success/25 bg-success/8 p-6 text-center">
        <CheckCircle2 size={36} className="mx-auto text-success" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-black text-ink">{t('درخواست شما ثبت شد', 'Your inquiry has been submitted')}</h2>
        <p className="mt-1.5 text-sm text-sub">
          {t('تیم فروش در اسرع وقت با شما تماس خواهد گرفت.', 'Our sales team will contact you as soon as possible.')}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/8 px-4 py-3 text-xs font-bold text-ink" role="alert">
          <AlertCircle size={15} className="text-destructive" aria-hidden="true" />
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-black text-ink" htmlFor="inq-name">{t('نام و نام خانوادگی', 'Full name')}</label>
          <input
            id="inq-name"
            required
            minLength={2}
            maxLength={120}
            className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-[13px] font-medium text-ink placeholder:text-sub/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            placeholder={t('نام شما', 'Your name')}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-black text-ink" htmlFor="inq-phone">{t('شماره تماس', 'Phone')}</label>
          <input
            id="inq-phone"
            required
            dir="ltr"
            inputMode="tel"
            placeholder="+98 912 000 0000"
            className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-[13px] font-medium text-ink placeholder:text-sub/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-black text-ink" htmlFor="inq-company">{t('نام شرکت (اختیاری)', 'Company (optional)')}</label>
          <input
            id="inq-company"
            maxLength={160}
            className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-[13px] font-medium text-ink placeholder:text-sub/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-black text-ink" htmlFor="inq-product">{t('محصول موردنظر (اختیاری)', 'Product (optional)')}</label>
          <select
            id="inq-product"
            className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-[13px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
          >
            <option value="">{t('انتخاب نکرده‌ام', 'None')}</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-black text-ink" htmlFor="inq-subject">{t('موضوع (اختیاری)', 'Subject (optional)')}</label>
        <input
          id="inq-subject"
          maxLength={160}
          className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-[13px] font-medium text-ink placeholder:text-sub/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-black text-ink" htmlFor="inq-desc">{t('توضیحات (اختیاری)', 'Details (optional)')}</label>
        <textarea
          id="inq-desc"
          rows={4}
          maxLength={2000}
          className="min-h-20 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-[13px] font-medium text-ink placeholder:text-sub/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
          placeholder={t('مقدار موردنیاز، شرایط و…', 'Quantity needed, terms, etc.')}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className={cn(
          'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-deep px-5 text-sm font-black text-surface shadow-elev-1 transition hover:bg-brand-dark active:scale-[0.98] disabled:opacity-50',
        )}
      >
        {submitting ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <CheckCircle2 size={15} aria-hidden="true" />}
        {submitting ? t('در حال ثبت…', 'Submitting…') : t('ثبت درخواست', 'Submit inquiry')}
      </button>
    </form>
  );
}

export function InquiryForm({ products }: { products: ProductOption[] }) {
  return (
    <Suspense fallback={null}>
      <InquiryFormInner products={products} />
    </Suspense>
  );
}
