import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import type { H3Event } from 'h3'
import { adminRejectRefundSchema } from '~~/shared/schemas/refund-request'
import AdminRefundReviewBanner from '~/features/orders/components/AdminRefundReviewBanner.vue'
import OrderDetailPaymentCard from '~/features/orders/components/OrderDetailPaymentCard.vue'
import { enqueueAvatarCleanupRetry } from '~~/server/utils/order-service'
import type { Order, OrderRefundRequest } from '~/types/order'

const orderUuid = '7fa29380-0e18-4950-81d2-fd805858325d'
const refundUuid = '8fa29380-0e18-4950-81d2-fd805858325d'
const userUuid = '11111111-1111-4111-8111-111111111111'

const baseOrder: Order = {
  id: orderUuid,
  user_id: userUuid,
  total_cents: 327500000,
  subtotal_cents: 337500000,
  discount_cents: 10000000,
  coupon_code: 'SHELF10',
  shipping_cost_cents: 0,
  status: 'paid',
  address: {
    name: 'Arya',
    phone: '08123456789',
    street: 'Jl Koncono Wungu II No 18',
    city: 'Semarang',
    postal: '50832',
  },
  created_at: '2026-12-01T12:56:00.000Z',
}

describe('Paid Order Refund Review Flow & Avatar Cleanup Retry Bridge', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.resetModules()
  })

  it('validates admin rejection reason with minimum 10 characters', () => {
    expect(adminRejectRefundSchema.safeParse({ reason: 'Singkat' }).success).toBe(false)
    expect(
      adminRejectRefundSchema.safeParse({
        reason: 'Paket sudah selesai dikemas dan diserahkan ke kurir.',
      }).success,
    ).toBe(true)
  })

  it('processes POST /api/orders/[id]/reject-refund cleanly via finalize_refund RPC and notifies user', async () => {
    const rpcMock = vi.fn().mockResolvedValue({
      data: { status: 'failed', refund_id: refundUuid },
      error: null,
    })
    const notifInsertMock = vi.fn(() => ({
      select: () => ({
        single: async () => ({ data: { id: 'notif-1' }, error: null }),
      }),
    }))
    const clientMock = {
      rpc: rpcMock,
      from: vi.fn((table: string) => {
        if (table === 'orders') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { id: orderUuid, user_id: userUuid, status: 'paid' },
                  error: null,
                }),
              }),
            }),
          }
        }
        if (table === 'refunds') {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  order: () => ({
                    limit: () => ({
                      maybeSingle: async () => ({
                        data: {
                          id: refundUuid,
                          order_id: orderUuid,
                          status: 'pending',
                          amount_cents: 327500000,
                          reason: 'Berubah pikiran sebelum dikirim',
                          idempotency_key: `cust-refund-req-${orderUuid}`,
                        },
                        error: null,
                      }),
                    }),
                  }),
                }),
              }),
            }),
          }
        }
        if (table === 'notifications') {
          return { insert: notifInsertMock }
        }
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                order: () => ({
                  limit: () => ({
                    maybeSingle: async () => ({ data: null, error: null }),
                  }),
                }),
              }),
            }),
          }),
        }
      }),
    }

    vi.doMock('h3', async (importOriginal) => {
      const actual = await importOriginal<typeof import('h3')>()
      return {
        ...actual,
        getRouterParam: () => orderUuid,
        readBody: async () => ({ reason: 'Pesanan sudah selesai dikemas dan siap dikirim.' }),
      }
    })
    vi.doMock('#supabase/server', () => ({
      serverSupabaseServiceRole: () => clientMock,
      serverSupabaseClient: vi.fn(),
    }))
    vi.doMock('~~/server/utils/auth', () => ({
      requireAdmin: async () => ({ user: { id: 'admin-1' }, profile: { role: 'admin' } }),
    }))
    vi.doMock('~~/server/utils/activity-log', () => ({
      enrichRecentOrderActivityDevice: vi.fn().mockResolvedValue(undefined),
    }))

    const handler = (await import('~~/server/api/orders/[id]/reject-refund.post')).default
    const fakeEvent = {
      node: { res: { statusCode: 200 } },
      context: { requestId: 'req-reject-refund' },
    } as unknown as H3Event

    const res = (await handler(fakeEvent)) as {
      status: string
      data: { status: string; order_status: string; failure_reason: string }
    }

    expect(rpcMock).toHaveBeenCalledWith('finalize_refund', {
      p_refund_id: refundUuid,
      p_success: false,
      p_failure_reason: 'Pesanan sudah selesai dikemas dan siap dikirim.',
    })
    expect(notifInsertMock).toHaveBeenCalled()
    expect(res.status).toBe('success')
    expect(res.data).toMatchObject({
      status: 'failed',
      order_status: 'paid',
      failure_reason: 'Pesanan sudah selesai dikemas dan siap dikirim.',
    })
  })

  it('blocks customer re-submission on POST /api/orders/[id]/request-refund with 409 after admin rejection', async () => {
    const clientMock = {
      from: vi.fn((table: string) => {
        if (table === 'orders') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: orderUuid,
                    user_id: 'user-1',
                    status: 'paid',
                    tracking_number: null,
                    total_cents: 327500000,
                    midtrans_id: 'mid-123',
                  },
                  error: null,
                }),
              }),
            }),
          }
        }
        return {
          select: () => ({
            eq: () => ({
              in: () => ({
                order: () => ({
                  limit: () => ({
                    maybeSingle: async () => ({
                      data: {
                        id: refundUuid,
                        order_id: orderUuid,
                        status: 'failed',
                        amount_cents: 327500000,
                        reason: 'Ingin batalkan',
                        failure_reason: 'Sudah masuk tahap pengepakan',
                        idempotency_key: `cust-refund-req-${orderUuid}`,
                      },
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          }),
        }
      }),
    }

    vi.doMock('h3', async (importOriginal) => {
      const actual = await importOriginal<typeof import('h3')>()
      return {
        ...actual,
        getRouterParam: () => orderUuid,
        readBody: async () => ({ reason: 'Coba ajukan ulang lagi' }),
      }
    })
    vi.doMock('#supabase/server', () => ({
      serverSupabaseServiceRole: () => clientMock,
    }))
    vi.doMock('~~/server/utils/auth', () => ({
      requireUser: async () => ({ user: { id: 'user-1' } }),
    }))

    const handler = (await import('~~/server/api/orders/[id]/request-refund.post')).default
    const fakeEvent = {
      node: { res: { statusCode: 200 } },
      context: { requestId: 'req-reapply' },
    } as unknown as H3Event

    await expect(handler(fakeEvent)).rejects.toMatchObject({
      statusCode: 409,
    })
  })

  it('renders AdminRefundReviewBanner and emits approve/reject actions for pending refund', async () => {
    const pendingRefund: OrderRefundRequest = {
      id: refundUuid,
      order_id: orderUuid,
      status: 'pending',
      amount_cents: 327500000,
      reason: 'Salah memilih warna meja',
      idempotency_key: `cust-refund-req-${orderUuid}`,
      created_at: '2026-12-01T13:00:00.000Z',
      updated_at: '2026-12-01T13:00:00.000Z',
    }

    const wrapper = mount(AdminRefundReviewBanner, {
      props: {
        order: baseOrder,
        refundRequest: pendingRefund,
        updating: false,
        formatDate: () => '1 Des 2026, 20:00',
      },
      global: {
        stubs: {
          UiBadge: { template: '<span class="badge">{{ label }}</span>', props: ['label'] },
          UiButton: {
            template: '<button @click="$emit(\'click\')"><slot /></button>',
            emits: ['click'],
          },
        },
      },
    })

    expect(wrapper.text()).toContain('Salah memilih warna meja')
    expect(wrapper.text()).toContain('Pengiriman dikunci sementara')

    await wrapper.find('[data-testid="admin-reject-refund-btn"]').trigger('click')
    await wrapper.find('[data-testid="admin-approve-refund-btn"]').trigger('click')

    expect(wrapper.emitted('openRejectModal')).toHaveLength(1)
    expect(wrapper.emitted('approveRefund')).toHaveLength(1)
  })

  it('displays admin rejection notice on OrderDetailPaymentCard and hides duplicate button', () => {
    const wrapper = mount(OrderDetailPaymentCard, {
      props: {
        order: baseOrder,
        isPaying: false,
        isCancelling: false,
        isManualChecking: false,
        getPaymentStatusBadge: () => ({ variant: 'info', label: 'Lunas' }),
        formatShippingServiceName: () => 'Reguler',
        paidRefundRequest: {
          id: refundUuid,
          order_id: orderUuid,
          status: 'failed',
          amount_cents: 327500000,
          reason: 'Berubah pikiran',
          failure_reason: 'Paket sudah dikemas dan siap diserahkan ke ekspedisi',
          created_at: '2026-12-01T13:00:00.000Z',
          updated_at: '2026-12-01T13:10:00.000Z',
        },
      },
      global: {
        stubs: {
          UiBadge: { template: '<span>{{ label }}</span>', props: ['label'] },
          UiButton: { template: '<button><slot /></button>' },
        },
      },
    })

    expect(wrapper.text()).toContain('Pengajuan Pembatalan Ditolak Admin')
    expect(wrapper.text()).toContain('Paket sudah dikemas dan siap diserahkan ke ekspedisi')
    expect(wrapper.text()).not.toContain('Ajukan Pembatalan & Refund')
  })

  it('enqueueAvatarCleanupRetry calls internal storage endpoint and fails open on network error', async () => {
    const okFetch = vi.fn().mockResolvedValue({ ok: true, status: 200 }) as unknown as typeof fetch
    const enqueued = await enqueueAvatarCleanupRetry(
      { userId: 'user-1', path: 'user-1/123.png', requestId: 'req-av-1' },
      okFetch,
    )
    expect(enqueued).toBe(true)
    expect(okFetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/storage/avatar-cleanup'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ user_id: 'user-1', path: 'user-1/123.png' }),
      }),
    )

    const failingFetch = vi
      .fn()
      .mockRejectedValue(new Error('ECONNREFUSED')) as unknown as typeof fetch
    const failed = await enqueueAvatarCleanupRetry(
      { userId: 'user-1', path: 'user-1/123.png' },
      failingFetch,
    )
    expect(failed).toBe(false)
  })
})
