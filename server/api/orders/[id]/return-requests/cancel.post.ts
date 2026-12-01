import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~/types/database.types'
import { pgUuidSchema } from '../../../../../shared/utils/uuid'
import { requireUser } from '../../../../utils/auth'
import { errorResponse, successResponse } from '../../../../utils/response'
import { rehydrateReturnProofUrls } from '../../../../utils/return-request'
import { createNotification } from '../../../../utils/notifications'
import { insertActivityLogWithDevice } from '../../../../utils/activity-log'
import { logger } from '../../../../utils/logger'

const uuidSchema = pgUuidSchema('ID pesanan tidak valid')

export default defineEventHandler(async (event) => {
  const orderId = getRouterParam(event, 'id')
  if (!orderId || !uuidSchema.safeParse(orderId).success) {
    return errorResponse(event, 'ID pesanan tidak valid', null, 400)
  }

  const { user, profile } = await requireUser(event)
  const targetUserId = user.id || profile.user_id
  const client = await serverSupabaseClient<Database>(event)

  // 1. Verifikasi pesanan ada dan milik pemohon
  const { data: order, error: orderError } = await client
    .from('orders')
    .select('id, user_id')
    .eq('id', orderId)
    .maybeSingle()

  if (orderError) {
    return errorResponse(event, 'Gagal mengambil data pesanan', orderError.message, 500)
  }

  if (!order) {
    return errorResponse(event, 'Pesanan tidak ditemukan', null, 404)
  }

  if (order.user_id !== targetUserId) {
    return errorResponse(event, 'Akses ditolak: pesanan bukan milik Anda', null, 403)
  }

  // 2. Pembatalan menggunakan service role secara atomik (hanya jika status masih 'requested')
  let adminClient = client
  try {
    adminClient = serverSupabaseServiceRole<Database>(event)
  } catch {
    // Fallback for unit test environment
  }

  const { data: latestTicket, error: latestError } = await adminClient
    .from('return_requests')
    .select('id, status')
    .eq('order_id', orderId)
    .eq('user_id', targetUserId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (latestError) {
    return errorResponse(event, 'Gagal memeriksa status pengajuan retur', latestError.message, 500)
  }

  if (!latestTicket) {
    return errorResponse(event, 'Tiket retur tidak ditemukan untuk pesanan ini', null, 404)
  }

  if (latestTicket.status !== 'requested') {
    return errorResponse(
      event,
      `Pengajuan retur tidak dapat dibatalkan karena status saat ini adalah ${latestTicket.status}.`,
      null,
      409,
    )
  }

  const nowIso = new Date().toISOString()
  const { data: cancelledTicket, error: updateError } = await adminClient
    .from('return_requests')
    .update({
      status: 'cancelled',
      resolved_at: nowIso,
      updated_at: nowIso,
    })
    .eq('id', latestTicket.id)
    .eq('user_id', targetUserId)
    .eq('status', 'requested')
    .is('deleted_at', null)
    .select()
    .maybeSingle()

  if (updateError) {
    return errorResponse(event, 'Gagal membatalkan pengajuan retur', updateError.message, 500)
  }

  if (!cancelledTicket) {
    return errorResponse(
      event,
      'Pengajuan retur sudah diproses atau dibatalkan sebelumnya.',
      null,
      409,
    )
  }

  const signedProofUrls = await rehydrateReturnProofUrls(
    adminClient,
    cancelledTicket.proof_image_urls,
  )

  await createNotification(adminClient, {
    user_id: targetUserId,
    title: 'Pengajuan Retur Dibatalkan',
    message: `Tiket pengajuan retur untuk pesanan ${orderId.slice(0, 8)} telah Anda batalkan.`,
    type: 'system',
    reference_id: cancelledTicket.id,
    reference_url: `/orders/${orderId}`,
  }).catch((err) => {
    logger.warn('[RMA] Gagal membuat notifikasi pembatalan retur', {}, err)
  })

  await insertActivityLogWithDevice(adminClient, event, {
    entity_type: 'return_request',
    entity_id: 0,
    action: 'UPDATE',
    description: `Pelanggan membatalkan pengajuan retur ${cancelledTicket.id} pada pesanan ${orderId}`,
    new_data: { return_id: cancelledTicket.id, order_id: orderId, status: 'cancelled' },
  })

  return successResponse('Pengajuan retur berhasil dibatalkan', {
    ...cancelledTicket,
    proof_image_urls: signedProofUrls,
  })
})
