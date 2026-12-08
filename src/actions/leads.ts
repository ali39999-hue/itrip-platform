'use server';

/**
 * Grain / Lead (Inquiry) management.
 *
 * Public inquiry creation is gated by login (CUSTOMER role required) — the
 * customer submits their own inquiry. Admin management is gated by RBAC
 * (lead:view / lead:manage).
 */

import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/domains/identity/permission-service';
import { safeAuth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { toPlain } from '@/lib/serialize';
import { RateLimiter } from '@/lib/security/rate-limiter';
import { z } from 'zod';

// ── Schemas ──────────────────────────────────────────────────────────────

/**
 * Iranian phone: accepts +98, 09, 9, and 05 variants. Normalized to digits only.
 */
const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?\d{9,13}$/, 'شماره تماس معتبر وارد کنید (9 تا 13 رقم)');

export const leadCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: phoneSchema,
  companyName: z.string().trim().max(160).optional().or(z.literal('')),
  subject: z.string().trim().max(160).optional().or(z.literal('')),
  productId: z.string().trim().min(1).optional().or(z.literal('')),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
});
export type LeadCreateInput = z.infer<typeof leadCreateSchema>;

export const leadNoteSchema = z.object({
  leadId: z.string().trim().min(1),
  content: z.string().trim().min(1).max(2000),
});

export const LEAD_STATUSES = ['NEW', 'IN_PROGRESS', 'CALLED', 'COMPLETED', 'CANCELLED'] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const leadStatusUpdateSchema = z.object({
  leadId: z.string().trim().min(1),
  status: z.enum(LEAD_STATUSES),
});

// ── Public inquiry (customer submits their own lead) ─────────────────────

export interface LeadActionResult {
  ok: boolean;
  error?: string;
  leadId?: string;
}

export async function createLeadAction(input: unknown): Promise<LeadActionResult> {
  try {
    const session = await safeAuth();
    if (!session?.user?.id) {
      return { ok: false, error: 'برای ثبت درخواست ابتدا وارد حساب خود شوید' };
    }
    // Rate limit: 5 inquiries per user per hour (anti-spam / flood guard).
    const rl = await RateLimiter.checkRateLimit(`lead:user:${session.user.id}`, 5, 3600);
    if (!rl.allowed) {
      return { ok: false, error: 'شماره درخواست‌های شما در این بازه زمانی به سقف مجاز رسیده است. لطفاً بعداً تلاش کنید.' };
    }
    const parsed = leadCreateSchema.parse(input);
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { name: true, phone: true, email: true },
    });

    const lead = await prisma.lead.create({
      data: {
        name: user?.name || parsed.name,
        phone: user?.phone || parsed.phone,
        companyName: parsed.companyName || null,
        subject: parsed.subject || null,
        productId: parsed.productId || null,
        description: parsed.description || null,
        status: 'NEW',
      },
    });
    revalidatePath('/admin/leads');
    revalidatePath('/inquiry');
    return { ok: true, leadId: lead.id };
  } catch (err) {
    if (err instanceof z.ZodError) {
      const first = err.issues[0];
      return { ok: false, error: first?.message || 'ورودی نامعتبر است' };
    }
    console.error('[leads.createLeadAction] error:', err);
    return { ok: false, error: 'خطا در ثبت درخواست' };
  }
}

/** Lists the current user's own inquiries (matched by phone or name). */
export async function getMyLeadsAction(): Promise<
  Array<{
    id: string;
    name: string;
    phone: string;
    status: string;
    subject: string | null;
    createdAt: string;
  }>
> {
  try {
    const session = await safeAuth();
    if (!session?.user?.id) return [];
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { name: true, phone: true },
    });
    if (!user) return [];
    const leads = await prisma.lead.findMany({
      where: {
        OR: [{ phone: user.phone || '' }, { name: user.name || '' }],
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, phone: true, status: true, subject: true, createdAt: true },
      take: 50,
    });
    return toPlain(leads) as never;
  } catch (err) {
    console.error('[leads.getMyLeadsAction] error:', err);
    return [];
  }
}

// ── Admin actions ────────────────────────────────────────────────────────

export interface AdminLeadRow {
  id: string;
  name: string;
  phone: string;
  companyName: string | null;
  subject: string | null;
  status: string;
  createdAt: string;
  productName: string | null;
  notesCount: number;
}

