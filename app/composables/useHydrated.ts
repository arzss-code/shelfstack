import { onMounted, ref } from 'vue'
import { tryUseNuxtApp } from '#imports'

/**
 * Menjaga UI berbasis status auth tetap konsisten antara HTML SSR dan hydration client awal,
 * namun langsung aktif (true) pada navigasi client-side serta unit test sinkron.
 */
export function useHydrated() {
  const nuxtApp = tryUseNuxtApp()
  const isHydrated = ref(!import.meta.server && !nuxtApp?.isHydrating)

  onMounted(() => {
    isHydrated.value = true
  })

  return isHydrated
}
