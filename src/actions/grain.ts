'use server';

/**
 * Grain site content admin actions — about / contact / appearance / hero.
 * Gated by appearance:manage / page:manage / homepage:manage.
 */

import { requirePermission } from '@/domains/identity/permission-service';
import { revalidatePath } from 'next/cache';
import { toPlain } from '@/lib/serialize';
import {
  getGrainHero,
  getGrainAbout,
  getGrainContact,
  getGrainAppearance,
  saveGrainContent,
  resetGrainContent,
} from '@/domains/content/GrainContentService';

export interface GrainAdminContent {
  about: Record<string, unknown>;
  contact: Record<string, unknown>;
  appearance: Record<string, unknown>;
  hero: Record<string, unknown>;
}

export async function getGrainContentForAdmin(): Promise<GrainAdminContent> {
  try {
    await requirePermission(['appearance:manage', 'page:manage', 'homepage:manage']);
    const [hero, about, contact, appearance] = await Promise.all([
      getGrainHero(),
      getGrainAbout(),
      getGrainContact(),
      getGrainAppearance(),
    ]);
    return {
      hero: toPlain(hero) as Record<string, unknown>,
      about: toPlain(about) as Record<string, unknown>,
      contact: toPlain(contact) as Record<string, unknown>,
      appearance: toPlain(appearance) as Record<string, unknown>,
    };
  } catch (err) {
    if (err instanceof Error && (err.message === 'Unauthorized' || err.message.startsWith('Forbidden'))) {
      throw err;
    }
    throw new Error('خطا در بارگذاری محتوای بازرگانی');
  }
}

export async function saveGrainContentAction(
  section: 'grain.hero' | 'grain.about' | 'grain.contact' | 'grain.appearance',
  payload: unknown,
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requirePermission(['appearance:manage', 'page:manage', 'homepage:manage']);
    const result = await saveGrainContent(section, payload);
    if (result.ok) {
      revalidatePath('/');
      revalidatePath('/about');
      revalidatePath('/contact');
      revalidatePath('/products');
    }
    return result;
  } catch (err) {
    if (err instanceof Error && (err.message === 'Unauthorized' || err.message.startsWith('Forbidden'))) {
      return { ok: false, error: 'دسترسی‌سازی نشده است' };
    }
    return { ok: false, error: err instanceof Error ? err.message : 'خطا در ذخیره‌سازی' };
  }
}

export async function resetGrainContentAction(
  section: 'grain.hero' | 'grain.about' | 'grain.contact' | 'grain.appearance',
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requirePermission(['appearance:manage', 'page:manage', 'homepage:manage']);
    await resetGrainContent(section);
    revalidatePath('/');
    revalidatePath('/about');
    revalidatePath('/contact');
    revalidatePath('/products');
    return { ok: true };
  } catch (err) {
    if (err instanceof Error && (err.message === 'Unauthorized' || err.message.startsWith('Forbidden'))) {
      return { ok: false, error: 'دسترسی‌سازی نشده است' };
    }
    return { ok: false, error: 'خطا در بازنشانی' };
  }
}
