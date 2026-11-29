export interface PaginationInput {
  page?: number;
  pageSize?: number;
}

export interface PaginationResolved {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
}

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 50;

export function resolvePagination(input: PaginationInput): PaginationResolved {
  const page = input.page && input.page > 0 ? Math.floor(input.page) : 1;
  const requestedSize =
    input.pageSize && input.pageSize > 0 ? Math.floor(input.pageSize) : DEFAULT_PAGE_SIZE;
  const pageSize = Math.min(requestedSize, MAX_PAGE_SIZE);

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize,
  };
}

export function buildPage<T>(items: T[], total: number, page: number, pageSize: number): Page<T> {
  return {
    items,
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}
