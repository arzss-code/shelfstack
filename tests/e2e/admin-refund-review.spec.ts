import { expect, test } from '@playwright/test'
import { waitForHydration } from './helpers'
import { LoginPage } from './pages'

const MOCK_ORDER_ID = '7fa29380-0e18-4950-81d2-fd805858325d'

const MOCK_PENDING_REFUND_ORDER = {
  id: MOCK_ORDER_ID,
  user_id: 'user-e2e-1',
  total_cents: 327500000,
  subtotal_cents: 337500000,
  discount_cents: 10000000,
  coupon_code: 'SHELF10',
  shipping_cost_cents: 0,
  status: 'paid',
  payment_type: 'bank_transfer',
  paid_at: '2026-12-01T12:57:00.000Z',
  created_at: '2026-12-01T12:56:00.000Z',
  address: {
    name: 'Arya',
    phone: '08123456789',
    street: 'Jl Koncono Wungu II No 18',
    city: 'Semarang',
    postal: '50832',
    note: 'Tes',
  },
  items: [
    {
      id: 'item-1',
      order_id: MOCK_ORDER_ID,
      product_id: 1,
      qty: 1,
      price_cents: 325000000,
      product: { id: 1, name: 'Meja Kerja Modular Solid Oak', image_url: null },
    },
  ],
  refund_request: {
    id: '99999999-1111-4111-8111-111111111111',
    order_id: MOCK_ORDER_ID,
    status: 'pending',
    amount_cents: 327500000,
    reason: 'Ingin mengganti warna varian sebelum dikirim',
    failure_reason: null,
    idempotency_key: `cust-refund-req-${MOCK_ORDER_ID}`,
    created_at: '2026-12-01T13:00:00.000Z',
    updated_at: '2026-12-01T13:00:00.000Z',
  },
}

test.describe('Admin Refund Review & Order Detail Layout [SHF-E2E-REFUND]', () => {
  test('surfaces pending refund tabs, locks shipping, allows rejection, and keeps 0-overflow', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    const pageErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => pageErrors.push(err.message))

    const loginPage = new LoginPage(page)
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/auth\/login\?redirect=/)
    await waitForHydration(page)
    await loginPage.assertPageLoaded()
    await loginPage.loginAsAdmin()

    await page.route('**/api/admin/orders**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          message: 'OK',
          data: {
            orders: [
              {
                ...MOCK_PENDING_REFUND_ORDER,
                order_items: [{ id: 'item-1', qty: 1, price_cents: 325000000 }],
                pending_refund: {
                  id: MOCK_PENDING_REFUND_ORDER.refund_request.id,
                  reason: MOCK_PENDING_REFUND_ORDER.refund_request.reason,
                  amount_cents: 327500000,
                  created_at: '2026-12-01T13:00:00.000Z',
                  is_customer_request: true,
                },
              },
            ],
            total: 1,
            from: 0,
            to: 14,
            refundRequestedCount: 1,
          },
        }),
      })
    })

    await page.goto('/admin/orders')
    await waitForHydration(page)

    await expect(page.getByRole('tab', { name: /Pengajuan Refund/i })).toBeVisible({
      timeout: 15000,
    })
    await expect(page.getByRole('tab', { name: 'Direfund' })).toBeVisible()
    await expect(page.getByText('Ajukan Batal')).toBeVisible()

    let currentOrderState = structuredClone(MOCK_PENDING_REFUND_ORDER)
    await page.route(`**/api/orders/${MOCK_ORDER_ID}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          message: 'OK',
          data: currentOrderState,
        }),
      })
    })

    await page.route(`**/api/orders/${MOCK_ORDER_ID}/reject-refund`, async (route) => {
      currentOrderState = {
        ...currentOrderState,
        refund_request: {
          ...currentOrderState.refund_request,
          status: 'failed',
          failure_reason: 'Paket sudah dikemas dan siap dikirim hari ini.',
        },
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          message: 'OK',
          data: { status: 'failed', order_status: 'paid' },
        }),
      })
    })

    await page.goto(`/admin/orders/${MOCK_ORDER_ID}`)
    await waitForHydration(page)

    await expect(page.getByTestId('admin-refund-review-banner')).toBeVisible({ timeout: 15000 })
    await expect(page.getByText('Ingin mengganti warna varian sebelum dikirim')).toBeVisible()

    const shipBtn = page.getByRole('button', { name: 'Kirim Pesanan' })
    await expect(shipBtn).toBeDisabled()

    // Check zero horizontal overflow at desktop (1280px) and mobile (375px)
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(desktopOverflow).toBe(false)

    await page.setViewportSize({ width: 375, height: 812 })
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(mobileOverflow).toBe(false)
    await page.setViewportSize({ width: 1280, height: 800 })

    // Reject pending refund -> shipping button unlocks cleanly
    await page.getByTestId('admin-reject-refund-btn').click()
    await page
      .getByPlaceholder(/Contoh: Pesanan sudah selesai dikemas/i)
      .fill('Paket sudah dikemas dan siap dikirim hari ini.')
    await page.getByTestId('confirm-reject-refund-btn').click()

    await expect(page.getByTestId('admin-refund-rejected-note')).toBeVisible({ timeout: 10000 })
    await expect(page.getByRole('button', { name: 'Kirim Pesanan' })).toBeEnabled()

    expect(consoleErrors).toEqual([])
    expect(pageErrors).toEqual([])
  })
})
