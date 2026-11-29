import { describe, expect, it } from 'vitest';
import { buildPage, resolvePagination } from '../src/shared/pagination.js';

describe('resolvePagination', () => {
  it('defaults to page 1 and pageSize 12', () => {
    const result = resolvePagination({});
    expect(result).toEqual({ page: 1, pageSize: 12, skip: 0, take: 12 });
  });

  it('computes skip from page and pageSize', () => {
    const result = resolvePagination({ page: 3, pageSize: 10 });
    expect(result).toEqual({ page: 3, pageSize: 10, skip: 20, take: 10 });
  });

  it('clamps pageSize to the maximum of 50', () => {
    const result = resolvePagination({ pageSize: 500 });
    expect(result.pageSize).toBe(50);
  });

  it('falls back to defaults for invalid page or pageSize', () => {
    const result = resolvePagination({ page: 0, pageSize: -5 });
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(12);
  });
});

describe('buildPage', () => {
  it('computes totalPages by rounding up', () => {
    const page = buildPage(['a', 'b'], 25, 1, 12);
    expect(page.totalPages).toBe(3);
  });

  it('returns zero total pages for zero total', () => {
    const page = buildPage([], 0, 1, 12);
    expect(page.totalPages).toBe(0);
  });

  it('returns exact totalPages when total is a multiple of pageSize', () => {
    const page = buildPage([], 24, 2, 12);
    expect(page.totalPages).toBe(2);
  });
});
