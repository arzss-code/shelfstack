import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createError, defineEventHandler, type H3Event } from 'h3'

const ORDER_UUID = '11111111-1111-4111-8111-111111111111'
const RETURN_UUID = '22222222-2222-4222-8222-222222222222'

const edges = vi.hoisted(() => ({
  requireUser: vi.fn(),
  requireAdmin: vi.fn(),
  client: vi.fn(),
  serviceRole: vi.fn(),
  readBody: vi.fn(),
  getRouterParam: vi.fn(),
  getQuery: vi.fn(),
}))

vi.mock('../../server/utils/auth', () => ({
  requireUser: edges.requireUser,
  requireAdmin: edges.requireAdmin,
}))

vi.mock('../../server/utils/notifications', () => ({
  createNotification: vi.fn().mockResolvedValue({ data: null, error: null }),
}))

vi.mock('../../server/utils/activity-log', () => ({
  insertActivityLogWithDevice: vi.fn().mockResolvedValue(undefined),
}))

let cancelHandler: typeof import('../../server/api/orders/[id]/return-requests/cancel.post').default
let trackingHandler: typeof import('../../server/api/orders/[id]/return-requests/tracking.put').default
let adminListHandler: typeof import('../../server/api/admin/returns/index.get').default
let adminReviewHandler: typeof import('../../server/api/admin/returns/[id]/review.put').default

const evt = { context: { requestId: 'return-api-test' }, node: { res: {} } } as unknown as H3Event

function makeChain(result: unknown) {
  const chain: Record<string, unknown> = {
    select: vi.fn(() => chain),
    update: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    is: vi.fn(() => chain),
    in: vi.fn(() => chain),
    gte: vi.fn(() => chain),
    lt: vi.fn(() => chain),
    order: vi.fn(() => chain),
    limit: vi.fn(() => chain),
    maybeSingle: vi.fn(() => Promise.resolve(result)),
    single: vi.fn(() => Promise.resolve(result)),
    then: (resolve: (val: unknown) => void) => resolve(result),
  }
  return chain
}

