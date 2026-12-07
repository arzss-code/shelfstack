import { z } from 'zod'

const PG_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Validates canonical 36-character PostgreSQL UUID strings (supporting both
 * RFC 4122 runtime UUIDs and deterministic seeded UUIDs like `c0000000-...`).
 */
export function pgUuidSchema(message = 'Format UUID tidak valid.') {
  return z.string().regex(PG_UUID_REGEX, message)
}
