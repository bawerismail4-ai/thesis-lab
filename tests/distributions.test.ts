import { describe, expect, it } from 'vitest';
import {
  chiSquareTail, fCritical, fTail, incompleteBeta, normalCdf, normalQuantile,
  pText, significance, tCritical, tCdf, tTwoSided,
} from '../src/calc/distributions';

// Every expected number below is a published table value.
describe('the normal distribution', () => {
  it('matches the standard normal table', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 10);
    expect(normalCdf(1)).toBeCloseTo(0.841345, 5);
    expect(normalCdf(1.96)).toBeCloseTo(0.975002, 5);
    expect(normalCdf(-2.5)).toBeCloseTo(0.006210, 5);
  });

  it('turns a probability back into a z', () => {
    expect(normalQuantile(0.975)).toBeCloseTo(1.959964, 5);
    expect(normalQuantile(0.95)).toBeCloseTo(1.644854, 5);
    expect(normalQuantile(0.5)).toBeCloseTo(0, 8);
    expect(normalQuantile(0.025)).toBeCloseTo(-1.959964, 5);
  });
});

describe("Student's t", () => {
  it('matches the t table for the usual degrees of freedom', () => {
    expect(tCritical(0.95, 1)).toBeCloseTo(12.706, 3);
    expect(tCritical(0.95, 5)).toBeCloseTo(2.571, 3);
    expect(tCritical(0.95, 10)).toBeCloseTo(2.228, 3);
    expect(tCritical(0.95, 30)).toBeCloseTo(2.042, 3);
    expect(tCritical(0.99, 20)).toBeCloseTo(2.845, 3);
    expect(tCritical(0.95, 1000)).toBeCloseTo(1.962, 3);
  });

  it('gives the two-sided p-value', () => {
    expect(tTwoSided(2.228, 10)).toBeCloseTo(0.05, 3);
    expect(tTwoSided(0, 10)).toBeCloseTo(1, 10);
    expect(tTwoSided(4.587, 8)).toBeCloseTo(0.00177, 4);
    expect(tCdf(0, 7)).toBeCloseTo(0.5, 10);
  });
});

describe('the F distribution', () => {
  it('matches the F table at 5 %', () => {
    expect(fCritical(0.05, 1, 10)).toBeCloseTo(4.965, 2);
    expect(fCritical(0.05, 3, 12)).toBeCloseTo(3.490, 2);
    expect(fCritical(0.05, 9, 5)).toBeCloseTo(4.772, 2);
    expect(fCritical(0.01, 2, 20)).toBeCloseTo(5.849, 2);
  });

  it('gives the p-value of an F statistic', () => {
    expect(fTail(4.965, 1, 10)).toBeCloseTo(0.05, 3);
    expect(fTail(1, 5, 5)).toBeCloseTo(0.5, 6);
    expect(fTail(100, 3, 12)).toBeLessThan(0.0001);
  });
});

describe('other pieces', () => {
  it('computes the incomplete beta function', () => {
    expect(incompleteBeta(0.5, 1, 1)).toBeCloseTo(0.5, 10);
    expect(incompleteBeta(0.5, 2, 3)).toBeCloseTo(0.6875, 8);
    expect(incompleteBeta(0, 2, 3)).toBe(0);
    expect(incompleteBeta(1, 2, 3)).toBe(1);
  });

  it('computes chi-squared tails', () => {
    expect(chiSquareTail(3.841, 1)).toBeCloseTo(0.05, 3);
    expect(chiSquareTail(11.070, 5)).toBeCloseTo(0.05, 3);
  });

  it('writes p-values the way a thesis does', () => {
    expect(pText(0.0321)).toBe('0.0321');
    expect(pText(0.00002)).toBe('< 0.0001');
    expect(significance(0.03).stars).toBe('*');
    expect(significance(0.0005).text).toContain('highly significant');
    expect(significance(0.2).significant).toBe(false);
  });
});