describe('Return Requests API Endpoints', () => {
  beforeAll(async () => {
    vi.doMock('#supabase/server', () => ({
      serverSupabaseClient: edges.client,
      serverSupabaseServiceRole: edges.serviceRole,
    }))
    vi.stubGlobal('defineEventHandler', defineEventHandler)
    vi.stubGlobal('createError', createError)
    vi.stubGlobal('readBody', edges.readBody)
    vi.stubGlobal('getRouterParam', edges.getRouterParam)
    vi.stubGlobal('getQuery', edges.getQuery)

    cancelHandler = (await import('../../server/api/orders/[id]/return-requests/cancel.post'))
      .default
    trackingHandler = (await import('../../server/api/orders/[id]/return-requests/tracking.put'))
      .default
    adminListHandler = (await import('../../server/api/admin/returns/index.get')).default
    adminReviewHandler = (await import('../../server/api/admin/returns/[id]/review.put')).default
  })

  beforeEach(() => {
    vi.clearAllMocks()
    edges.requireUser.mockResolvedValue({
      user: { id: 'user-1' },
      profile: { user_id: 'user-1', role: 'customer' },
    })
    edges.requireAdmin.mockResolvedValue({
      user: { id: 'admin-1' },
      profile: { user_id: 'admin-1', role: 'admin' },
    })
    edges.getRouterParam.mockReturnValue(ORDER_UUID)
    edges.getQuery.mockReturnValue({})
  })

  afterAll(() => {
    vi.doUnmock('#supabase/server')
    vi.unstubAllGlobals()
  })

  it('POST cancel membatalkan tiket status requested milik pemesan', async () => {
    const cancelledRow = {
      id: RETURN_UUID,
      order_id: ORDER_UUID,
      user_id: 'user-1',
      status: 'cancelled',
      proof_image_urls: ['https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=400'],
    }
    const orderChain = makeChain({ data: { id: ORDER_UUID, user_id: 'user-1' }, error: null })
    const latestChain = makeChain({ data: { id: RETURN_UUID, status: 'requested' }, error: null })
    const updateChain = makeChain({ data: cancelledRow, error: null })

    let returnCall = 0
    const db = {
      from: vi.fn((table: string) => {
        if (table === 'orders') return orderChain
        returnCall += 1
        return returnCall === 1 ? latestChain : updateChain
      }),
    }
    edges.client.mockResolvedValue(db)
    edges.serviceRole.mockReturnValue(db)

    const res = (await cancelHandler(evt)) as { status: string; data: typeof cancelledRow }
    expect(res.status).toBe('success')
    expect(res.data.status).toBe('cancelled')
    expect(res.data.proof_image_urls).toEqual(cancelledRow.proof_image_urls)
  })

  it('POST cancel mengembalikan 400, 404, 403, dan 409 sesuai skenario guard', async () => {
    edges.getRouterParam.mockReturnValue('not-a-uuid')
    await expect(cancelHandler(evt)).rejects.toMatchObject({ statusCode: 400 })

    edges.getRouterParam.mockReturnValue(ORDER_UUID)
    const missingOrderDb = { from: vi.fn(() => makeChain({ data: null, error: null })) }
    edges.client.mockResolvedValue(missingOrderDb)
    edges.serviceRole.mockReturnValue(missingOrderDb)
    await expect(cancelHandler(evt)).rejects.toMatchObject({ statusCode: 404 })

    const foreignOrderDb = {
      from: vi.fn(() =>
        makeChain({ data: { id: ORDER_UUID, user_id: 'other-user' }, error: null }),
      ),
    }
    edges.client.mockResolvedValue(foreignOrderDb)
    edges.serviceRole.mockReturnValue(foreignOrderDb)
    await expect(cancelHandler(evt)).rejects.toMatchObject({ statusCode: 403 })

    const approvedTicketDb = {
      from: vi.fn((table: string) =>
        table === 'orders'
          ? makeChain({ data: { id: ORDER_UUID, user_id: 'user-1' }, error: null })
          : makeChain({ data: { id: RETURN_UUID, status: 'approved' }, error: null }),
      ),
    }
    edges.client.mockResolvedValue(approvedTicketDb)
    edges.serviceRole.mockReturnValue(approvedTicketDb)
    await expect(cancelHandler(evt)).rejects.toMatchObject({ statusCode: 409 })
  })

  it('PUT tracking memakai pengurutan created_at desc limit 1, guard status approved, dan merehidrasi bukti URL', async () => {
    edges.readBody.mockResolvedValue({
      return_courier: 'jne',
      return_tracking_number: 'JNE1234567890',
    })
    const approvedRow = {
      id: RETURN_UUID,
      order_id: ORDER_UUID,
      user_id: 'user-1',
      status: 'approved',
      proof_image_urls: ['https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=400'],
    }
    const fetchChain = makeChain({ data: approvedRow, error: null })
    const updateChain = makeChain({
      data: { ...approvedRow, return_courier: 'jne', return_tracking_number: 'JNE1234567890' },
      error: null,
    })

    let callCount = 0
    const db = {
      from: vi.fn(() => {
        callCount += 1
        return callCount === 1 ? fetchChain : updateChain
      }),
    }
    edges.client.mockResolvedValue(db)
    edges.serviceRole.mockReturnValue(db)

    const res = (await trackingHandler(evt)) as {
      status: string
      data: { return_tracking_number: string; proof_image_urls: string[] }
    }
    expect(fetchChain.order).toHaveBeenCalledWith('created_at', { ascending: false })
    expect(fetchChain.limit).toHaveBeenCalledWith(1)
    expect(updateChain.eq).toHaveBeenCalledWith('status', 'approved')
    expect(res.status).toBe('success')
    expect(res.data.return_tracking_number).toBe('JNE1234567890')
    expect(res.data.proof_image_urls).toEqual(approvedRow.proof_image_urls)
  })

  it('GET /api/admin/returns memvalidasi filter dan menerapkan filter solution_type serta rentang tanggal', async () => {
    edges.getQuery.mockReturnValue({ status: 'invalid_status' })
    edges.serviceRole.mockReturnValue({ from: vi.fn() })
    await expect(adminListHandler(evt)).rejects.toMatchObject({ statusCode: 400 })

    edges.getQuery.mockReturnValue({
      status: 'requested',
      solution_type: 'replacement',
      date_from: '2026-11-01',
      date_to: '2026-11-30',
    })
    const listChain = makeChain({ data: [], error: null })
    const metricsChain = makeChain({ data: [{ status: 'requested' }], error: null })
    let returnCalls = 0
    const db = {
      from: vi.fn(() => {
        returnCalls += 1
        return returnCalls === 1 ? listChain : metricsChain
      }),
    }
    edges.serviceRole.mockReturnValue(db)

    const res = (await adminListHandler(evt)) as {
      status: string
      data: { metrics: { requested: number }; returns: unknown[] }
    }
    expect(listChain.eq).toHaveBeenCalledWith('status', 'requested')
    expect(listChain.eq).toHaveBeenCalledWith('solution_type', 'replacement')
    expect(listChain.gte).toHaveBeenCalledWith('created_at', '2026-11-01T00:00:00.000Z')
    expect(listChain.lt).toHaveBeenCalledWith('created_at', '2026-12-01T00:00:00.000Z')
    expect(res.status).toBe('success')
    expect(res.data.metrics.requested).toBe(1)
  })

  it('PUT /api/admin/returns/[id]/review menolak penyelesaian tukar unit tanpa resi pengganti', async () => {
    edges.getRouterParam.mockReturnValue(RETURN_UUID)
    edges.readBody.mockResolvedValue({
      status: 'completed',
      restock_inventory: true,
    })
    const existingChain = makeChain({
      data: {
        solution_type: 'replacement',
        replacement_courier: null,
        replacement_tracking_number: null,
      },
      error: null,
    })
    const db = {
      from: vi.fn(() => existingChain),
      rpc: vi.fn(),
    }
    edges.serviceRole.mockReturnValue(db)

    await expect(adminReviewHandler(evt)).rejects.toMatchObject({ statusCode: 400 })
    expect(db.rpc).not.toHaveBeenCalled()
  })
})
