import { prisma } from '@/lib/prisma';
import { z } from 'zod';

/**
 * CMS Site Content — typed overrides for hardcoded page blocks.
 *
 * Each key stores a JSON payload validated here. Sections read their override
 * through the homepage server component and fall back to their built-in
 * defaults when a key is absent, so deleting a row always reverts to the
 * shipped content.
 */

export const SITE_CONTENT_KEYS = [
  'home.hero',
  'home.promos',
  'home.routes',
  'home.faq',
  'home.support',
  'site.announcement',
  'finance.fx_rates',
  'account.hero',
  'account.sidebar',
  'account.loyalty',
  'support.page',
  'services.transfers',
  'services.visa',
  'services.cip',
  'services.insurance',
  // Grain / B2B trading vertical
  'grain.hero',
  'grain.about',
  'grain.contact',
  'grain.appearance',
] as const;
export type SiteContentKey = (typeof SITE_CONTENT_KEYS)[number];

// ==================== Payload schemas ====================

// Text pairs: when an admin override exists, locales outside fa/en fall back
// to the English value (the public lt() defaults stay untouched otherwise).
// ar/zh/ru are accepted optionally so five-locale defaults (FaqSection, etc.)
// type-check against the same override contract.
const textPair = z.object({
  fa: z.string().trim().max(300),
  en: z.string().trim().max(300),
  ar: z.string().trim().max(300).optional(),
  zh: z.string().trim().max(300).optional(),
  ru: z.string().trim().max(300).optional(),
});

export const heroSchema = z
  .object({
    title: textPair.partial().optional(),
    subtitle: textPair.partial().optional(),
    imageUrl: z.string().trim().url().max(500).optional().or(z.literal('')),
  })
  .strict();

export const promoBannerSchema = z
  .object({
    id: z.string().trim().min(1).max(40),
    tag: textPair,
    title: textPair,
    subtitle: textPair,
    cta: textPair,
    href: z.string().trim().min(1).max(500),
    img: z.string().trim().url().max(500),
    gradient: z.string().trim().max(200).optional(),
    badgeBg: z.string().trim().max(100).optional(),
    icon: z.enum(['Plane', 'Hotel', 'ShieldCheck', 'Sparkles', 'Compass', 'Gift']).optional(),
  })
  .strict();

export const promosSchema = z.array(promoBannerSchema).min(1).max(6);

export const popularRouteSchema = z
  .object({
    fromFa: z.string().trim().min(1).max(60),
    fromEn: z.string().trim().min(1).max(60),
    toFa: z.string().trim().min(1).max(60),
    toEn: z.string().trim().min(1).max(60),
    airlineFa: z.string().trim().min(1).max(80),
    airlineEn: z.string().trim().min(1).max(80),
    duration: z.string().trim().min(1).max(40),
    durationEn: z.string().trim().min(1).max(40),
    price: z.number().int().min(100000).max(10_000_000_000),
    img: z.string().trim().url().max(500),
  })
  .strict();

export const routesSchema = z.array(popularRouteSchema).min(1).max(12);

export const faqItemSchema = z
  .object({
    q: textPair,
    a: z.object({
      fa: z.string().trim().min(1).max(2000),
      en: z.string().trim().min(1).max(4000),
      ar: z.string().trim().min(1).max(4000).optional(),
      zh: z.string().trim().min(1).max(4000).optional(),
      ru: z.string().trim().min(1).max(4000).optional(),
    }),
  })
  .strict();

export const faqSchema = z.array(faqItemSchema).min(1).max(20);

// Global announcement banner (ERP Quick Actions → Global Announcement).
// `active: false` hides it without deleting the content.
export const announcementSchema = z
  .object({
    title: textPair,
    message: textPair,
    tone: z.enum(['info', 'warn', 'critical']).optional(),
    active: z.boolean(),
  })
  .strict();

export const fxRatesSchema = z
  .object({
    USDT: z.string().trim().regex(/^\d+$/),
    AED: z.string().trim().regex(/^\d+$/),
    EUR: z.string().trim().regex(/^\d+$/),
  })
  .strict();

