<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useAuth } from '~/features/auth/composables/useAuth'
import { sanitizeRouteErrorDescription } from '~/utils/error-message'
import UiButton from '~/components/ui/UiButton.vue'
import UiAlert from '~/components/ui/UiAlert.vue'
import UiCard from '~/components/ui/UiCard.vue'
import UiEmptyState from '~/components/ui/UiEmptyState.vue'
import UiSkeleton from '~/components/ui/UiSkeleton.vue'

definePageMeta({
  layout: 'default',
})

useSeoMeta({
  title: 'Menghubungkan Akun - ShelfStack',
  description: 'Memverifikasi sesi autentikasi dan otorisasi akun pengguna.',
})

const route = useRoute()
const user = useSupabaseUser()
const { fetchProfile, isAdmin } = useAuth()

type AuthCallbackStatus = 'loading' | 'success' | 'error' | 'empty' | 'idle'

const status = ref<AuthCallbackStatus>('loading')
const errorMessage = ref('')
const errorDetail = ref('')

let timeoutTimer: ReturnType<typeof setTimeout> | null = null

const checkOAuthError = (): boolean => {
  const error = route.query.error as string | undefined
  const errorDescription = route.query.error_description as string | undefined

  if (!error) return false

  status.value = 'error'
  if (error === 'access_denied') {
    errorMessage.value = 'Otorisasi Google Dibatalkan'
    errorDetail.value = 'Permintaan akses Google dibatalkan. Silakan coba masuk kembali.'
    return true
  }

  errorMessage.value = 'Gagal Menghubungkan Akun'
  errorDetail.value = sanitizeRouteErrorDescription(
    errorDescription,
    'Terjadi kendala saat memproses sesi login Google. Silakan coba masuk kembali.',
  )
  return true
}

const fetchProfileWithRetry = async (maxAttempts = 3, delayMs = 300) => {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const profile = await fetchProfile(true)
      if (profile) return profile
    } catch {
      // Lanjut ke percobaan berikutnya
    }
    if (attempt < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
  }
  return null
}

const resolveRedirectTarget = (): string => {
  if (isAdmin.value) return '/admin/activities'

  const rawRedirect = route.query.redirect
  if (
    typeof rawRedirect === 'string' &&
    rawRedirect.startsWith('/') &&
    !rawRedirect.startsWith('//')
  ) {
    return rawRedirect
  }

  return '/'
}

const processUserSession = async () => {
  if (timeoutTimer) {
    clearTimeout(timeoutTimer)
    timeoutTimer = null
  }

  status.value = 'loading'
  await fetchProfileWithRetry(3, 300)

  status.value = 'success'
  const target = resolveRedirectTarget()
  await navigateTo(target, { replace: true })
}

onMounted(() => {
  // 1. Cek apakah ada parameter error dari provider OAuth
  const hasError = checkOAuthError()
  if (hasError) return

  // 2. Set timeout pengaman jika pertukaran kode sesi macet
  timeoutTimer = setTimeout(() => {
    if (status.value === 'loading' && !user.value) {
      status.value = 'error'
      errorMessage.value = 'Waktu Verifikasi Sesi Habis'
      errorDetail.value =
        'Server membutuhkan waktu terlalu lama untuk memverifikasi akun Anda. Silakan coba lagi.'
    }
  }, 10000)

  // 3. Jika sesi user sudah siap di awal mount
  if (user.value) {
    processUserSession()
  }
})

onUnmounted(() => {
  if (timeoutTimer) {
    clearTimeout(timeoutTimer)
    timeoutTimer = null
  }
})

watch(
  user,
  (currentUser) => {
    if (!currentUser || status.value === 'error') return
    processUserSession()
  },
  { immediate: true },
)
</script>

<template>
  <div class="min-h-[calc(100dvh-140px)] flex items-center justify-center px-4 py-12">
    <div class="w-full max-w-md mx-auto">
      <!-- 1. State Loading -->
      <UiCard
        v-if="status === 'loading'"
        surface="shop"
        class="p-8 text-center flex flex-col items-center gap-4"
      >
        <span
          class="h-12 w-12 animate-spin rounded-full border-2 border-brand-hair border-t-brand-accent"
          role="status"
          aria-label="Memproses sesi login"
        />
        <div class="space-y-2 w-full">
          <h1 class="text-base font-bold text-brand-ink m-0">Menghubungkan Akun Google</h1>
          <p class="text-xs text-brand-muted m-0">
            Sedang memverifikasi kredensial dan sesi akun Anda...
          </p>
          <div class="pt-2 space-y-2 max-w-[220px] mx-auto">
            <UiSkeleton width="w-full" height="h-2.5" shape="pill" />
            <UiSkeleton width="w-3/4 mx-auto" height="h-2.5" shape="pill" />
          </div>
        </div>
      </UiCard>

      <!-- 2. State Success -->
      <UiCard
        v-else-if="status === 'success'"
        surface="shop"
        class="p-8 text-center flex flex-col items-center gap-4"
      >
        <div
          class="w-12 h-12 rounded-full bg-brand-success-tint border border-brand-success-edge flex items-center justify-center text-brand-success-text"
        >
          <i class="pi pi-check text-xl" aria-hidden="true" />
        </div>
        <div class="space-y-1">
          <h1 class="text-base font-bold text-brand-ink m-0">Berhasil Masuk</h1>
          <p class="text-xs text-brand-muted m-0">Mengarahkan ke halaman tujuan belanja Anda...</p>
        </div>
      </UiCard>

      <!-- 3. State Error -->
      <UiCard v-else-if="status === 'error'" surface="shop" class="p-6 sm:p-8 space-y-5">
        <UiEmptyState
          compact
          mascot="error-offline"
          :title="errorMessage || 'Autentikasi Belum Berhasil'"
          :description="
            errorDetail ||
            'Terjadi kendala saat menghubungkan akun Anda. Silakan coba masuk kembali.'
          "
        >
          <template #actions>
            <UiButton to="/auth/login" variant="primary" icon="pi-arrow-left" class="min-h-[44px]">
              Kembali ke Masuk
            </UiButton>
            <UiButton to="/" variant="outline" icon="pi-home" class="min-h-[44px]">
              Ke Beranda
            </UiButton>
          </template>
        </UiEmptyState>
      </UiCard>

      <!-- 4. State Empty / Fallback -->
      <UiEmptyState
        v-else-if="status === 'empty'"
        compact
        mascot="not-found"
        title="Sesi Autentikasi Tidak Ditemukan"
        description="Tidak ada data verifikasi login yang dapat diproses saat ini."
        action-label="Halaman Masuk"
        @action="navigateTo('/auth/login')"
      />

      <!-- 5. State Idle -->
      <UiCard v-else surface="soft" class="text-center py-8 px-6">
        <UiAlert tone="info" title="Menunggu Verifikasi">
          Menyiapkan sesi autentikasi akun Anda...
        </UiAlert>
      </UiCard>
    </div>
  </div>
</template>
