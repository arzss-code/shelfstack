<script setup lang="ts">
import { computed } from 'vue'
import type { NuxtError } from '#app'

const props = withDefaults(
  defineProps<{
    error?: NuxtError
  }>(),
  {
    error: () => ({ statusCode: 500, message: '' }) as NuxtError,
  },
)

const statusCode = computed(() => {
  const raw = props.error?.statusCode
  return typeof raw === 'number' && raw >= 400 && raw < 600 ? raw : 500
})

const isNotFound = computed(() => statusCode.value === 404)

const copy = computed(() => {
  if (isNotFound.value) {
    return {
      badge: 'Halaman 404',
      title: 'Halaman yang Kamu Cari Tidak Ditemukan',
      description:
        'Tautan mungkin sudah berubah atau produknya sedang tidak tersedia. Kamu tetap bisa melanjutkan eksplorasi dari katalog atau beranda.',
      mascot: '/images/mascots/mascot-not-found.jpg',
      alt: 'Ilustrasi maskot ShelfStack saat halaman tidak ditemukan',
    }
  }
  if (statusCode.value === 401 || statusCode.value === 403) {
    return {
      badge: 'Akses Terbatas',
      title: 'Halaman Ini Memerlukan Izin Akses',
      description: 'Pastikan kamu sudah masuk ke akun yang sesuai sebelum membuka halaman ini.',
      mascot: '/images/mascots/mascot-error-offline.jpg',
      alt: 'Ilustrasi maskot ShelfStack untuk pembatasan akses',
    }
  }
  return {
    badge: `Gangguan Layanan (${statusCode.value})`,
    title: 'Koneksi Sedang Mengalami Kendala',
    description:
      'Permintaan belum dapat diproses untuk sementara waktu. Keranjang belanja dan riwayat pesananmu tetap aman tersimpan.',
    mascot: '/images/mascots/mascot-error-offline.jpg',
    alt: 'Ilustrasi maskot ShelfStack saat koneksi terputus',
  }
})

const handleHome = () => clearError({ redirect: '/' })
const handleCatalog = () => clearError({ redirect: '/katalog' })
const handleReload = () => {
  if (import.meta.client) {
    window.location.reload()
  }
}
</script>

<template>
  <div
    class="min-h-[100dvh] flex items-center justify-center bg-brand-canvas text-brand-ink px-4 py-10 selection:bg-brand-accent selection:text-white"
  >
    <UiCard surface="shop" class="max-w-lg w-full text-center p-6 sm:p-10 space-y-5">
      <div
        class="mx-auto h-32 w-32 sm:h-36 sm:w-36 overflow-hidden rounded-[24px] bg-[#F4F6FA] shadow-shop-sm ring-1 ring-inset ring-black/[0.06] dark:ring-white/[0.12]"
      >
        <img
          :src="copy.mascot"
          :alt="copy.alt"
          width="160"
          height="160"
          class="h-full w-full object-cover"
        />
      </div>

      <div class="space-y-2.5">
        <UiBadge :label="copy.badge" :variant="isNotFound ? 'info' : 'warning'" />

        <h1
          class="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-brand-ink m-0"
        >
          {{ copy.title }}
        </h1>

        <p class="font-body text-sm text-brand-muted leading-relaxed m-0 max-w-md mx-auto">
          {{ copy.description }}
        </p>
      </div>

      <div class="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
        <UiButton
          variant="primary"
          icon="pi-home"
          class="w-full sm:w-auto min-h-[44px]"
          @click="handleHome"
        >
          Kembali ke Beranda
        </UiButton>
        <UiButton
          v-if="isNotFound"
          variant="outline"
          icon="pi-th-large"
          class="w-full sm:w-auto min-h-[44px]"
          @click="handleCatalog"
        >
          Jelajahi Katalog
        </UiButton>
        <UiButton
          v-else
          variant="outline"
          icon="pi-refresh"
          class="w-full sm:w-auto min-h-[44px]"
          @click="handleReload"
        >
          Muat Ulang Halaman
        </UiButton>
      </div>
    </UiCard>
  </div>
</template>