export const supportSectionSchema = z
  .object({
    title: textPair.partial().optional(),
    subtitle: textPair.partial().optional(),
    phone: z.string().trim().max(40).optional(),
    phoneDisplay: textPair.partial().optional(),
  })
  .strict();

// ---- Customer account panel (پنل مشتری داینامیک) ----

export const accountSidebarLinkSchema = z
  .object({
    href: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .refine((v) => v.startsWith('/') && !v.includes('..'), { message: 'href must be an in-app absolute path' }),
    label: textPair,
    icon: z.enum(['LayoutGrid', 'Users', 'PlaneTakeoff', 'Gift', 'Bot', 'Building', 'Star', 'Headphones']).optional(),
  })
  .strict();

export const accountSidebarSchema = z
  .object({
    links: z.array(accountSidebarLinkSchema).min(3).max(10),
    badgeText: textPair.optional(),
    pointsLabel: textPair.optional(),
  })
  .strict();

export const accountHeroSchema = z
  .object({
    title: textPair.optional(),
    subtitle: textPair.optional(),
  })
  .strict();

export const accountLoyaltySchema = z
  .object({
    enabled: z.boolean(),
    perkText: textPair.optional(),
    tierNames: z
      .object({
        BRONZE: textPair.optional(),
        SILVER: textPair.optional(),
        GOLD: textPair.optional(),
        PLATINUM: textPair.optional(),
      })
      .optional(),
  })
  .strict();

export const supportPageSchema = z
  .object({
    phone: z.string().trim().max(40).optional(),
    phoneDisplay: textPair.partial().optional(),
    email: z.string().trim().email().max(200).optional(),
    telegram: z.string().trim().max(100).optional(),
    faq: faqSchema.optional(),
  })
  .strict();

export const transferOptionSchema = z
  .object({
    id: z.string().trim().min(1).max(50),
    vehicleType: z.string().trim().min(1).max(100),
    vehicleTypeEn: z.string().trim().min(1).max(100),
    from: z.string().trim().min(1).max(100),
    fromEn: z.string().trim().min(1).max(100),
    to: z.string().trim().min(1).max(100),
    toEn: z.string().trim().min(1).max(100),
    price: z.number().int().min(100000).max(10_000_000_000),
    capacity: z.number().int().min(1).max(100),
    luggage: z.number().int().min(0).max(100),
    durationMinutes: z.number().int().min(1).max(1440),
  })
  .strict();

export const transfersSchema = z.array(transferOptionSchema).min(1).max(30);

export const visaServiceSchema = z
  .object({
    id: z.string().trim().min(1).max(50),
    countryFa: z.string().trim().min(1).max(100),
    countryEn: z.string().trim().min(1).max(100),
    processingDays: z.number().int().min(1).max(90),
    price: z.number().int().min(100000).max(10_000_000_000),
    type: z.string().trim().min(1).max(100),
    typeEn: z.string().trim().min(1).max(100),
    approvalRate: z.number().min(0).max(100),
  })
  .strict();

export const visasSchema = z.array(visaServiceSchema).min(1).max(30);

export const cipAirportSchema = z
  .object({
    id: z.string().trim().min(1).max(50),
    airportCode: z.string().trim().min(3).max(4),
    airportNameFa: z.string().trim().min(1).max(150),
    airportNameEn: z.string().trim().min(1).max(150),
    cityFa: z.string().trim().min(1).max(100),
    cityEn: z.string().trim().min(1).max(100),
    countryCode: z.string().trim().min(2).max(10),
    terminal: z.string().trim().min(1).max(200),
    basePriceAdult: z.number().int().min(100000).max(100_000_000),
    basePriceGuest: z.number().int().min(0).max(50_000_000),
    petServicePrice: z.number().int().min(0).max(50_000_000),
    wheelchairPrice: z.number().int().min(0).max(50_000_000),
    suite6hPrice: z.number().int().min(0).max(50_000_000),
    suite10hPrice: z.number().int().min(0).max(50_000_000),
    suiteOvernightPrice: z.number().int().min(0).max(50_000_000),
    descriptionFa: z.string().trim().max(1000).optional(),
    descriptionEn: z.string().trim().max(1000).optional(),
    featuresFa: z.array(z.string().trim().max(200)).optional(),
    featuresEn: z.array(z.string().trim().max(200)).optional(),
    image: z.string().trim().url().max(500).optional().or(z.literal('')),
    gallery: z.array(z.string().trim().url().max(500)).optional(),
    rating: z.number().min(0).max(5).optional(),
    reviewsCount: z.number().int().min(0).optional(),
    isFlagship: z.boolean().optional(),
  })
  .strict();

