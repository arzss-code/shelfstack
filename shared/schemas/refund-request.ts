import { z } from 'zod'

export const customerRefundRequestSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, 'Alasan pembatalan minimal 5 karakter')
    .max(300, 'Alasan pembatalan maksimal 300 karakter'),
})

export const adminRejectRefundSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, 'Alasan penolakan minimal 10 karakter')
    .max(300, 'Alasan penolakan maksimal 300 karakter'),
})

export type CustomerRefundRequestInput = z.infer<typeof customerRefundRequestSchema>
export type AdminRejectRefundInput = z.infer<typeof adminRejectRefundSchema>

export const GATEWAY_ERROR_REFUND_PREFIX = '[GATEWAY_ERROR] '

export function encodeGatewayRefundError(reason: string): string {
  const clean = reason.trim() || 'Refund ditolak oleh payment gateway'
  return clean.startsWith(GATEWAY_ERROR_REFUND_PREFIX)
    ? clean
    : `${GATEWAY_ERROR_REFUND_PREFIX}${clean}`
}

export function isGatewayRefundFailure(failureReason?: string | null): boolean {
  return Boolean(failureReason?.startsWith(GATEWAY_ERROR_REFUND_PREFIX))
}

export function formatRefundFailureReason(failureReason?: string | null): string | null {
  if (!failureReason) return null
  if (failureReason.startsWith(GATEWAY_ERROR_REFUND_PREFIX)) {
    return failureReason.slice(GATEWAY_ERROR_REFUND_PREFIX.length).trim() || null
  }
  return failureReason
}

export function isAdminRejectedRefund(
  refund?: {
    status?: string | null
    idempotency_key?: string | null
    failure_reason?: string | null
  } | null,
): boolean {
  if (refund?.status !== 'failed') return false
  if (isGatewayRefundFailure(refund.failure_reason)) return false
  if (refund.idempotency_key !== undefined && refund.idempotency_key !== null) {
    return refund.idempotency_key.startsWith('cust-refund-req-')
  }
  return true
}
