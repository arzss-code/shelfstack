import { checkRequiredServerEnv, formatEnvGuardError } from '../../shared/utils/env-guard'
import { logger } from '../utils/logger'

export default defineNitroPlugin(() => {
  const config = useRuntimeConfig()
  const supabase = (config.public as Record<string, unknown> | undefined)?.supabase as
    { url?: unknown; key?: unknown } | undefined

  const result = checkRequiredServerEnv({
    NUXT_PUBLIC_SUPABASE_URL: typeof supabase?.url === 'string' ? supabase.url : undefined,
    NUXT_PUBLIC_SUPABASE_KEY: typeof supabase?.key === 'string' ? supabase.key : undefined,
  })

  if (!result.ok) {
    throw new Error(formatEnvGuardError(result.missing))
  }

  if (process.env.NODE_ENV === 'production' && !import.meta.dev) {
    const missingOptional: string[] = []
    if (!config.midtransServerKey) missingOptional.push('MIDTRANS_SERVER_KEY')
    if (!config.internalServiceKey) missingOptional.push('INTERNAL_SERVICE_KEY')
    if (missingOptional.length > 0) {
      logger.warn(
        { missingOptional },
        'Server running in production mode with optional runtime secrets unset',
      )
    }
  }
})