export const cipAirportsSchema = z.array(cipAirportSchema).min(1).max(30);

export const insurancePlanContentSchema = z
  .object({
    id: z.string().trim().min(1).max(50),
    companyId: z.string().trim().min(1).max(50),
    assistanceId: z.string().trim().min(1).max(50),
    coverageEur: z.union([z.literal(10000), z.literal(30000), z.literal(50000)]),
    basePriceToman1to7Days: z.number().int().min(10000).max(50_000_000),
    topPerksFa: z.array(z.string().trim().max(200)).optional(),
    topPerksEn: z.array(z.string().trim().max(200)).optional(),
  })
  .strict();

export const insurancePlansSchema = z.array(insurancePlanContentSchema).min(1).max(50);

// ── Grain / B2B trading vertical ────────────────────────────────────────

export const grainHeroSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    subtitle: z.string().trim().max(600).optional(),
    imageUrl: z.string().trim().max(500).optional().or(z.literal('')),
    ctaLabel: z.string().trim().max(80).optional(),
    ctaHref: z.string().trim().min(1).max(200).optional(),
    badge: z.string().trim().max(120).optional(),
  })
  .strict();

export const grainAboutSchema = z
  .object({
    title: z.string().trim().max(160).optional(),
    companyIntro: z.string().trim().max(3000).optional(),
    history: z.string().trim().max(3000).optional(),
    mission: z.string().trim().max(1500).optional(),
    values: z.array(z.string().trim().max(300)).min(0).max(12).optional(),
    images: z.array(z.string().trim().max(500)).min(0).max(8).optional(),
  })
  .strict();

export const grainContactSchema = z
  .object({
    phone: z.string().trim().max(40).optional(),
    email: z.string().trim().max(200).optional(),
    address: z.string().trim().max(400).optional(),
    hours: z.string().trim().max(200).optional(),
    telegram: z.string().trim().max(100).optional(),
    instagram: z.string().trim().max(100).optional(),
    whatsapp: z.string().trim().max(100).optional(),
  })
  .strict();

export const grainAppearanceSchema = z
  .object({
    primaryColor: z.string().trim().max(20).optional(),
    accentColor: z.string().trim().max(20).optional(),
    bannerImage: z.string().trim().max(500).optional().or(z.literal('')),
    heroImage: z.string().trim().max(500).optional().or(z.literal('')),
    showProductsOnHome: z.boolean().optional(),
    showFeatured: z.boolean().optional(),
    showAboutSection: z.boolean().optional(),
    showContactSection: z.boolean().optional(),
  })
  .strict();

export const SITE_CONTENT_SCHEMAS: Record<SiteContentKey, z.ZodTypeAny> = {
  'home.hero': heroSchema,
  'home.promos': promosSchema,
  'home.routes': routesSchema,
  'home.faq': faqSchema,
  'home.support': supportSectionSchema,
  'site.announcement': announcementSchema,
  'finance.fx_rates': fxRatesSchema,
  'account.hero': accountHeroSchema,
  'account.sidebar': accountSidebarSchema,
  'account.loyalty': accountLoyaltySchema,
  'support.page': supportPageSchema,
  'services.transfers': transfersSchema,
  'services.visa': visasSchema,
  'services.cip': cipAirportsSchema,
  'services.insurance': insurancePlansSchema,
  'grain.hero': grainHeroSchema,
  'grain.about': grainAboutSchema,
  'grain.contact': grainContactSchema,
  'grain.appearance': grainAppearanceSchema,
};

