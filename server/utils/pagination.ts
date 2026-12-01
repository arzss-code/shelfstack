export interface ServerPaginationParams {
  page: number
  limit: number
  from: number
  to: number
}

export interface ServerPaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

/**
 * Normalizes `page` and `limit` query inputs into deterministic Supabase `.range()` bounds.
 */
export function parsePaginationParams(
  query: Record<string, unknown>,
  defaults: { limit?: number; maxLimit?: number } = {},
): ServerPaginationParams {
  const defaultLimit = defaults.limit ?? 10
  const maxLimit = defaults.maxLimit ?? 100

  const rawPage = Number(query.page)
  const rawLimit = Number(query.limit)

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(maxLimit, Math.floor(rawLimit))
      : defaultLimit

  const from = (page - 1) * limit
  const to = from + limit - 1

  return { page, limit, from, to }
}

/**
 * Builds consistent pagination metadata shared across admin API responses.
 */
export function buildPaginationMeta(
  total: number,
  page: number,
  limit: number,
): ServerPaginationMeta {
  const safeTotal = Math.max(0, total)
  const totalPages = Math.max(1, Math.ceil(safeTotal / limit))
  return {
    page,
    limit,
    total: safeTotal,
    totalPages,
  }
}

/**
 * Slices an in-memory filtered dataset after search enrichment and returns page metadata.
 */
export function paginateFilteredArray<T>(
  items: T[],
  page: number,
  limit: number,
): { items: T[]; pagination: ServerPaginationMeta } {
  const pagination = buildPaginationMeta(items.length, page, limit)
  const safePage = Math.min(page, pagination.totalPages)
  const offset = (safePage - 1) * limit
  return {
    items: items.slice(offset, offset + limit),
    pagination: {
      ...pagination,
      page: safePage,
    },
  }
}
