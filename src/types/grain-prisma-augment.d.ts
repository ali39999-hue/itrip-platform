/**
 * Type augmentation for the grain / showcase catalog models.
 *
 * The checked-in Prisma client (node_modules/.prisma/client) was generated
 * before the Product / ProductCategory / Lead / LeadNote models were added to
 * prisma/schema.prisma, so the generated type surface is missing these models.
 * This declaration file extends the Prisma namespace with the model property
 * accessors so the TypeScript compiler accepts `prisma.product`,
 * `prisma.productCategory`, `prisma.lead` and `prisma.leadNote` until the
 * client is regenerated (run `npx prisma generate` on a host where the WASM
 * validator can process the full 96-model schema).
 *
 * Field shapes mirror prisma/schema.prisma exactly.
 */

import type { Prisma } from '@prisma/client';

// ── Model row shapes ─────────────────────────────────────────────────────

export interface GrainProductCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  isActive: boolean;
  displayOrder: number;
  productCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface GrainProduct {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  fullDescription: string | null;
  price: number | null;
  oldPrice: number | null;
  currency: string;
  mainImage: string | null;
  gallery: string[];
  categoryId: string | null;
  category: GrainProductCategory | null;
  isPublished: boolean;
  isActive: boolean;
  isFeatured: boolean;
  displayOrder: number;
  stock: number | null;
  specs: Prisma.JsonValue | null;
  createdById: string | null;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  createdBy: unknown | null;
  updatedBy: unknown | null;
  leads: GrainLead[];
}

export interface GrainLead {
  id: string;
  name: string;
  phone: string;
  productId: string | null;
  product: GrainProduct | null;
  companyName: string | null;
  subject: string | null;
  description: string | null;
  status: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  reviewedAt: Date | null;
  reviewedById: string | null;
  reviewedBy: unknown | null;
  leadNotes: GrainLeadNote[];
}

export interface GrainLeadNote {
  id: string;
  leadId: string;
  lead: GrainLead;
  authorId: string | null;
  author: unknown | null;
  content: string;
  createdAt: Date;
}

// ── PrismaClient property augmentation ──────────────────────────────────

type GrainModelDelegated<T> = import('@prisma/client').Prisma.ModelDelegate<
  T,
  import('@prisma/client').Prisma.ModelDelegateOptions,
  never
>;

declare module '@prisma/client' {
  export interface PrismaClient {
    product: GrainModelDelegated<GrainProduct>;
    productCategory: GrainModelDelegated<GrainProductCategory>;
    lead: GrainModelDelegated<GrainLead>;
    leadNote: GrainModelDelegated<GrainLeadNote>;
  }
}
