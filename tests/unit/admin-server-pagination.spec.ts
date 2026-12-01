import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createError, defineEventHandler, type H3Event } from 'h3'
import {
  buildPaginationMeta,
  paginateFilteredArray,
  parsePaginationParams,
} from '../../server/utils/pagination'

const edges = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  client: vi.fn(),
  serviceRole: vi.fn(),
  getQuery: vi.fn(),
}))

vi.mock('../../server/utils/auth', () => ({
  requireAdmin: edges.requireAdmin,
}))

let activitiesHandler: typeof import('../../server/api/admin/activities/index.get').default
let productsHandler: typeof import('../../server/api/admin/products/index.get').default
let promotionsHandler: typeof import('../../server/api/admin/promotions/flash-deals/index.get').default
let couponsHandler: typeof import('../../server/api/admin/coupons/index.get').default

const evt = {
  context: { requestId: 'admin-pagination-test' },
  node: { res: {} },
} as unknown as H3Event

function makeChain(result: unknown) {
  const chain: Record<string, unknown> = {
    select: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    lt: vi.fn(() => chain),
    gt: vi.fn(() => chain),
    gte: vi.fn(() => chain),
    is: vi.fn(() => chain),
    not: vi.fn(() => chain),
    or: vi.fn(() => chain),
    order: vi.fn(() => chain),
    limit: vi.fn(() => chain),
    range: vi.fn(() => Promise.resolve(result)),
    then: (resolve: (val: unknown) => void) => resolve(result),
  }
  return chain
}

