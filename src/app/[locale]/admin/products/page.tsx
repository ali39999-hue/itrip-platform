'use client';

import { useState, useEffect, useCallback } from 'react';
import { useLocale } from 'next-intl';
import { Box, Plus, RefreshCw, Eye, EyeOff, Trash2, Pencil, Package } from 'lucide-react';
import { lt } from '@/lib/lt';
import {
  listProducts,
  listCategories,
  createProductAction,
  updateProductAction,
  toggleProductPublishAction,
  deleteProductAction,
  type ProductListItem,
  type ProductSpecs,
} from '@/actions/products';
import {
  ErpAlert,
  ErpBadge,
  ErpEmptyState,
  ErpModal,
  ErpPageHeader,
  ErpSectionCard,
  erpFieldCls,
  erpLabelCls,
  erpPrimaryBtnCls,
  erpGhostBtnCls,
  erpDangerBtnCls,
} from '@/components/admin/erp-ui';
import { cn } from '@/lib/utils';

const emptyForm = {
  name: '',
  slug: '',
  shortDescription: '',
  fullDescription: '',
  categoryId: '',
  mainImage: '',
  gallery: [] as string[],
  isPublished: false,
  isFeatured: false,
  displayOrder: 0,
  specs: { moisture: '', protein: '', origin: '', packaging: '', grade: '', other: '' } as ProductSpecs,
};

