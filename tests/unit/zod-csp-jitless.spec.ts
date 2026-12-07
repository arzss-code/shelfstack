import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

describe('Zod v4 CSP Jitless Guard [app/plugins/00.zod-jitless.ts + nuxt.config.ts]', () => {
  it('enables jitless mode before schema construction and validates without invoking Function', async () => {
    vi.resetModules()
    vi.stubGlobal('defineNuxtPlugin', (plugin: unknown) => plugin)

    const functionSpy = vi.spyOn(globalThis, 'Function')
    try {
      await import('../../app/plugins/00.zod-jitless')
      const { z } = await import('zod')
      const { loginSchema } = await import('../../shared/schemas/auth')
      const { checkoutAddressSchema } = await import('../../shared/schemas/order')

      expect(z.config().jitless).toBe(true)

      const validLogin = loginSchema.safeParse({
        email: 'customer@example.com',
        password: 'password123',
      })
      expect(validLogin.success).toBe(true)

      const validAddress = checkoutAddressSchema.safeParse({
        name: 'Budi Santoso',
        phone: '081234567890',
        street: 'Jl. Merdeka No. 10, Semarang',
        city: 'Semarang',
        postal: '50131',
      })
      expect(validAddress.success).toBe(true)

      expect(functionSpy).not.toHaveBeenCalled()
    } finally {
      functionSpy.mockRestore()
      vi.unstubAllGlobals()
    }
  })

  it('keeps unsafe-eval out of script-src and pre-seeds __zod_globalConfig in head script', () => {
    const nuxtConfig = readFileSync(resolve(process.cwd(), 'nuxt.config.ts'), 'utf-8')
    expect(nuxtConfig).not.toContain('unsafe-eval')
    expect(nuxtConfig).toContain('__zod_globalConfig')
    expect(nuxtConfig).toContain('jitless:true')
  })
})
