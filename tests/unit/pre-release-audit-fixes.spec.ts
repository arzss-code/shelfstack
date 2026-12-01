import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { sanitizePostgrestSearchTerm } from '../../server/utils/order-search'
import { sanitizeInstantSearchKeyword } from '../../server/utils/instant-search'
import { validateGatewayPaymentPayload } from '../../server/utils/payment-reconciliation'
import {
  encodeGatewayRefundError,
  formatRefundFailureReason,
  isAdminRejectedRefund,
  isGatewayRefundFailure,
} from '../../shared/schemas/refund-request'
import { updateProfileSchema } from '../../shared/schemas/profile'
import { buildCanonicalUrl, isPrivateSeoPath } from '../../app/composables/useSiteSeo'

describe('Pre-Release Audit Remediation Regression Suite', () => {
  it('sanitizes PostgREST .or() search filters against operator breakout', () => {
    expect(sanitizePostgrestSearchTerm('kayu,status.eq.completed(1)*\\')).toBe(
      'kayu status eq completed 1',
    )
    expect(sanitizePostgrestSearchTerm('100%_diskon')).toBe('100 diskon')

    // Instant search keeps escaped % and _ wildcards while stripping breakout operators
    expect(sanitizeInstantSearchKeyword('meja,id.eq.1()%_x')).toBe('meja id eq 1 \\%\\_x')
  })

  it('validates Midtrans gateway payload base order ID and gross_amount', () => {
    const orderId = '7fa29380-0e18-4950-81d2-fd805858325d'
    expect(
      validateGatewayPaymentPayload(
        { order_id: `${orderId}-R170000`, gross_amount: '150000.00' },
        orderId,
        15000000,
      ),
    ).toEqual({ ok: true })

    expect(
      validateGatewayPaymentPayload(
        { order_id: '11111111-1111-4111-8111-111111111111', gross_amount: '150000.00' },
        orderId,
        15000000,
      ),
    ).toMatchObject({ ok: false, reason: 'order_mismatch' })

    expect(
      validateGatewayPaymentPayload(
        { order_id: orderId, gross_amount: '1000.00' },
        orderId,
        15000000,
      ),
    ).toMatchObject({ ok: false, reason: 'amount_mismatch' })
  })

  it('distinguishes Midtrans gateway failures from explicit Admin refund rejections', () => {
    const gatewayReason = encodeGatewayRefundError('Midtrans timeout 502')
    expect(isGatewayRefundFailure(gatewayReason)).toBe(true)
    expect(formatRefundFailureReason(gatewayReason)).toBe('Midtrans timeout 502')

    expect(
      isAdminRejectedRefund({
        status: 'failed',
        idempotency_key: 'cust-refund-req-order-1',
        failure_reason: gatewayReason,
      }),
    ).toBe(false)

    expect(
      isAdminRejectedRefund({
        status: 'failed',
        idempotency_key: 'cust-refund-req-order-1',
        failure_reason: 'Paket sudah diserahkan kepada kurir.',
      }),
    ).toBe(true)

    expect(
      isAdminRejectedRefund({
        status: 'failed',
        idempotency_key: 'random-admin-uuid',
        failure_reason: 'Kesalahan jaringan',
      }),
    ).toBe(false)
  })

  it('restricts profile avatar_url schema to HTTPS or local dev HTTP URLs', () => {
    expect(updateProfileSchema.safeParse({ avatar_url: 'javascript:alert(1)' }).success).toBe(false)
    expect(
      updateProfileSchema.safeParse({ avatar_url: 'http://evil.example.com/a.png' }).success,
    ).toBe(false)
    expect(
      updateProfileSchema.safeParse({ avatar_url: 'https://cdn.example.com/avatar.png' }).success,
    ).toBe(true)
    expect(
      updateProfileSchema.safeParse({ avatar_url: 'http://localhost:3000/avatar.png' }).success,
    ).toBe(true)
  })

  it('enforces SEO canonical URLs, private route noindex rules, CSP nonces, and release templates', () => {
    expect(isPrivateSeoPath('/admin/orders')).toBe(true)
    expect(isPrivateSeoPath('/checkout')).toBe(true)
    expect(isPrivateSeoPath('/orders/123')).toBe(true)
    expect(isPrivateSeoPath('/katalog')).toBe(false)
    expect(isPrivateSeoPath('/product/meja-oak')).toBe(false)

    expect(buildCanonicalUrl('https://shelfstack.atsiilaarya.me/', '/product/meja-oak/')).toBe(
      'https://shelfstack.atsiilaarya.me/product/meja-oak',
    )

    const nuxtConfig = readFileSync(resolve(process.cwd(), 'nuxt.config.ts'), 'utf8')
    expect(nuxtConfig).toContain("'nonce-{{nonce}}'")
    expect(nuxtConfig).toContain("ipHeader: 'x-real-ip'")
    expect(nuxtConfig).not.toMatch(/'script-src':\s*\[[^\]]*'unsafe-inline'/s)

    const robots = readFileSync(resolve(process.cwd(), 'public/robots.txt'), 'utf8')
    expect(robots).toContain('Disallow: /account/')
    expect(robots).toContain('Disallow: /auth/')
    expect(robots).toContain('Disallow: /checkout')

    expect(existsSync(resolve(process.cwd(), '.github/release.yml'))).toBe(true)
    expect(existsSync(resolve(process.cwd(), '.github/workflows/release.yml'))).toBe(true)
    expect(existsSync(resolve(process.cwd(), 'e2e.config.ts'))).toBe(false)
  })
})
