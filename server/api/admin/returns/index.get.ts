import { H3Error } from 'h3'
import { serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~/types/database.types'
import { parseExportDateRange } from '~/utils/csv'
import { requireAdmin } from '../../../utils/auth'
import { errorResponse, successResponse } from '../../../utils/response'
import { parsePaginationParams, paginateFilteredArray } from '../../../utils/pagination'
import { rehydrateReturnProofUrls } from '../../../utils/return-request'
import {
  returnRequestStatusSchema,
  returnSolutionTypeSchema,
  type ReturnRequestItem,
} from '../../../../shared/schemas/return-request'

export default defineEventHandler(async (event) => {
  try {
    await requireAdmin(event)
    const client = serverSupabaseServiceRole<Database>(event)

    const query = getQuery(event)
    const statusFilterRaw = typeof query.status === 'string' ? query.status.trim() : 'all'
    const solutionFilterRaw =
      typeof query.solution_type === 'string' ? query.solution_type.trim() : 'all'
    const searchQuery = typeof query.search === 'string' ? query.search.trim().toLowerCase() : ''

    if (statusFilterRaw && statusFilterRaw !== 'all') {
      const parsedStatus = returnRequestStatusSchema.safeParse(statusFilterRaw)
      if (!parsedStatus.success) {
        return errorResponse(event, 'Parameter filter status retur tidak valid.', null, 400)
      }
    }
    if (solutionFilterRaw && solutionFilterRaw !== 'all') {
      const parsedSolution = returnSolutionTypeSchema.safeParse(solutionFilterRaw)
      if (!parsedSolution.success) {
        return errorResponse(event, 'Parameter filter solusi retur tidak valid.', null, 400)
      }
    }

    const dateResult = parseExportDateRange(query.date_from, query.date_to)
    if (!dateResult.ok) {
      return errorResponse(event, dateResult.error, null, 400)
    }

    const { page, limit } = parsePaginationParams(query as Record<string, unknown>, { limit: 10 })

    // 1. Ambil data return_requests aktif sesuai filter server
    let dbQuery = client
      .from('return_requests')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (statusFilterRaw && statusFilterRaw !== 'all') {
      dbQuery = dbQuery.eq('status', statusFilterRaw)
    }

    if (solutionFilterRaw === 'refund' || solutionFilterRaw === 'replacement') {
      dbQuery = dbQuery.eq('solution_type', solutionFilterRaw)
    }

    if (dateResult.range.fromIso) {
      dbQuery = dbQuery.gte('created_at', dateResult.range.fromIso)
    }

    if (dateResult.range.toExclusiveIso) {
      dbQuery = dbQuery.lt('created_at', dateResult.range.toExclusiveIso)
    }

    const { data: rawReturns, error } = await dbQuery

    if (error) {
      return errorResponse(event, 'Gagal memuat daftar retur', error.message, 500)
    }

    const returnsList = rawReturns || []
    let targetRows = returnsList
    let preSlicedPagination: ReturnType<typeof paginateFilteredArray>['pagination'] | null = null

    if (!searchQuery) {
      const sliced = paginateFilteredArray(returnsList, page, limit)
      targetRows = sliced.items
      preSlicedPagination = sliced.pagination
    }

    // 2. Ambil metadata orders dan profiles hanya untuk baris kandidat yang relevan
    const orderIds = [...new Set(targetRows.map((r) => r.order_id))]
    const userIds = [...new Set(targetRows.map((r) => r.user_id))]

    const orderMap = new Map<string, { order_number?: string; total_cents?: number }>()
    if (orderIds.length > 0) {
      const { data: ordersData } = await client
        .from('orders')
        .select('id, total_cents')
        .in('id', orderIds)

      ordersData?.forEach((o) => {
        orderMap.set(o.id, {
          order_number: `ORD-${o.id.slice(0, 8).toUpperCase()}`,
          total_cents: o.total_cents,
        })
      })
    }

    const profileMap = new Map<string, string>()
    if (userIds.length > 0) {
      const { data: profilesData } = await client
        .from('profiles')
        .select('user_id, full_name')
        .in('user_id', userIds)

      profilesData?.forEach((p) => {
        if (p.full_name) profileMap.set(p.user_id, p.full_name)
      })
    }

    // 3. Enrich teks dahulu tanpa menandatangani URL bukti retur untuk seluruh dataset
    let candidateItems: ReturnRequestItem[] = targetRows.map((r) => {
      const ord = orderMap.get(r.order_id)
      return {
        ...r,
        order_number: ord?.order_number || `ORD-${r.order_id.slice(0, 8).toUpperCase()}`,
        total_price_cents: ord?.total_cents ?? r.refund_amount_cents ?? 0,
        customer_name: profileMap.get(r.user_id) || 'Pelanggan ShelfStack',
      } as ReturnRequestItem
    })

    // 4. Filter pencarian teks di server sesudah pengayaan nama pemohon & nomor pesanan
    if (searchQuery) {
      candidateItems = candidateItems.filter(
        (item) =>
          item.order_number?.toLowerCase().includes(searchQuery) ||
          item.customer_name?.toLowerCase().includes(searchQuery) ||
          item.customer_notes.toLowerCase().includes(searchQuery) ||
          (item.return_tracking_number &&
            item.return_tracking_number.toLowerCase().includes(searchQuery)),
      )
    }

    // 5. Hitung metrik ringkasan
    const { data: allMetricsData } = await client
      .from('return_requests')
      .select('status')
      .is('deleted_at', null)

    const metrics = {
      total: allMetricsData?.length || 0,
      requested: allMetricsData?.filter((m) => m.status === 'requested').length || 0,
      approved: allMetricsData?.filter((m) => m.status === 'approved').length || 0,
      item_received: allMetricsData?.filter((m) => m.status === 'item_received').length || 0,
      completed: allMetricsData?.filter((m) => m.status === 'completed').length || 0,
      rejected: allMetricsData?.filter((m) => m.status === 'rejected').length || 0,
    }

    const { items: pageSlice, pagination } = preSlicedPagination
      ? { items: candidateItems, pagination: preSlicedPagination }
      : paginateFilteredArray(candidateItems, page, limit)

    // 6. Tanda tangani URL bukti retur privat hanya untuk halaman aktif (O(limit * 3))
    const pagedReturns: ReturnRequestItem[] = await Promise.all(
      pageSlice.map(async (item) => ({
        ...item,
        proof_image_urls: await rehydrateReturnProofUrls(client, item.proof_image_urls),
      })),
    )

    return successResponse('Daftar retur berhasil dimuat', {
      metrics,
      returns: pagedReturns,
      pagination,
    })
  } catch (err: unknown) {
    if (
      err instanceof H3Error ||
      (typeof err === 'object' && err !== null && 'statusCode' in err)
    ) {
      throw err
    }
    const message = err instanceof Error ? err.message : 'Terjadi kesalahan internal'
    return errorResponse(event, message, null, 500)
  }
})