describe('Admin Server-Side Pagination Helpers & Endpoints', () => {
  beforeAll(async () => {
    vi.doMock('#supabase/server', () => ({
      serverSupabaseClient: edges.client,
      serverSupabaseServiceRole: edges.serviceRole,
    }))
    vi.stubGlobal('defineEventHandler', defineEventHandler)
    vi.stubGlobal('createError', createError)
    vi.stubGlobal('getQuery', edges.getQuery)

    activitiesHandler = (await import('../../server/api/admin/activities/index.get')).default
    productsHandler = (await import('../../server/api/admin/products/index.get')).default
    promotionsHandler = (await import('../../server/api/admin/promotions/flash-deals/index.get'))
      .default
    couponsHandler = (await import('../../server/api/admin/coupons/index.get')).default
  })

  beforeEach(() => {
    vi.clearAllMocks()
    edges.requireAdmin.mockResolvedValue({
      user: { id: 'admin-1' },
      profile: { user_id: 'admin-1', role: 'admin' },
    })
    edges.getQuery.mockReturnValue({})
  })

  afterAll(() => {
    vi.doUnmock('#supabase/server')
    vi.unstubAllGlobals()
  })

  it('normalizes page, limit, range bounds, and clamps out-of-range array slices', () => {
    expect(parsePaginationParams({ page: '3', limit: '25' })).toEqual({
      page: 3,
      limit: 25,
      from: 50,
      to: 74,
    })
    expect(
      parsePaginationParams({ page: '-2', limit: '999' }, { limit: 10, maxLimit: 50 }),
    ).toEqual({ page: 1, limit: 50, from: 0, to: 49 })
    expect(buildPaginationMeta(0, 1, 10)).toEqual({
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 1,
    })

    const sliced = paginateFilteredArray(['a', 'b', 'c', 'd', 'e'], 9, 2)
    expect(sliced.items).toEqual(['e'])
    expect(sliced.pagination).toEqual({ page: 3, limit: 2, total: 5, totalPages: 3 })
  })

  it('GET /api/admin/activities applies range pagination and entity/action filters', async () => {
    edges.getQuery.mockReturnValue({
      page: '2',
      limit: '5',
      entity: 'order',
      action: 'UPDATE',
      search: 'shipped',
    })
    const logsChain = makeChain({
      data: [{ id: 'log-1', action: 'UPDATE', entity_type: 'order', description: 'shipped' }],
      count: 12,
      error: null,
    })
    const entitiesChain = makeChain({
      data: [{ entity_type: 'order' }, { entity_type: 'product' }],
      error: null,
    })
    let call = 0
    edges.serviceRole.mockReturnValue({
      from: vi.fn(() => (++call === 1 ? logsChain : entitiesChain)),
    })

    const res = (await activitiesHandler(evt)) as {
      status: string
      data: {
        activities: unknown[]
        entityTypes: string[]
        pagination: { page: number; limit: number; total: number; totalPages: number }
      }
    }

    expect(logsChain.eq).toHaveBeenCalledWith('entity_type', 'order')
    expect(logsChain.eq).toHaveBeenCalledWith('action', 'UPDATE')
    expect(logsChain.range).toHaveBeenCalledWith(5, 9)
    expect(res.data.entityTypes).toEqual(['order', 'product'])
    expect(res.data.pagination).toEqual({ page: 2, limit: 5, total: 12, totalPages: 3 })
  })

  it('GET /api/admin/products returns server-paginated rows and critical stock count', async () => {
    edges.getQuery.mockReturnValue({ tab: 'critical', sort: 'stock-asc', page: '2', limit: '10' })
    const listChain = makeChain({
      data: [{ id: 5, name: 'Desk Lamp', stock: 2 }],
      count: 14,
      error: null,
    })
    const criticalChain = makeChain({ count: 4, error: null })
    let call = 0
    edges.serviceRole.mockReturnValue({
      from: vi.fn(() => (++call === 1 ? listChain : criticalChain)),
    })

    const res = (await productsHandler(evt)) as {
      status: string
      data: {
        products: unknown[]
        criticalCount: number
        pagination: { page: number; limit: number; total: number; totalPages: number }
      }
    }

    expect(listChain.lt).toHaveBeenCalledWith('stock', 5)
    expect(listChain.range).toHaveBeenCalledWith(10, 19)
    expect(res.data.criticalCount).toBe(4)
    expect(res.data.pagination).toEqual({ page: 2, limit: 10, total: 14, totalPages: 2 })
  })

  it('GET /api/admin/promotions/flash-deals filters lifecycle status and paginates on server', async () => {
    edges.getQuery.mockReturnValue({ status: 'active', page: '1', limit: '1' })
    const dealRows = [
      {
        id: 'd1',
        product_id: 1,
        promo_price_cents: 500000,
        discount_percentage: 20,
        quota: 10,
        claimed: 2,
        starts_at: '2020-01-01T00:00:00.000Z',
        ends_at: '2099-01-01T00:00:00.000Z',
        is_active: true,
        products: { name: 'Meja Kerja' },
      },
      {
        id: 'd2',
        product_id: 2,
        promo_price_cents: 500000,
        discount_percentage: 20,
        quota: 10,
        claimed: 2,
        starts_at: '2020-01-01T00:00:00.000Z',
        ends_at: '2021-01-01T00:00:00.000Z',
        is_active: true,
        products: { name: 'Lampu Meja' },
      },
    ]
    edges.serviceRole.mockReturnValue({
      from: vi.fn(() => makeChain({ data: dealRows, error: null })),
    })

    const res = (await promotionsHandler(evt)) as {
      data: {
        deals: Array<{ id: string }>
        counts: { active: number; expired: number }
        pagination: { page: number; total: number; totalPages: number }
      }
    }

    expect(res.data.counts.active).toBe(1)
    expect(res.data.counts.expired).toBe(1)
    expect(res.data.deals.map((d) => d.id)).toEqual(['d1'])
    expect(res.data.pagination).toEqual({ page: 1, limit: 1, total: 1, totalPages: 1 })
  })

  it('GET /api/admin/coupons slices coupons with pagination metadata', async () => {
    edges.getQuery.mockReturnValue({ page: '2', limit: '1' })
    const couponsChain = makeChain({
      data: [
        {
          id: 'c1',
          code: 'SATU',
          name: 'Diskon 1',
          description: null,
          discount_type: 'fixed',
          discount_value: 1000000,
          max_discount_cents: null,
          min_purchase_cents: 0,
          usage_limit: null,
          usage_count: 1,
          user_limit: 1,
          starts_at: null,
          expires_at: null,
          is_active: true,
          created_at: '2026-11-01T00:00:00Z',
        },
        {
          id: 'c2',
          code: 'DUA',
          name: 'Diskon 2',
          description: null,
          discount_type: 'percentage',
          discount_value: 15,
          max_discount_cents: 5000000,
          min_purchase_cents: 10000000,
          usage_limit: 10,
          usage_count: 0,
          user_limit: 1,
          starts_at: null,
          expires_at: null,
          is_active: true,
          created_at: '2026-11-02T00:00:00Z',
        },
      ],
      error: null,
    })
    const ordersChain = makeChain({ data: [{ discount_cents: 1000000 }], error: null })
    let call = 0
    edges.client.mockResolvedValue({
      from: vi.fn(() => (++call === 1 ? couponsChain : ordersChain)),
    })

    const res = (await couponsHandler(evt)) as {
      data: {
        coupons: Array<{ code: string }>
        pagination: { page: number; limit: number; total: number; totalPages: number }
      }
    }

    expect(res.data.coupons.map((c) => c.code)).toEqual(['DUA'])
    expect(res.data.pagination).toEqual({ page: 2, limit: 1, total: 2, totalPages: 2 })
  })
})
