import {
  SiteContentService,
  type GrainHeroOverride,
  type GrainAboutOverride,
  type GrainContactOverride,
  type GrainAppearanceOverride,
} from './SiteContentService';

/**
 * Grain / B2B trading site content — typed overrides with safe built-in
 * defaults. Each getter returns the stored override, or falls back to a
 * Persian default when the key is absent/invalid (same revert-to-defaults
 * contract as SiteContentService).
 */

export const GRAIN_DEFAULTS = {
  hero: {
    title: 'بازرگانی ذرات و دانه‌های غلات',
    subtitle: 'تأمین پایدار، باکیفیت و قابل اعتماد دانه‌های غلات به سراسر کشور و بازارهای صادراتی',
    imageUrl: '',
    ctaLabel: 'استعلام قیمت',
    ctaHref: '/inquiry',
    badge: 'صادرات و واردات',
  } satisfies GrainHeroOverride,
  about: {
    title: 'درباره ما',
    companyIntro:
      'شرکت ما با سال‌ها تجربه در زمینه بازرگانی ذرات و دانه‌های غلات، تأمین‌کننده پایدار گندم، جو، ذرت، کنجاله و سایر دانه‌های روغنی است. ما با اتکا به شبکه‌ی گسترده‌ی تأمین‌کنندگان و استانداردهای کیفی، محصولاتی سالم و قابل اعتماد به مشتریان خود ارائه می‌دهیم.',
    history:
      'فعالیت ما از تأمین برای بازار داخلی آغاز شد و با گسترش به بازارهای صادراتی، به یکی از تأمین‌کنندگان معتبر در این حوزه تبدیل شد.',
    mission: 'تأمین پایدار، کیفیت بالا و پاسخگویی سریع به نیازهای مشتریان صنعتی و تجاری.',
    values: ['کیفیت', 'قابلیت اتکا', 'پایداری', 'پاسخگویی', 'شفافیت'],
    images: [],
  } satisfies GrainAboutOverride,
  contact: {
    phone: '+98 21 9100 0000',
    email: 'info@grainco.ir',
    address: 'تهران، خیابان ولیعظم، پلاک ۱',
    hours: 'شنبه تا چهارشنبه ۸ تا ۱۷',
    telegram: 'grainco_ir',
    instagram: 'grainco.ir',
    whatsapp: '+98 912 000 0000',
  } satisfies GrainContactOverride,
  appearance: {
    primaryColor: '#00A9A5',
    accentColor: '#F0A62A',
    bannerImage: '',
    heroImage: '',
    showProductsOnHome: true,
    showFeatured: true,
    showAboutSection: true,
    showContactSection: true,
  } satisfies GrainAppearanceOverride,
};

export async function getGrainHero(): Promise<GrainHeroOverride> {
  const stored = await SiteContentService.get<GrainHeroOverride>('grain.hero');
  return stored ?? GRAIN_DEFAULTS.hero;
}

export async function getGrainAbout(): Promise<GrainAboutOverride> {
  const stored = await SiteContentService.get<GrainAboutOverride>('grain.about');
  return { ...GRAIN_DEFAULTS.about, ...stored };
}

export async function getGrainContact(): Promise<GrainContactOverride> {
  const stored = await SiteContentService.get<GrainContactOverride>('grain.contact');
  return { ...GRAIN_DEFAULTS.contact, ...stored };
}

export async function getGrainAppearance(): Promise<GrainAppearanceOverride> {
  const stored = await SiteContentService.get<GrainAppearanceOverride>('grain.appearance');
  return { ...GRAIN_DEFAULTS.appearance, ...stored };
}

export async function saveGrainContent(
  key: 'grain.hero' | 'grain.about' | 'grain.contact' | 'grain.appearance',
  payload: unknown,
  updatedBy?: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    await SiteContentService.upsert(key, payload, updatedBy);
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'خطا در ذخیره‌سازی محتوا';
    return { ok: false, error: msg };
  }
}

export async function resetGrainContent(
  key: 'grain.hero' | 'grain.about' | 'grain.contact' | 'grain.appearance',
): Promise<void> {
  await SiteContentService.remove(key);
}
