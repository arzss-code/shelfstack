import { defineEventHandler } from 'h3'
import { serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~/types/database.types'
import { requireAdmin } from '../../../../utils/auth'
import { errorResponse, successResponse } from '../../../../utils/response'
import { parsePaginationParams, paginateFilteredArray } from '../../../../utils/pagination'
import {
  adminFlashDealStatusSchema,
  classifyFlashDealStatus,
} from '../../../../../shared/schemas/flash-deals'

const FLASH_DEAL_SELECT =
  'id, product_id, promo_price_cents, discount_percentage, quota, claimed, starts_at, ends_at, is_active, created_at, products(id, name, slug, price, price_cents, stock, image_url)'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const query = getQuery(event)
  const rawStatus =
    typeof query.status === 'string' && query.status.trim() ? query.status.trim() : 'all'
  const parsedStatus = adminFlashDealStatusSchema.safeParse(rawStatus)
  if (!parsedStatus.success) {
    return errorResponse(event, 'Parameter filter status flash sale tidak valid.', null, 400)
  }

  const search = typeof query.search === 'string' ? query.search.trim().toLowerCase() : ''
  const { page, limit } = parsePaginationParams(query as Record<string, unknown>, { limit: 10 })

  const client = serverSupabaseServiceRole<Database>(event)
  let result = await client
    .from('flash_deals')
    .select(FLASH_DEAL_SELECT)
    .is('deleted_at', null)
    .order('ends_at', { ascending: false })

  if (
    result.error &&
    (result.error.code === '42703' || result.error.message?.includes('deleted_at'))
  ) {
    result = await client
      .from('flash_deals')
      .select(FLASH_DEAL_SELECT)
      .order('ends_at', { ascending: false })
  }

  if (result.error) {
    return errorResponse(
      event,
      'Gagal memuat daftar kampanye flash sale',
      result.error.message,
      500,
    )
  }

  const allDeals = result.data || []
  const nowMs = Date.now()
  const counts = { total: allDeals.length, active: 0, scheduled: 0, expired: 0, inactive: 0 }

  for (const deal of allDeals) {
    const lifecycle = classifyFlashDealStatus(deal, nowMs)
    counts[lifecycle] += 1
  }

  const filtered = allDeals.filter((deal) => {
    if (parsedStatus.data !== 'all' && classifyFlashDealStatus(deal, nowMs) !== parsedStatus.data) {
      return false
    }
    if (search) {
      const productName = deal.products?.name?.toLowerCase() || ''
      const productSlug = deal.products?.slug?.toLowerCase() || ''
      const matchesProductId = String(deal.product_id).includes(search)
      if (!productName.includes(search) && !productSlug.includes(search) && !matchesProductId) {
        return false
      }
    }
    return true
  })

  const { items: deals, pagination } = paginateFilteredArray(filtered, page, limit)

  return successResponse('Daftar kampanye flash sale berhasil dimuat', {
    deals,
    counts,
    pagination,
  })
})
