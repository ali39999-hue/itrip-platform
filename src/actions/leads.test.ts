/**
 * LEADS.TEST.TS — unit tests for the grain lead (inquiry) action schema
 * and status contracts.
 */
import { describe, it, expect } from 'vitest';
import { leadCreateSchema, leadStatusUpdateSchema, LEAD_STATUSES } from './leads';

describe('Lead create schema', () => {
  it('accepts a valid inquiry with required name + phone', () => {
    const parsed = leadCreateSchema.parse({
      name: 'علی رضایی',
      phone: '+989120000000',
      companyName: 'شرکت آذین',
      subject: 'استعلام قیمت گندم',
      productId: 'prod-1',
      description: '۱۰۰ تن گندم بلدی نیاز دارم',
    });
    expect(parsed.name).toBe('علی رضایی');
    expect(parsed.phone).toBe('+989120000000');
    expect(parsed.companyName).toBe('شرکت آذین');
  });

  it('rejects a phone that is not a valid Iranian number', () => {
    const result = leadCreateSchema.safeParse({
      name: 'Test',
      phone: 'abc',
    });
    expect(result.success).toBe(false);
  });

  it('rejects a name shorter than 2 characters', () => {
    const result = leadCreateSchema.safeParse({
      name: 'A',
      phone: '+989120000000',
    });
    expect(result.success).toBe(false);
  });

  it('treats empty companyName/subject/productId/description as optional', () => {
    const parsed = leadCreateSchema.parse({
      name: 'علی رضایی',
      phone: '+989120000000',
    });
    expect(parsed.companyName).toBeUndefined();
    expect(parsed.subject).toBeUndefined();
    expect(parsed.productId).toBeUndefined();
  });
});

describe('Lead status update schema', () => {
  it('accepts every defined status', () => {
    for (const s of LEAD_STATUSES) {
      const parsed = leadStatusUpdateSchema.parse({ leadId: 'l1', status: s });
      expect(parsed.status).toBe(s);
    }
  });

  it('rejects an unknown status', () => {
    const result = leadStatusUpdateSchema.safeParse({
      leadId: 'l1',
      status: 'BOGUS',
    });
    expect(result.success).toBe(false);
  });
});
