import { defineEventHandler, getRouterParam, readBody } from 'h3'
import { serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~/types/database.types'
import { adminRejectRefundSchema } from '../../../../shared/schemas/refund-request'
import { pgUuidSchema } from '../../../../shared/utils/uuid'
import { requireAdmin } from '../../../utils/auth'
import { errorResponse, successResponse } from '../../../utils/response'
import { createNotification } from '../../../utils/notifications'
import { enrichRecentOrderActivityDevice } from '../../../utils/activity-log'
import { logger } from '../../../utils/logger'

const uuidSchema = pgUuidSchema('ID pesanan tidak valid')

export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const idCheck = uuidSchema.safeParse(getRouterParam(event, 'id') || '')
  if (!idCheck.success) {
    return errorResponse(event, 'ID pesanan tidak valid', null, 400)
  }
  const orderId = idCheck.data

  const rawBody = await readBody(event).catch(() => ({}))
  const parsed = adminRejectRefundSchema.safeParse(rawBody)
  if (!parsed.success) {
    const firstMsg = parsed.error.issues[0]?.message || 'Alasan penolakan tidak valid'
    return errorResponse(event, firstMsg, parsed.error.flatten().fieldErrors, 422)
  }

  const client = serverSupabaseServiceRole<Database>(event)
  const { data: order, error: orderErr } = await client
    .from('orders')
    .select('id, user_id, status')
    .eq('id', orderId)
    .maybeSingle()

  if (orderErr || !order) {
    return errorResponse(event, 'Pesanan tidak ditemukan', null, 404)
  }

  if (order.status !== 'paid') {
    return errorResponse(
      event,
      'Penolakan pengajuan refund hanya berlaku untuk pesanan berstatus Lunas',
      null,
      409,
    )
  }

  const { data: pendingRefund, error: refundFetchErr } = await client
    .from('refunds')
    .select('id, order_id, status, amount_cents, reason, idempotency_key')
    .eq('order_id', orderId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (refundFetchErr) {
    logger.error('[AdminRejectRefund] Gagal memeriksa record refund', { orderId }, refundFetchErr)
    return errorResponse(event, 'Gagal memeriksa pengajuan refund', refundFetchErr.message, 500)
  }

  if (!pendingRefund) {
    return errorResponse(
      event,
      'Tidak ada pengajuan pembatalan & refund yang sedang menunggu peninjauan pada pesanan ini',
      null,
      409,
    )
  }

  const { error: finalizeErr } = await client.rpc('finalize_refund', {
    p_refund_id: pendingRefund.id,
    p_success: false,
    p_failure_reason: parsed.data.reason,
  })

  if (finalizeErr) {
    logger.error('[AdminRejectRefund] Gagal memfinalisasi penolakan refund', {
      orderId,
      refundId: pendingRefund.id,
      error: finalizeErr.message,
    })
    return errorResponse(
      event,
      'Gagal memproses penolakan pengajuan refund',
      finalizeErr.message,
      500,
    )
  }

  await enrichRecentOrderActivityDevice(event, orderId, client)

  await createNotification(client, {
    user_id: order.user_id,
    title: 'Pengajuan Pembatalan Ditolak',
    message: `Pengajuan pembatalan pesanan #${orderId.slice(0, 8).toUpperCase()} ditolak Admin (${parsed.data.reason}). Pesanan dilanjutkan ke tahap pengiriman.`,
    type: 'system',
    reference_id: orderId,
    reference_url: `/orders/${orderId}`,
  }).catch(() => {})

  return successResponse('Pengajuan pembatalan berhasil ditolak; pesanan siap dikirim', {
    refund_id: pendingRefund.id,
    order_id: orderId,
    status: 'failed',
    failure_reason: parsed.data.reason,
    order_status: 'paid',
  })
})
