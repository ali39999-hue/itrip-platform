'use server';

/**
 * Grain / Showcase Catalog — Product & Category management.
 *
 * All actions are gated by relational RBAC (product:manage / product:publish).
 * Reads for the public site are served by server components that query Prisma
 * directly; these actions are for the admin panel and the public inquiry flow.
 */

import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/domains/identity/permission-service';
import { revalidatePath } from 'next/cache';
import { toPlain } from '@/lib/serialize';
import { z } from 'zod';

// ── Schemas ──────────────────────────────────────────────────────────────

export const specsSchema = z
  .object({
    moisture: z.string().trim().max(60).optional(),
    protein: z.string().trim().max(60).optional(),
    origin: z.string().trim().max(120).optional(),
    packaging: z.string().trim().max(120).optional(),
    grade: z.string().trim().max(60).optional(),
    other: z.string().trim().max(400).optional(),
  })
  .strict();
export type ProductSpecs = z.infer<typeof specsSchema>;

export const productCreateSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z
    .string()
    .trim()
    .max(180)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug must be lowercase kebab-case'),
  shortDescription: z.string().trim().max(600).optional().or(z.literal('')),
  fullDescription: z.string().trim().max(5000).optional().or(z.literal('')),
  specs: specsSchema.optional(),
  categoryId: z.string().trim().min(1).optional().or(z.literal('')),
  mainImage: z.string().trim().max(500).optional().or(z.literal('')),
  gallery: z.array(z.string().trim().max(500)).min(0).max(12).optional(),
  isPublished: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  displayOrder: z.number().int().min(0).max(9999).optional(),
  stock: z.number().int().min(0).optional().nullable(),
});
export type ProductCreateInput = z.infer<typeof productCreateSchema>;

export const productUpdateSchema = productCreateSchema.partial();
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;

// ── Read helpers (server components / dashboard) ────────────────────────

export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  price: number | null;
  mainImage: string | null;
  isPublished: boolean;
  isActive: boolean;
  isFeatured: boolean;
  displayOrder: number;
  categoryName: string | null;
  createdAt: string;
}

export async function listProducts(includeInactive = false): Promise<ProductListItem[]> {
  try {
    const where = includeInactive ? {} : {};
    const rows = await prisma.product.findMany({
      where,
      orderBy: [{ displayOrder: 'asc' }, { isFeatured: 'desc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        price: true,
        mainImage: true,
        isPublished: true,
        isActive: true,
        isFeatured: true,
        displayOrder: true,
        createdAt: true,
        category: { select: { name: true } },
      },
    });
    return toPlain(rows) as unknown as ProductListItem[];
  } catch (err) {
    console.error('[products.listProducts] error:', err);
    return [];
  }
}

export interface ProductDetail extends ProductListItem {
  fullDescription: string | null;
  specs: unknown | null;
  gallery: string[];
  categoryId: string | null;
  stock: number | null;
}

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  try {
    const row = await prisma.product.findUnique({
      where: { slug },
      include: { category: { select: { name: true, slug: true } } },
    });
    if (!row) return null;
    return toPlain(row) as unknown as ProductDetail;
  } catch (err) {
    console.error('[products.getProductBySlug] error:', err);
    return null;
  }
}

export async function listCategories(includeInactive = false): Promise<
  Array<{ id: string; name: string; slug: string; image: string | null; productCount: number; isActive: boolean }>
> {
  try {
    const where = includeInactive ? {} : { isActive: true };
    const rows = await prisma.productCategory.findMany({
      where,
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, slug: true, image: true, productCount: true, isActive: true },
    });
    return toPlain(rows) as never;
  } catch (err) {
    console.error('[products.listCategories] error:', err);
    return [];
  }
}

