/**
 * Error message sanitization utility for all customer-facing surfaces.
 * Prevents raw FetchError URLs, HTTP stack traces, Supabase/PostgreSQL hints,
 * or JS runtime errors from ever appearing on screen.
 */

interface ErrorPayload {
  message?: unknown
  statusMessage?: unknown
}

interface ErrorLike {
  message?: unknown
  statusCode?: unknown
  status?: unknown
  code?: unknown
  data?: ErrorPayload
  response?: {
    status?: unknown
    _data?: ErrorPayload
  }
}

const TECHNICAL_LEAK_RE =
  /(\[(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\]|\/api\/|https?:\/\/|fetch failed|failed to fetch|networkerror|network request failed|econnrefused|etimedout|enotfound|aborterror|load failed|typeerror|referenceerror|syntaxerror|rangeerror|cannot read propert|is not a function|is not defined|pgrst|postgres|sqlstate|violates|duplicate key|unique constraint|foreign key|syntax error|relation "|column "|jwt|unexpected token|<!doctype|<html|^(?:internal server error|bad gateway|service unavailable|not found|unauthorized|forbidden|bad request|unprocessable entity|too many requests)$|\b(?:400|401|403|404|408|409|422|429|500|502|503|504)\b\s*(?:internal server error|bad gateway|service unavailable|not found|unauthorized|forbidden)?)/i

const AUTH_ERROR_MAP: Array<[RegExp, string]> = [
  [/invalid login credentials|invalid email or password/i, 'Email atau kata sandi salah.'],
  [
    /email not confirmed/i,
    'Email belum diverifikasi. Silakan cek kotak masuk email Anda terlebih dahulu.',
  ],
  [/user already registered|already exists/i, 'Email sudah terdaftar. Silakan masuk.'],
  [
    /password should be at least|weak password/i,
    'Kata sandi terlalu lemah. Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.',
  ],
  [
    /same password|different from the old password/i,
    'Kata sandi baru tidak boleh sama dengan kata sandi sebelumnya.',
  ],
  [
    /rate limit|too many requests|for security purposes/i,
    'Terlalu banyak percobaan. Silakan tunggu sebentar lalu coba lagi.',
  ],
  [
    /token.*expired|otp.*expired|link.*expired|access_denied/i,
    'Tautan atau sesi verifikasi sudah kedaluwarsa. Silakan ulangi proses dari awal.',
  ],
  [
    /network|fetch failed|econnrefused|timeout/i,
    'Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.',
  ],
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function extractStatusCode(error: unknown): number | null {
  if (!isRecord(error)) return null
  const err = error as ErrorLike
  const candidates = [err.statusCode, err.status, err.response?.status]
  for (const candidate of candidates) {
    if (typeof candidate === 'number' && Number.isFinite(candidate)) {
      return candidate
    }
  }
  return null
}

function extractCandidateMessage(error: unknown): string {
  if (typeof error === 'string') return error.trim()
  if (!isRecord(error)) return ''
  const err = error as ErrorLike
  const candidates = [
    err.data?.message,
    err.response?._data?.message,
    err.data?.statusMessage,
    err.message,
  ]
  for (const item of candidates) {
    if (typeof item === 'string' && item.trim().length > 0) {
      return item.trim()
    }
  }
  return ''
}

function mapStatusToIndonesian(status: number | null, fallback: string): string {
  if (!status) return fallback
  if (status === 401) return 'Sesi Anda telah berakhir. Silakan masuk kembali.'
  if (status === 403) return 'Anda tidak memiliki izin untuk melakukan tindakan ini.'
  if (status === 404) return 'Data yang Anda cari tidak ditemukan.'
  if (status === 408 || status === 504) {
    return 'Koneksi membutuhkan waktu terlalu lama. Silakan coba lagi beberapa saat.'
  }
  if (status === 409) {
    return 'Terjadi pembaruan data terbaru. Muat ulang halaman lalu coba kembali.'
  }
  if (status === 429) {
    return 'Terlalu banyak permintaan dalam waktu singkat. Mohon tunggu sebentar.'
  }
  if (status >= 500) {
    return fallback
  }
  return fallback
}

export function isTechnicalErrorText(message: string): boolean {
  const trimmed = message.trim()
  if (!trimmed) return true
  if (trimmed.length > 220) return true
  if (trimmed.includes('\n') && /(at\s+\S+|Error:)/i.test(trimmed)) return true
  return TECHNICAL_LEAK_RE.test(trimmed)
}

/**
 * Sanitizes any thrown error into a clear, safe customer-facing message.
 */
export function sanitizeUserErrorMessage(
  error: unknown,
  fallback = 'Terjadi kendala saat memproses permintaan Anda. Silakan coba beberapa saat lagi.',
): string {
  const status = extractStatusCode(error)
  const raw = extractCandidateMessage(error)

  if (!raw) {
    return mapStatusToIndonesian(status, fallback)
  }

  for (const [pattern, friendly] of AUTH_ERROR_MAP) {
    if (pattern.test(raw)) {
      return friendly
    }
  }

  if (isTechnicalErrorText(raw)) {
    return mapStatusToIndonesian(status, fallback)
  }

  if (status !== null && status >= 500) {
    return fallback
  }

  return raw
}

/**
 * Maps authentication errors cleanly without ever falling back to raw Supabase strings.
 */
export function sanitizeAuthErrorMessage(
  error: unknown,
  fallback = 'Gagal memproses autentikasi. Silakan periksa data Anda dan coba lagi.',
): string {
  const raw = extractCandidateMessage(error)
  if (!raw) return fallback

  for (const [pattern, friendly] of AUTH_ERROR_MAP) {
    if (pattern.test(raw)) {
      return friendly
    }
  }

  // Supabase auth messages are English by default; only pass through clean short Indonesian phrases
  const looksEnglishTechnical =
    /\b(invalid|error|failed|unable|could not|missing|unauthorized|expired|user|password|email|session)\b/i.test(
      raw,
    )
  if (looksEnglishTechnical || isTechnicalErrorText(raw)) {
    return fallback
  }

  return raw
}

/**
 * Sanitizes OAuth callback query params (`error` / `error_description`).
 */
export function sanitizeRouteErrorDescription(
  raw: unknown,
  fallback = 'Terjadi kendala saat memproses verifikasi akun. Silakan coba masuk kembali.',
): string {
  if (typeof raw !== 'string' || !raw.trim()) return fallback
  return sanitizeAuthErrorMessage({ message: raw }, fallback)
}
