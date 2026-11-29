import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import type { NuxtError } from '#app'
import {
  isTechnicalErrorText,
  sanitizeAuthErrorMessage,
  sanitizeRouteErrorDescription,
  sanitizeUserErrorMessage,
} from '~/utils/error-message'
import UiEmptyState from '~/components/ui/UiEmptyState.vue'
import ErrorPage from '~/error.vue'

describe('Storefront Error Sanitization & Empty Mascots', () => {
  it('blocks technical HTTP, SQL, and runtime messages in sanitizeUserErrorMessage', () => {
    const fallback = 'Terjadi kendala saat memproses permintaan.'
    expect(
      sanitizeUserErrorMessage(
        new Error('[GET] "/api/products": 500 Internal Server Error'),
        fallback,
      ),
    ).toBe(fallback)
    expect(
      sanitizeUserErrorMessage(
        new Error('TypeError: Cannot read properties of undefined'),
        fallback,
      ),
    ).toBe(fallback)
    expect(
      sanitizeUserErrorMessage(
        new Error('duplicate key value violates unique constraint "orders_pkey"'),
        fallback,
      ),
    ).toBe(fallback)
    expect(sanitizeUserErrorMessage({ statusCode: 404, message: 'Not Found' }, fallback)).toBe(
      'Data yang Anda cari tidak ditemukan.',
    )
    expect(
      sanitizeUserErrorMessage({ statusCode: 429, message: 'Too many requests' }, fallback),
    ).toContain('Terlalu banyak')
    expect(
      sanitizeUserErrorMessage(
        { data: { message: 'Stok produk tersisa 1 unit.' }, statusCode: 400 },
        fallback,
      ),
    ).toBe('Stok produk tersisa 1 unit.')
  })

  it('sanitizes auth & route OAuth error descriptions without exposing English internals', () => {
    expect(sanitizeAuthErrorMessage({ message: 'Invalid login credentials' }, 'Gagal')).toBe(
      'Email atau kata sandi salah.',
    )
    expect(
      sanitizeAuthErrorMessage(
        { message: 'Some unexpected supabase token jwt failure' },
        'Gagal masuk',
      ),
    ).toBe('Gagal masuk')
    expect(sanitizeRouteErrorDescription('access_denied by provider', 'Sesi gagal')).toContain(
      'kedaluwarsa',
    )
    expect(isTechnicalErrorText('PGRST116 JSON object requested')).toBe(true)
  })

  it('renders custom ShelfStack mascot imagery in UiEmptyState when mascot prop is provided', () => {
    const wrapper = mount(UiEmptyState, {
      props: {
        mascot: 'empty-bag',
        title: 'Keranjang Kosong',
        description: 'Ayo mulai belanja.',
        actionLabel: 'Jelajahi',
      },
      global: {
        stubs: {
          UiButton: { template: '<button @click="$emit(\'click\')"><slot /></button>' },
        },
      },
    })

    const img = wrapper.find('img')
    expect(img.exists()).toBe(true)
    expect(img.attributes('src')).toBe('/images/mascots/mascot-empty-bag.jpg')
    expect(wrapper.text()).toContain('Keranjang Kosong')
  })

  it('never leaks raw technical error.message in app/error.vue', () => {
    vi.stubGlobal('clearError', vi.fn())
    const leaked = '[GET] /api/orders/123: 500 ECONNREFUSED postgres://db'
    const wrapper = mount(ErrorPage, {
      props: {
        error: {
          statusCode: 500,
          message: leaked,
        } as NuxtError,
      },
      global: {
        stubs: {
          UiCard: { template: '<div><slot /></div>' },
          UiBadge: { props: ['label'], template: '<span>{{ label }}</span>' },
          UiButton: { template: '<button @click="$emit(\'click\')"><slot /></button>' },
        },
      },
    })

    expect(wrapper.text()).not.toContain(leaked)
    expect(wrapper.text()).not.toContain('ECONNREFUSED')
    expect(wrapper.find('img').attributes('src')).toBe('/images/mascots/mascot-error-offline.jpg')
    vi.unstubAllGlobals()
  })
})
