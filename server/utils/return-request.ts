import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '~/types/database.types'
import { rehydratePrivateStorageUrl } from './private-storage'

/**
 * Rehydrates private `return-proofs` URLs into fresh signed URLs while
 * preserving public seeded fallback assets (e.g. demo Unsplash or `/images/`).
 */
export async function rehydrateReturnProofUrls(
  client: SupabaseClient<Database>,
  urls: string[] | null | undefined,
): Promise<string[]> {
  if (!urls || urls.length === 0) return []

  const resolved = await Promise.all(
    urls.map(async (url) => {
      const signed = await rehydratePrivateStorageUrl(client, 'return-proofs', url)
      if (signed) return signed

      // Preserve external HTTPS demo/seed URLs or local `/images/` placeholders that are not private bucket objects
      if (
        (url.startsWith('https://') && !url.includes('/storage/v1/object/')) ||
        url.startsWith('/images/')
      ) {
        return url
      }
      return null
    }),
  )

  return resolved.filter((u): u is string => Boolean(u))
}

export function checkReturnWindowEligibility(order: {
  status: string
  completed_at?: string | null
}): { isEligible: boolean; reason?: string; remainingDays?: number } {
  if (order.status !== 'completed') {
    return {
      isEligible: false,
      reason: 'Pengajuan retur hanya dapat diproses untuk pesanan yang telah selesai diterima.',
    }
  }

  if (!order.completed_at) {
    return { isEligible: true, remainingDays: 7 }
  }

  const completedTime = new Date(order.completed_at).getTime()
  const currentTime = Date.now()
  const diffDays = (currentTime - completedTime) / (1000 * 60 * 60 * 24)

  if (diffDays > 7) {
    return {
      isEligible: false,
      reason: 'Jendela jaminan retur 7 hari sejak penerimaan pesanan telah berakhir.',
    }
  }

  const remainingDays = Math.max(0, Math.ceil(7 - diffDays))
  return { isEligible: true, remainingDays }
}
