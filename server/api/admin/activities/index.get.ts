import { H3Error } from 'h3'
import { z } from 'zod'
import { serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~/types/database.types'
import { parseExportDateRange } from '~/utils/csv'
import { sanitizePostgrestSearchTerm } from '../../../utils/order-search'
import { requireAdmin } from '../../../utils/auth'
import { errorResponse, successResponse } from '../../../utils/response'
import { parsePaginationParams, buildPaginationMeta } from '../../../utils/pagination'

const actionSchema = z.enum(['CREATE', 'UPDATE', 'DELETE', 'RESTORE'])

export default defineEventHandler(async (event) => {
  try {
    await requireAdmin(event)
    const client = serverSupabaseServiceRole<Database>(event)
    const query = getQuery(event)

    const entity = typeof query.entity === 'string' ? query.entity.trim() : ''
    const actionRaw = typeof query.action === 'string' ? query.action.trim().toUpperCase() : ''
    const search = typeof query.search === 'string' ? query.search.trim() : ''

    if (actionRaw) {
      const parsedAction = actionSchema.safeParse(actionRaw)
      if (!parsedAction.success) {
        return errorResponse(event, 'Parameter filter aksi aktivitas tidak valid.', null, 400)
      }
    }

    const dateResult = parseExportDateRange(query.date_from, query.date_to)
    if (!dateResult.ok) {
      return errorResponse(event, dateResult.error, null, 400)
    }

    const { page, limit, from, to } = parsePaginationParams(query as Record<string, unknown>, {
      limit: 10,
    })

    let dbQuery = client
      .from('activity_logs')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })

    if (entity && entity !== 'all') {
      dbQuery = dbQuery.eq('entity_type', entity)
    }

    if (actionRaw) {
      dbQuery = dbQuery.eq('action', actionRaw as Database['public']['Enums']['activity_action'])
    }

    if (search) {
      const safeKeyword = sanitizePostgrestSearchTerm(search)
      if (safeKeyword) {
        dbQuery = dbQuery.or(
          `description.ilike.%${safeKeyword}%,entity_type.ilike.%${safeKeyword}%,ip_address.ilike.%${safeKeyword}%`,
        )
      }
    }

    if (dateResult.range.fromIso) {
      dbQuery = dbQuery.gte('created_at', dateResult.range.fromIso)
    }

    if (dateResult.range.toExclusiveIso) {
      dbQuery = dbQuery.lt('created_at', dateResult.range.toExclusiveIso)
    }

    const [{ data, count, error }, { data: entityRows }] = await Promise.all([
      dbQuery.range(from, to),
      client.from('activity_logs').select('entity_type').limit(500),
    ])

    if (error) {
      return errorResponse(event, 'Gagal memuat log aktivitas admin.', error.message, 500)
    }

    const entityTypes = Array.from(
      new Set((entityRows || []).map((row) => row.entity_type).filter(Boolean)),
    ).sort()

    return successResponse('Log aktivitas admin berhasil dimuat', {
      activities: data || [],
      entityTypes,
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
