import { H3Error } from 'h3'
import { z } from 'zod'
import { serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~/types/database.types'
import { sanitizePostgrestSearchTerm } from '../../../utils/order-search'
import { requireAdmin } from '../../../utils/auth'
import { errorResponse, successResponse } from '../../../utils/response'
import { parsePaginationParams, buildPaginationMeta } from '../../../utils/pagination'

const tabSchema = z.enum(['active', 'critical', 'trash']).default('active')
const sortSchema = z
  .enum(['name-asc', 'price-asc', 'price-desc', 'stock-asc', 'newest'])
  .default('name-asc')

export default defineEventHandler(async (event) => {
  try {
    await requireAdmin(event)
    const client = serverSupabaseServiceRole<Database>(event)
    const query = getQuery(event)

    const parsedTab = tabSchema.safeParse(typeof query.tab === 'string' ? query.tab : 'active')
    if (!parsedTab.success) {
      return errorResponse(event, 'Parameter tab produk tidak valid.', null, 400)
    }

    const parsedSort = sortSchema.safeParse(
      typeof query.sort === 'string' ? query.sort : 'name-asc',
    )
    const sort = parsedSort.success ? parsedSort.data : 'name-asc'
    const search = typeof query.search === 'string' ? query.search.trim() : ''
    const { page, limit, from, to } = parsePaginationParams(query as Record<string, unknown>, {
      limit: 10,
    })

    let dbQuery = client.from('products').select('*', { count: 'exact' })

    if (parsedTab.data === 'trash') {
      dbQuery = dbQuery.not('deleted_at', 'is', null)
    } else {
      dbQuery = dbQuery.is('deleted_at', null)
      if (parsedTab.data === 'critical') {
        dbQuery = dbQuery.lt('stock', 5)
      }
    }

    if (search) {
      const safeKeyword = sanitizePostgrestSearchTerm(search)
      if (safeKeyword) {
        dbQuery = dbQuery.or(`name.ilike.%${safeKeyword}%,sku.ilike.%${safeKeyword}%`)
      }
    }

    if (sort === 'price-asc') {
      dbQuery = dbQuery.order('price', { ascending: true })
    } else if (sort === 'price-desc') {
      dbQuery = dbQuery.order('price', { ascending: false })
    } else if (sort === 'stock-asc') {
      dbQuery = dbQuery.order('stock', { ascending: true }).order('name', { ascending: true })
    } else if (sort === 'newest') {
      dbQuery = dbQuery.order('created_at', { ascending: false })
    } else {
      dbQuery = dbQuery.order('name', { ascending: true })
    }

    const [{ data, count, error }, { count: criticalCount }] = await Promise.all([
      dbQuery.range(from, to),
      client
        .from('products')
        .select('id', { count: 'exact', head: true })
        .is('deleted_at', null)
        .lt('stock', 5),
    ])

    if (error) {
      return errorResponse(event, 'Gagal memuat daftar produk admin.', error.message, 500)
    }

    return successResponse('Daftar produk admin berhasil dimuat', {
      products: data || [],
      criticalCount: criticalCount ?? 0,
      pagination: buildPaginationMeta(count ?? 0, page, limit),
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
