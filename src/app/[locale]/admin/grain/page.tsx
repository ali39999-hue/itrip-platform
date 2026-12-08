'use client';

import { useState, useEffect, useCallback } from 'react';
import { useLocale } from 'next-intl';
import { Info, Mail, Paintbrush, Home, Check, RefreshCw } from 'lucide-react';
import { lt } from '@/lib/lt';
import {
  getGrainContentForAdmin,
  saveGrainContentAction,
  resetGrainContentAction,
} from '@/actions/grain';
import {
  ErpAlert,
  ErpPageHeader,
  ErpSectionCard,
  ErpTabs,
  erpFieldCls,
  erpLabelCls,
  erpPrimaryBtnCls,
  erpGhostBtnCls,
} from '@/components/admin/erp-ui';

type Tab = 'about' | 'contact' | 'appearance' | 'hero';

interface GrainAdminState {
  about: Record<string, unknown>;
  contact: Record<string, unknown>;
  appearance: Record<string, unknown>;
  hero: Record<string, unknown>;
}

export default function AdminGrainContentPage() {
  const locale = useLocale();
  const [tab, setTab] = useState<Tab>('about');
  const [state, setState] = useState<GrainAdminState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getGrainContentForAdmin();
      setState(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const setField = (section: Tab, key: string, value: unknown) => {
    setSaved(false);
    setState((s) => (s ? { ...s, [section]: { ...(s[section] as Record<string, unknown>), [key]: value } } : s));
  };

  const save = async () => {
    if (!state) return;
    setSaving(true);
    const section = `grain.${tab}` as 'grain.hero' | 'grain.about' | 'grain.contact' | 'grain.appearance';
    const res = await saveGrainContentAction(section, state[tab]);
    setSaving(false);
    if (res.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } else {
      setError(res.error || 'خطا در ذخیره‌سازی');
    }
  };

  const reset = async () => {
    const section = `grain.${tab}` as 'grain.hero' | 'grain.about' | 'grain.contact' | 'grain.appearance';
    const res = await resetGrainContentAction(section);
    if (res.ok) {
      await loadData();
      setError(null);
    }
  };

  const t = (fa: string, en: string) => lt(locale, { fa, en, ar: en, zh: en, ru: en });

  if (!state) {
    return (
      <div className="space-y-5">
        <ErpPageHeader
          eyebrow={t('محتوای سایت', 'Site content')}
          title={t('محتوای بازرگانی', 'Grain content')}
          icon={<Info size={20} aria-hidden="true" />}
        />
        <div className="p-6 text-sm text-sub">{loading ? t('در حال بارگذاری…', 'Loading…') : error}</div>
      </div>
    );
  }

  const about = state.about as Record<string, unknown>;
  const contact = state.contact as Record<string, unknown>;
  const appearance = state.appearance as Record<string, unknown>;
  const hero = state.hero as Record<string, unknown>;

  return (
    <div className="space-y-5">
      <ErpPageHeader
        eyebrow={t('محتوای سایت', 'Site content')}
        title={t('محتوای بازرگانی غلات', 'Grain content')}
        description={t('درباره ما، تماس، ظاهر و صفحه اصلی سایت را مدیریت کنید', 'Manage about, contact, appearance and homepage')}
        icon={<Home size={20} aria-hidden="true" />}
        actions={
          <>
            <button type="button" onClick={loadData} className={erpGhostBtnCls}>
              <RefreshCw size={14} aria-hidden="true" />
            </button>
            <button type="button" onClick={reset} className={erpGhostBtnCls}>
              {t('بازنشانی', 'Reset')}
            </button>
            <button type="button" onClick={save} disabled={saving} className={erpPrimaryBtnCls}>
              {saved ? <Check size={14} aria-hidden="true" /> : null}
              {saving ? t('در حال ذخیره…', 'Saving…') : t('ذخیره', 'Save')}
            </button>
          </>
        }
      />

      {error && (
        <ErpAlert tone="error" onDismiss={() => setError(null)}>
          {error}
        </ErpAlert>
      )}
      {saved && (
        <ErpAlert tone="success">
          {t('ذخیره شد', 'Saved')}
        </ErpAlert>
      )}

      <ErpTabs<Tab>
        ariaLabel={t('بخش‌های محتوا', 'Content sections')}
        value={tab}
        onChange={setTab}
        options={[
          { id: 'about', label: t('درباره ما', 'About'), icon: <Info size={13} aria-hidden="true" /> },
          { id: 'contact', label: t('تماس', 'Contact'), icon: <Mail size={13} aria-hidden="true" /> },
          { id: 'appearance', label: t('ظاهر', 'Appearance'), icon: <Paintbrush size={13} aria-hidden="true" /> },
          { id: 'hero', label: t('صفحه اصلی', 'Hero'), icon: <Home size={13} aria-hidden="true" /> },
        ]}
      />

      {tab === 'about' && (
        <ErpSectionCard title={t('درباره ما', 'About us')}>
          <div className="grid gap-4">
            <Field
              label={t('عنوان', 'Title')}
              value={String(about.title ?? '')}
              onChange={(v) => setField('about', 'title', v)}
            />
            <Field
              label={t('معرفی شرکت', 'Company intro')}
              value={String(about.companyIntro ?? '')}
              onChange={(v) => setField('about', 'companyIntro', v)}
              textarea
            />
            <Field
              label={t('تاریخچه', 'History')}
              value={String(about.history ?? '')}
              onChange={(v) => setField('about', 'history', v)}
              textarea
            />
            <Field
              label={t('مأموریت', 'Mission')}
              value={String(about.mission ?? '')}
              onChange={(v) => setField('about', 'mission', v)}
              textarea
            />
            <Field
              label={t('ارزش‌ها (جدا با خط)', 'Values (one per line)')}
              value={(Array.isArray(about.values) ? (about.values as string[]) : []).join('\n')}
              onChange={(v) => setField('about', 'values', v.split('\n').filter(Boolean))}
              textarea
            />
          </div>
        </ErpSectionCard>
      )}

      {tab === 'contact' && (
        <ErpSectionCard title={t('تماس با ما', 'Contact')}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t('تلفن', 'Phone')} value={String(contact.phone ?? '')} onChange={(v) => setField('contact', 'phone', v)} />
            <Field label={t('ایمیل', 'Email')} value={String(contact.email ?? '')} onChange={(v) => setField('contact', 'email', v)} />
            <Field label={t('آدرس', 'Address')} value={String(contact.address ?? '')} onChange={(v) => setField('contact', 'address', v)} />
            <Field label={t('ساعات کاری', 'Hours')} value={String(contact.hours ?? '')} onChange={(v) => setField('contact', 'hours', v)} />
            <Field label={t('تلگرام', 'Telegram')} value={String(contact.telegram ?? '')} onChange={(v) => setField('contact', 'telegram', v)} />
            <Field label={t('اینستاگرام', 'Instagram')} value={String(contact.instagram ?? '')} onChange={(v) => setField('contact', 'instagram', v)} />
            <Field label={t('واتساپ', 'WhatsApp')} value={String(contact.whatsapp ?? '')} onChange={(v) => setField('contact', 'whatsapp', v)} />
          </div>
        </ErpSectionCard>
      )}

      {tab === 'appearance' && (
        <ErpSectionCard title={t('تنظیمات ظاهری', 'Appearance')}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label={t('رنگ اصلی (HEX)', 'Primary color (HEX)')}
              value={String(appearance.primaryColor ?? '')}
              onChange={(v) => setField('appearance', 'primaryColor', v)}
            />
            <Field
              label={t('رنگ مکمل (HEX)', 'Accent color (HEX)')}
              value={String(appearance.accentColor ?? '')}
              onChange={(v) => setField('appearance', 'accentColor', v)}
            />
            <Field
              label={t('تصویر بنر (URL)', 'Banner image URL')}
              value={String(appearance.bannerImage ?? '')}
              onChange={(v) => setField('appearance', 'bannerImage', v)}
            />
            <Field
              label={t('تصویر هیرو (URL)', 'Hero image URL')}
              value={String(appearance.heroImage ?? '')}
              onChange={(v) => setField('appearance', 'heroImage', v)}
            />
            <ToggleRow
              label={t('نمایش محصولات در صفحه اصلی', 'Show products on homepage')}
              value={Boolean(appearance.showProductsOnHome)}
              onChange={(v) => setField('appearance', 'showProductsOnHome', v)}
            />
            <ToggleRow
              label={t('نمایش محصولات منتخب', 'Show featured products')}
              value={Boolean(appearance.showFeatured)}
              onChange={(v) => setField('appearance', 'showFeatured', v)}
            />
            <ToggleRow
              label={t('نمایش بخش درباره ما', 'Show about section')}
              value={Boolean(appearance.showAboutSection)}
              onChange={(v) => setField('appearance', 'showAboutSection', v)}
            />
            <ToggleRow
              label={t('نمایش بخش تماس', 'Show contact section')}
              value={Boolean(appearance.showContactSection)}
              onChange={(v) => setField('appearance', 'showContactSection', v)}
            />
          </div>
        </ErpSectionCard>
      )}

      {tab === 'hero' && (
        <ErpSectionCard title={t('صفحه اصلی (Hero)', 'Homepage hero')}>
          <div className="grid gap-4">
            <Field label={t('عنوان اصلی', 'Title')} value={String(hero.title ?? '')} onChange={(v) => setField('hero', 'title', v)} />
            <Field label={t('زیرعنوان', 'Subtitle')} value={String(hero.subtitle ?? '')} onChange={(v) => setField('hero', 'subtitle', v)} textarea />
            <Field label={t('نشان (Badge)', 'Badge')} value={String(hero.badge ?? '')} onChange={(v) => setField('hero', 'badge', v)} />
            <Field label={t('تصویر (URL)', 'Image URL')} value={String(hero.imageUrl ?? '')} onChange={(v) => setField('hero', 'imageUrl', v)} />
            <Field label={t('متن دکمه (CTA)', 'CTA label')} value={String(hero.ctaLabel ?? '')} onChange={(v) => setField('hero', 'ctaLabel', v)} />
            <Field label={t('لینک CTA', 'CTA link')} value={String(hero.ctaHref ?? '')} onChange={(v) => setField('hero', 'ctaHref', v)} />
          </div>
        </ErpSectionCard>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  textarea,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  textarea?: boolean;
}) {
  return (
    <div>
      <label className={erpLabelCls}>{label}</label>
      {textarea ? (
        <textarea rows={3} className={erpFieldCls} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className={erpFieldCls} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2 rounded-xl border border-line bg-soft/30 px-3 py-2.5 text-xs font-bold text-ink">
      {label}
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
