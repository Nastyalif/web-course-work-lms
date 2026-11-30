import { describe, expect, it } from 'vitest';
import { calculateProgressPercent } from '../src/shared/progress.js';

describe('calculateProgressPercent', () => {
  it('returns 0 when there are no lessons', () => {
    expect(calculateProgressPercent(0, 0)).toBe(0);
  });

  it('rounds to the nearest percent', () => {
    expect(calculateProgressPercent(3, 1)).toBe(33);
    expect(calculateProgressPercent(3, 2)).toBe(67);
  });

  it('returns 100 when all lessons are completed', () => {
    expect(calculateProgressPercent(12, 12)).toBe(100);
  });

  it('returns 0 when nothing is completed yet', () => {
    expect(calculateProgressPercent(12, 0)).toBe(0);
  });
});