export default function AdminProductsPage() {
  const locale = useLocale();
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [categories, setCategories] = useState<
    Array<{ id: string; name: string; slug: string; image: string | null; productCount: number; isActive: boolean }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [p, c] = await Promise.all([listProducts(true), listCategories(true)]);
      setProducts(p);
      setCategories(c);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در بارگذاری');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowModal(true);
  };

  const openEdit = (p: ProductListItem) => {
    setForm({
      name: p.name,
      slug: p.slug,
      shortDescription: p.shortDescription || '',
      fullDescription: '',
      categoryId: p.categoryName ? (categories.find((c) => c.name === p.categoryName)?.id ?? '') : '',
      mainImage: p.mainImage || '',
      gallery: [],
      isPublished: p.isPublished,
      isFeatured: p.isFeatured,
      displayOrder: p.displayOrder,
      specs: { moisture: '', protein: '', origin: '', packaging: '', grade: '', other: '' },
    });
    setEditingId(p.id);
    setShowModal(true);
  };

  const save = async () => {
    const payload = {
      ...form,
      specs: Object.fromEntries(Object.entries(form.specs).filter(([, v]) => v)),
      categoryId: form.categoryId || undefined,
      mainImage: form.mainImage || undefined,
    };
    setSaving(true);
    const res = editingId
      ? await updateProductAction(editingId, payload)
      : await createProductAction(payload);
    setSaving(false);
    if (res.ok) {
      setShowModal(false);
      await loadData();
    } else {
      setError(res.error || 'خطا در ذخیره‌سازی');
    }
  };

  const togglePublish = async (id: string) => {
    const res = await toggleProductPublishAction(id);
    if (res.ok) await loadData();
  };

  const removeProduct = async (id: string) => {
    if (!confirm('آیا از آرشیو کردن این محصول مطمئن هستید؟')) return;
    const res = await deleteProductAction(id);
    if (res.ok) await loadData();
  };

  const t = (fa: string, en: string) => lt(locale, { fa, en, ar: en, zh: en, ru: en });

  return (
    <div className="space-y-5">
      <ErpPageHeader
        eyebrow={t('نمایشگاه محصولات', 'Product Showcase')}
        title={t('مدیریت محصولات', 'Products')}
        description={t('محصولات، دسته‌بندی و انتشار کاتالوگ عمومی را مدیریت کنید', 'Manage catalog items, categories and publish status')}
        icon={<Package size={20} aria-hidden="true" />}
        actions={
          <>
            <button type="button" onClick={loadData} className={erpGhostBtnCls}>
              <RefreshCw size={14} aria-hidden="true" />
              {t('تازه‌سازی', 'Refresh')}
            </button>
            <button type="button" onClick={openCreate} className={erpPrimaryBtnCls}>
              <Plus size={14} aria-hidden="true" />
              {t('ثبت محصول جدید', 'New product')}
            </button>
          </>
        }
      />

      {error && (
        <ErpAlert tone="error" onDismiss={() => setError(null)}>
          {error}
        </ErpAlert>
      )}

      <ErpSectionCard
        title={t('دسته‌بندی‌ها', 'Categories')}
        subtitle={`${categories.length} ${t('دسته', 'categories')}`}
        icon={<Box size={15} aria-hidden="true" />}
      >
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <ErpBadge key={c.id} tone={c.isActive ? 'brand' : 'neutral'}>
              {c.name} <span className="opacity-60">({c.productCount})</span>
            </ErpBadge>
          ))}
          {categories.length === 0 && (
            <span className="text-xs text-sub">{t('دسته‌بندی‌ای وجود ندارد', 'No categories yet')}</span>
          )}
        </div>
      </ErpSectionCard>

      <ErpSectionCard title={t('فهرست محصولات', 'Product list')} bodyClassName="p-0" padded={false}>
        {loading ? (
          <div className="p-6 text-sm text-sub">{t('در حال بارگذاری…', 'Loading…')}</div>
        ) : products.length === 0 ? (
          <ErpEmptyState
            icon={<Package size={24} aria-hidden="true" />}
            title={t('محصولی ثبت نشده است', 'No products yet')}
            description={t('محصول خود را برای نمایش در سایت عمومی ثبت کنید', 'Register a product to show on the public site')}
            action={
              <button type="button" onClick={openCreate} className={erpPrimaryBtnCls}>
                <Plus size={14} aria-hidden="true" />
                {t('ثبت محصول', 'Add product')}
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-start text-[11px] font-black text-sub uppercase">
                  <th className="px-4 py-3">{t('محصول', 'Product')}</th>
                  <th className="px-4 py-3">{t('دسته', 'Category')}</th>
                  <th className="px-4 py-3">{t('وضعیت', 'Status')}</th>
                  <th className="px-4 py-3 text-end">{t('عملیات', 'Actions')}</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-line/40 last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.mainImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.mainImage} alt="" className="h-10 w-10 rounded-lg object-cover" />
                        ) : (
                          <span className="grid h-10 w-10 place-items-center rounded-lg bg-soft text-sub">
                            <Box size={16} aria-hidden="true" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-bold text-ink">{p.name}</p>
                          <p className="truncate text-[11px] text-sub">{p.shortDescription}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sub">{p.categoryName || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {p.isPublished && <ErpBadge tone="green">{t('منتشرشده', 'Published')}</ErpBadge>}
                        {p.isFeatured && <ErpBadge tone="gold">{t('منتخب', 'Featured')}</ErpBadge>}
                        {!p.isActive && <ErpBadge tone="neutral">{t('غیرفعال', 'Inactive')}</ErpBadge>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className={cn(erpGhostBtnCls, 'min-h-9 min-w-9 px-2')}
                          aria-label={t('ویرایش', 'Edit')}
                        >
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePublish(p.id)}
                          className={cn(erpGhostBtnCls, 'min-h-9 min-w-9 px-2')}
                          aria-label={t('انتشار/عدم انتشار', 'Toggle publish')}
                        >
                          {p.isPublished ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeProduct(p.id)}
                          className={cn(erpDangerBtnCls, 'min-h-9 min-w-9 px-2')}
                          aria-label={t('آرشیو', 'Archive')}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ErpSectionCard>

      {showModal && (
        <ErpModal
          title={editingId ? t('ویرایش محصول', 'Edit product') : t('ثبت محصول جدید', 'New product')}
          onClose={() => setShowModal(false)}
          wide
          footer={
            <>
              <button type="button" onClick={() => setShowModal(false)} className={erpGhostBtnCls}>
                {t('انصراف', 'Cancel')}
              </button>
              <button type="button" onClick={save} disabled={saving} className={erpPrimaryBtnCls}>
                {saving ? t('در حال ذخیره…', 'Saving…') : t('ذخیره', 'Save')}
              </button>
            </>
          }
        >
          <div className="grid gap-4">
            <div>
              <label className={erpLabelCls} htmlFor="prod-name">{t('نام محصول', 'Product name')}</label>
              <input
                id="prod-name"
                className={erpFieldCls}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className={erpLabelCls} htmlFor="prod-slug">{t('Slug', 'Slug')}</label>
              <input
                id="prod-slug"
                className={erpFieldCls}
                dir="ltr"
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                placeholder="gandom-beli"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={erpLabelCls} htmlFor="prod-cat">{t('دسته‌بندی', 'Category')}</label>
                <select
                  id="prod-cat"
                  className={erpFieldCls}
                  value={form.categoryId}
                  onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                >
                  <option value="">{t('بدون دسته', 'No category')}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={erpLabelCls} htmlFor="prod-order">{t('ترتیب نمایش', 'Display order')}</label>
                <input
                  id="prod-order"
                  type="number"
                  min={0}
                  className={erpFieldCls}
                  value={form.displayOrder}
                  onChange={(e) => setForm((f) => ({ ...f, displayOrder: Number(e.target.value) || 0 }))}
                />
              </div>
            </div>
            <div>
              <label className={erpLabelCls} htmlFor="prod-short">{t('توضیح کوتاه', 'Short description')}</label>
              <textarea
                id="prod-short"
                rows={2}
                className={erpFieldCls}
                value={form.shortDescription}
                onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
              />
            </div>
            <div>
              <label className={erpLabelCls} htmlFor="prod-full">{t('توضیح کامل', 'Full description')}</label>
              <textarea
                id="prod-full"
                rows={3}
                className={erpFieldCls}
                value={form.fullDescription}
                onChange={(e) => setForm((f) => ({ ...f, fullDescription: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={erpLabelCls} htmlFor="prod-img">{t('تصویر اصلی (URL)', 'Main image URL')}</label>
                <input
                  id="prod-img"
                  dir="ltr"
                  className={erpFieldCls}
                  value={form.mainImage}
                  onChange={(e) => setForm((f) => ({ ...f, mainImage: e.target.value }))}
                />
              </div>
              <div>
                <label className={erpLabelCls} htmlFor="prod-gallery">{t('گالری (URL، خط به خط)', 'Gallery URLs')}</label>
                <textarea
                  id="prod-gallery"
                  rows={3}
                  dir="ltr"
                  className={erpFieldCls}
                  value={form.gallery.join('\n')}
                  onChange={(e) => setForm((f) => ({ ...f, gallery: e.target.value.split('\n').filter(Boolean) }))}
                />
              </div>
            </div>
            <fieldset className="rounded-xl border border-line p-3">
              <legend className="px-2 text-[11px] font-black text-sub">{t('مشخصات', 'Specifications')}</legend>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ['moisture', t('رطوبت', 'Moisture')],
                    ['protein', t('پروتئین', 'Protein')],
                    ['origin', t('مبدأ', 'Origin')],
                    ['packaging', t('بسته‌بندی', 'Packaging')],
                    ['grade', t('درجه', 'Grade')],
                    ['other', t('سایر', 'Other')],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-[11px] font-bold text-sub" htmlFor={`spec-${key}`}>{label}</label>
                    <input
                      id={`spec-${key}`}
                      className={erpFieldCls}
                      value={form.specs[key] || ''}
                      onChange={(e) => setForm((f) => ({ ...f, specs: { ...f.specs, [key]: e.target.value } }))}
                    />
                  </div>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs font-bold text-ink">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setForm((f) => ({ ...f, isPublished: e.target.checked }))}
                />
                {t('منتشرشده', 'Published')}
              </label>
              <label className="flex items-center gap-2 text-xs font-bold text-ink">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
                />
                {t('منتخب (صفحه اصلی)', 'Featured on homepage')}
              </label>
            </div>
          </div>
        </ErpModal>
      )}
    </div>
  );
}
