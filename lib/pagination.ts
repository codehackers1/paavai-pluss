export const DEFAULT_PAGE_SIZE = 12;

export interface PageParams {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
}

export function resolvePage(
  page: number | undefined,
  pageSize: number = DEFAULT_PAGE_SIZE,
): PageParams {
  const safeSize = Math.min(100, Math.max(1, pageSize));
  const safePage = Math.max(1, page ?? 1);
  return {
    page: safePage,
    pageSize: safeSize,
    skip: (safePage - 1) * safeSize,
    take: safeSize,
  };
}

export function totalPages(total: number, pageSize: number = DEFAULT_PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function paginate<T>(items: T[], total: number, params: PageParams): Paginated<T> {
  return {
    items,
    total,
    page: params.page,
    pageSize: params.pageSize,
    totalPages: totalPages(total, params.pageSize),
  };
}