// ── Admin actions ────────────────────────────────────────────────────────

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export async function createProductAction(input: unknown): Promise<ActionResult> {
  try {
    const actor = await requirePermission('product:manage');
    const parsed = productCreateSchema.parse(input);
    await prisma.product.create({
      data: {
        name: parsed.name,
        slug: parsed.slug,
        shortDescription: parsed.shortDescription || null,
        fullDescription: parsed.fullDescription || null,
        specs: parsed.specs ? JSON.stringify(parsed.specs) : undefined,
        categoryId: parsed.categoryId || null,
        mainImage: parsed.mainImage || null,
        gallery: parsed.gallery ?? [],
        isPublished: parsed.isPublished ?? false,
        isActive: parsed.isActive ?? true,
        isFeatured: parsed.isFeatured ?? false,
        displayOrder: parsed.displayOrder ?? 0,
        stock: parsed.stock ?? null,
        createdById: actor.id,
      },
    });
    revalidatePath('/products');
    revalidatePath('/admin/products');
    return { ok: true };
  } catch (err) {
    if (err instanceof Error && (err.message === 'Unauthorized' || err.message.startsWith('Forbidden'))) {
      return { ok: false, error: 'دسترسی‌سازی نشده است' };
    }
    if (err instanceof z.ZodError) {
      const first = err.issues[0];
      return { ok: false, error: first?.message || 'ورودی نامعتبر است' };
    }
    console.error('[products.createProductAction] error:', err);
    return { ok: false, error: 'خطا در ثبت محصول' };
  }
}

export async function updateProductAction(productId: string, input: unknown): Promise<ActionResult> {
  try {
    const actor = await requirePermission('product:manage');
    const parsed = productUpdateSchema.parse(input);
    const data: Record<string, unknown> = {
      ...parsed,
      specs: parsed.specs ? JSON.stringify(parsed.specs) : undefined,
      updatedById: actor.id,
    };
    // Clear specs to null when explicitly set to empty object.
    if (parsed.specs === undefined && (input as { specs?: unknown }).specs !== undefined) {
      data.specs = null;
    }
    await prisma.product.update({ where: { id: productId }, data });
    revalidatePath('/products');
    revalidatePath('/products/[slug]');
    revalidatePath('/admin/products');
    return { ok: true };
  } catch (err) {
    if (err instanceof Error && (err.message === 'Unauthorized' || err.message.startsWith('Forbidden'))) {
      return { ok: false, error: 'دسترسی‌سازی نشده است' };
    }
    if (err instanceof z.ZodError) {
      const first = err.issues[0];
      return { ok: false, error: first?.message || 'ورودی نامعتبر است' };
    }
    console.error('[products.updateProductAction] error:', err);
    return { ok: false, error: 'خطا در ویرایش محصول' };
  }
}

export async function toggleProductPublishAction(productId: string): Promise<ActionResult> {
  try {
    const actor = await requirePermission('product:publish');
    const product = await prisma.product.findUnique({ where: { id: productId }, select: { isPublished: true } });
    if (!product) return { ok: false, error: 'محصول یافت نشد' };
    await prisma.product.update({
      where: { id: productId },
      data: { isPublished: !product.isPublished, updatedById: actor.id },
    });
    revalidatePath('/products');
    revalidatePath('/admin/products');
    return { ok: true };
  } catch (err) {
    if (err instanceof Error && (err.message === 'Unauthorized' || err.message.startsWith('Forbidden'))) {
      return { ok: false, error: 'دسترسی‌سازی نشده است' };
    }
    console.error('[products.toggleProductPublishAction] error:', err);
    return { ok: false, error: 'خطا در تغییر وضعیت انتشار' };
  }
}

export async function deleteProductAction(productId: string): Promise<ActionResult> {
  try {
    const actor = await requirePermission('product:manage');
    // Archive rather than hard-delete: soft flag + remove public visibility.
    await prisma.product.update({
      where: { id: productId },
      data: { isActive: false, isPublished: false, updatedById: actor.id },
    });
    revalidatePath('/products');
    revalidatePath('/admin/products');
    return { ok: true };
  } catch (err) {
    if (err instanceof Error && (err.message === 'Unauthorized' || err.message.startsWith('Forbidden'))) {
      return { ok: false, error: 'دسترسی‌سازی نشده است' };
    }
    console.error('[products.deleteProductAction] error:', err);
    return { ok: false, error: 'خطا در حذف محصول' };
  }
}

export async function createCategoryAction(input: {
  name: string;
  slug: string;
  description?: string;
  image?: string;
}): Promise<ActionResult> {
  try {
    const actor = await requirePermission('product:manage');
    void actor;
    await prisma.productCategory.create({
      data: {
        name: input.name,
        slug: input.slug,
        description: input.description || null,
        image: input.image || null,
      },
    });
    revalidatePath('/products');
    revalidatePath('/admin/products');
    return { ok: true };
  } catch (err) {
    console.error('[products.createCategoryAction] error:', err);
    return { ok: false, error: 'خطا در ثبت دسته‌بندی' };
  }
}