export type HeroOverride = z.infer<typeof heroSchema>;
export type GrainHeroOverride = z.infer<typeof grainHeroSchema>;
export type GrainAboutOverride = z.infer<typeof grainAboutSchema>;
export type GrainContactOverride = z.infer<typeof grainContactSchema>;
export type GrainAppearanceOverride = z.infer<typeof grainAppearanceSchema>;
export type PromoBannerOverride = z.infer<typeof promoBannerSchema>;
export type PopularRouteOverride = z.infer<typeof popularRouteSchema>;
export type FaqItemOverride = z.infer<typeof faqItemSchema>;
export type AnnouncementOverride = z.infer<typeof announcementSchema>;
export type FxRatesOverride = z.infer<typeof fxRatesSchema>;
export type SupportOverride = z.infer<typeof supportSectionSchema>;
export type AccountSidebarOverride = z.infer<typeof accountSidebarSchema>;
export type AccountHeroOverride = z.infer<typeof accountHeroSchema>;
export type AccountLoyaltyOverride = z.infer<typeof accountLoyaltySchema>;
export type SupportPageOverride = z.infer<typeof supportPageSchema>;
export type TransfersOverride = z.infer<typeof transfersSchema>;
export type VisasOverride = z.infer<typeof visasSchema>;

export interface SiteContentEntry {
  key: SiteContentKey;
  payload: unknown;
  updatedBy: string | null;
  updatedAt: Date;
}

class SiteContentService {
  /** Validates raw JSON against the key's schema; returns the parsed payload. */
  static parsePayload(key: SiteContentKey, raw: unknown): unknown {
    const result = SITE_CONTENT_SCHEMAS[key].safeParse(raw);
    if (!result.success) {
      const first = result.error.issues[0];
      throw new Error(`محتوای کلید «${key}» معتبر نیست: ${first?.path.join('.') || ''} ${first?.message || ''}`.trim());
    }
    return result.data;
  }

  /** Lists every stored override. Invalid rows are returned as-is for admin visibility. */
  static async list(): Promise<SiteContentEntry[]> {
    try {
      const rows = await prisma.siteContent.findMany({ orderBy: { key: 'asc' } });
      return rows.map((row) => {
        let payload: unknown = null;
        try {
          payload = JSON.parse(row.payload);
        } catch {
          payload = null;
        }
        return { key: row.key as SiteContentKey, payload, updatedBy: row.updatedBy, updatedAt: row.updatedAt };
      });
    } catch (err) {
      console.warn('[SiteContentService.list] Database query notice:', err);
      return [];
    }
  }

  /** Returns the parsed payload stored for a key, or null when absent/invalid. */
  static async get<T>(key: SiteContentKey): Promise<T | null> {
    try {
      const row = await prisma.siteContent.findUnique({ where: { key } });
      if (!row) return null;
      const parsed = SITE_CONTENT_SCHEMAS[key].safeParse(JSON.parse(row.payload));
      return parsed.success ? (parsed.data as T) : null;
    } catch {
      return null;
    }
  }

  static async upsert(key: SiteContentKey, payload: unknown, updatedBy?: string): Promise<SiteContentEntry> {
    const valid = SiteContentService.parsePayload(key, payload);
    const row = await prisma.siteContent.upsert({
      where: { key },
      update: { payload: JSON.stringify(valid), updatedBy: updatedBy ?? null },
      create: { key, payload: JSON.stringify(valid), updatedBy: updatedBy ?? null },
    });
    return { key, payload: valid, updatedBy: row.updatedBy, updatedAt: row.updatedAt };
  }

  static async remove(key: SiteContentKey): Promise<void> {
    try {
      await prisma.siteContent.deleteMany({ where: { key } });
    } catch (err) {
      console.warn('[SiteContentService.remove] Database deletion notice:', err);
    }
  }
}

export { SiteContentService };