export async function listLeadsAdminAction(statusFilter?: string): Promise<AdminLeadRow[]> {
  try {
    await requirePermission('lead:view');
    const where = statusFilter ? { status: statusFilter as string } : {};
    const rows = await prisma.lead.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        name: true,
        phone: true,
        companyName: true,
        subject: true,
        status: true,
        createdAt: true,
        product: { select: { name: true } },
        _count: { select: { leadNotes: true } },
      },
    });
    return toPlain(rows).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      name: String(r.name),
      phone: String(r.phone),
      companyName: (r.companyName as string | null) ?? null,
      subject: (r.subject as string | null) ?? null,
      status: String(r.status),
      createdAt: (r.createdAt as Date).toISOString(),
      productName: ((r.product as { name: string } | null)?.name ?? null) as string | null,
      notesCount: ((r._count as { leadNotes: number }).leadNotes ?? 0) as number,
    }));
  } catch (err) {
    if (err instanceof Error && (err.message === 'Unauthorized' || err.message.startsWith('Forbidden'))) {
      return [];
    }
    console.error('[leads.listLeadsAdminAction] error:', err);
    return [];
  }
}

export interface AdminLeadDetail extends AdminLeadRow {
  description: string | null;
  notes: Array<{ id: string; content: string; authorName: string | null; createdAt: string }>;
  reviewedAt: string | null;
}

export async function getLeadDetailAction(leadId: string): Promise<AdminLeadDetail | null> {
  try {
    await requirePermission('lead:view');
    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      select: {
        id: true,
        name: true,
        phone: true,
        companyName: true,
        subject: true,
        description: true,
        status: true,
        createdAt: true,
        reviewedAt: true,
        product: { select: { name: true, slug: true } },
        leadNotes: {
          select: { id: true, content: true, createdAt: true, author: { select: { name: true } } },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { leadNotes: true } },
      },
    });
    if (!lead) return null;
    const plain = toPlain(lead) as Record<string, unknown>;
    return {
      id: plain.id as string,
      name: plain.name as string,
      phone: plain.phone as string,
      companyName: plain.companyName as string | null,
      subject: plain.subject as string | null,
      status: plain.status as string,
      createdAt: (plain.createdAt as Date).toISOString(),
      productName: ((plain.product as { name: string } | null)?.name ?? null) as string | null,
      notesCount: ((plain._count as { leadNotes: number }).leadNotes ?? 0),
      description: plain.description as string | null,
      reviewedAt: plain.reviewedAt ? (plain.reviewedAt as Date).toISOString() : null,
      notes: (plain.leadNotes as Array<Record<string, unknown>>).map((n) => ({
        id: n.id as string,
        content: n.content as string,
        authorName: ((n.author as { name?: string } | null)?.name ?? null),
        createdAt: (n.createdAt as Date).toISOString(),
      })),
    };
  } catch (err) {
    if (err instanceof Error && (err.message === 'Unauthorized' || err.message.startsWith('Forbidden'))) {
      return null;
    }
    console.error('[leads.getLeadDetailAction] error:', err);
    return null;
  }
}

export async function updateLeadStatusAction(input: unknown): Promise<LeadActionResult> {
  try {
    const actor = await requirePermission('lead:manage');
    const parsed = leadStatusUpdateSchema.parse(input);
    await prisma.lead.update({
      where: { id: parsed.leadId },
      data: { status: parsed.status, reviewedAt: new Date(), reviewedById: actor.id },
    });
    revalidatePath('/admin/leads');
    return { ok: true };
  } catch (err) {
    if (err instanceof z.ZodError) {
      return { ok: false, error: 'ورودی نامعتبر است' };
    }
    console.error('[leads.updateLeadStatusAction] error:', err);
    return { ok: false, error: 'خطا در تغییر وضعیت' };
  }
}

export async function addLeadNoteAction(input: unknown): Promise<LeadActionResult> {
  try {
    const actor = await requirePermission('lead:manage');
    const parsed = leadNoteSchema.parse(input);
    await prisma.leadNote.create({
      data: {
        leadId: parsed.leadId,
        authorId: actor.id,
        content: parsed.content,
      },
    });
    revalidatePath('/admin/leads');
    return { ok: true };
  } catch (err) {
    if (err instanceof z.ZodError) {
      return { ok: false, error: 'یادداشت نامعتبر است' };
    }
    console.error('[leads.addLeadNoteAction] error:', err);
    return { ok: false, error: 'خطا در ثبت یادداشت' };
  }
}
