/**
 * PRODUCTS.TEST.TS — unit tests for the product action schemas.
 */
import { describe, it, expect } from 'vitest';
import { productCreateSchema, productUpdateSchema, specsSchema } from './products';

describe('Product specs schema', () => {
  it('accepts a grain spec object', () => {
    const parsed = specsSchema.parse({
      moisture: '12%',
      protein: '11%',
      origin: 'Kerman',
      packaging: '50kg bags',
      grade: 'export',
    });
    expect(parsed.moisture).toBe('12%');
    expect(parsed.origin).toBe('Kerman');
  });

  it('rejects unknown spec keys (strict object)', () => {
    const result = specsSchema.safeParse({ unknownField: 'x' });
    expect(result.success).toBe(false);
  });
});

describe('Product create schema', () => {
  it('accepts a minimal valid product', () => {
    const parsed = productCreateSchema.parse({
      name: 'گندم بلدی',
      slug: 'gandom-beli',
    });
    expect(parsed.name).toBe('گندم بلدی');
    expect(parsed.slug).toBe('gandom-beli');
    expect(parsed.isPublished).toBeUndefined();
  });

  it('rejects a non-kebab-case slug', () => {
    const result = productCreateSchema.safeParse({
      name: 'گندم',
      slug: 'Gandom_Beli',
    });
    expect(result.success).toBe(false);
  });

  it('rejects a slug with spaces or uppercase', () => {
    const result = productCreateSchema.safeParse({
      name: 'گندم',
      slug: 'gandom beli',
    });
    expect(result.success).toBe(false);
  });
});

describe('Product update schema (partial)', () => {
  it('accepts an empty object (no fields updated)', () => {
    const parsed = productUpdateSchema.parse({});
    expect(Object.keys(parsed)).toHaveLength(0);
  });

  it('accepts a single-field update', () => {
    const parsed = productUpdateSchema.parse({ isPublished: true });
    expect(parsed.isPublished).toBe(true);
  });
});
