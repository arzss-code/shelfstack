<template>
  <div class="space-y-6 pb-16">
    <!-- Breadcrumb -->
    <nav class="flex items-center gap-2 text-xs text-brand-muted" aria-label="Breadcrumb">
      <NuxtLink to="/" class="hover:text-brand-ink transition-colors no-underline"
        >Beranda</NuxtLink
      >
      <span class="text-brand-hair">/</span>
      <span class="text-brand-ink font-semibold">Lacak Pesanan</span>
    </nav>

    <!-- Search Hero Card -->
    <UiCard surface="shop" class="p-6 sm:p-8 text-center">
      <div
        class="w-12 h-12 rounded-full bg-brand-accent-tint text-brand-accent-text flex items-center justify-center mx-auto mb-3"
      >
        <i class="pi pi-compass text-xl" aria-hidden="true" />
      </div>
      <h1 class="font-display text-2xl sm:text-3xl font-bold text-brand-ink tracking-[-0.03em] m-0">
        Lacak Pengiriman Pesanan
      </h1>
      <p class="text-xs sm:text-sm text-brand-muted mt-1.5 max-w-md mx-auto m-0 leading-relaxed">
        Masukkan nomor resi ekspedisi (contoh:
        <span class="font-semibold text-brand-ink">SS-JNE-xxx</span>) atau ID pesanan untuk memantau
        linimasa pengiriman secara langsung.
      </p>

      <!-- Search Form -->
      <form
        class="mt-6 max-w-xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        @submit.prevent="handleSearch"
      >
        <div class="flex-1 min-w-0 text-left">
          <UiInput
            id="tracking-query-input"
            v-model="searchQuery"
            name="trackingQuery"
            type="search"
            size="md"
            left-icon="pi-search"
            aria-label="Nomor resi atau ID pesanan"
            placeholder="Contoh: SS-JNE-123456 atau ID Pesanan..."
          />
        </div>
        <UiButton
          type="submit"
          variant="primary"
          size="md"
          :loading="isLoading"
          icon="pi-search"
          class="min-h-[44px] shrink-0"
        >
          {{ isLoading ? 'Mencari...' : 'Lacak' }}
        </UiButton>
      </form>
    </UiCard>

    <!-- Loading Skeleton State -->
    <div v-if="isLoading" class="space-y-4">
      <UiCard surface="shop" class="p-5 space-y-3">
        <div class="flex items-center justify-between gap-4">
          <UiSkeleton width="w-48" height="h-5" shape="pill" />
          <UiSkeleton width="w-28" height="h-5" shape="pill" />
        </div>
        <UiSkeleton width="w-64" height="h-4" shape="pill" />
      </UiCard>
      <UiCard surface="shop" class="p-6 space-y-4">
        <UiSkeleton v-for="n in 3" :key="n" width="w-full" height="h-12" shape="media" />
      </UiCard>
    </div>

    <!-- Result View -->
    <div v-else-if="trackingData" class="space-y-6">
      <!-- Masked Recipient Privacy Card -->
      <UiCard
        surface="shop"
        class="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div class="flex items-center gap-3">
          <div
            class="w-9 h-9 rounded-full bg-brand-canvas-soft text-brand-muted flex items-center justify-center shrink-0"
          >
            <i class="pi pi-shield text-base" aria-hidden="true" />
          </div>
          <div>
            <span class="text-[10px] text-brand-muted uppercase tracking-wider block font-semibold">
              Privasi Pelanggan Terlindungi
            </span>
            <p class="text-xs text-brand-ink font-medium m-0 mt-0.5 tabular-nums">
              Penerima: <span class="font-bold">{{ trackingData.recipient_name_masked }}</span> ·
              Telp:
              <span class="text-brand-muted">{{ trackingData.recipient_phone_masked }}</span>
            </p>
          </div>
        </div>

        <div class="text-left sm:text-right">
          <span class="text-[10px] text-brand-muted uppercase tracking-wider block font-semibold">
            Tujuan
          </span>
          <span class="text-xs font-bold text-brand-ink">{{ trackingData.destination_city }}</span>
        </div>
      </UiCard>

      <!-- Order Tracking Timeline Component -->
      <OrderTrackingTimeline
        :tracking-number="trackingData.tracking_number"
        :courier-name="trackingData.courier_name"
        :status="trackingData.status"
        :destination-city="trackingData.destination_city"
        :checkpoints="trackingData.checkpoints"
      />
    </div>

    <!-- Not Found Error State -->
    <UiEmptyState
      v-else-if="errorMessage"
      mascot="not-found"
      icon="pi-exclamation-circle"
      title="Resi Tidak Ditemukan"
      :description="errorMessage"
    />

    <!-- Help / FAQ Card -->
    <UiCard surface="soft" class="p-5 sm:p-6 text-xs text-brand-muted space-y-3">
      <h4 class="text-xs font-bold text-brand-ink m-0 flex items-center gap-2">
        <i class="pi pi-question-circle text-brand-accent" aria-hidden="true" />
        <span>Informasi Pengiriman ShelfStack</span>
      </h4>
      <ul class="list-disc pl-4 space-y-1.5 m-0 leading-relaxed">
        <li>
          Nomor resi diterbitkan segera setelah pesanan diserahkan ke pihak ekspedisi rekanan (JNE,
          SiCepat, J&amp;T, Anteraja, Pos Indonesia).
        </li>
        <li>
          Pembaruan data checkpoint ekspedisi memerlukan waktu sinkronisasi 15-30 menit setelah
          serah terima kurir di hub origin.
        </li>
        <li>
          Jika paket belum bergerak lebih dari 48 jam, hubungi tim dukungan ShelfStack melalui Pusat
          Bantuan resmi.
        </li>
      </ul>
    </UiCard>
  </div>
</template>

<script setup lang="ts">
import type { PublicTrackingResult } from '../../shared/schemas/shipping'
import OrderTrackingTimeline from '~/components/orders/OrderTrackingTimeline.vue'
import UiCard from '~/components/ui/UiCard.vue'
import UiEmptyState from '~/components/ui/UiEmptyState.vue'
import UiInput from '~/components/ui/UiInput.vue'
import UiSkeleton from '~/components/ui/UiSkeleton.vue'
import { sanitizeUserErrorMessage } from '~/utils/error-message'

useSeoMeta({
  title: 'Lacak Pengiriman Pesanan - ShelfStack',
  description:
    'Lacak nomor resi dan linimasa pengiriman kurir pesanan Anda secara langsung di ShelfStack.',
})

const route = useRoute()
const router = useRouter()

const searchQuery = ref('')
const isLoading = ref(false)
const trackingData = ref<PublicTrackingResult | null>(null)
const errorMessage = ref('')

const executeTrackingSearch = async (queryStr: string) => {
  if (!queryStr || queryStr.trim().length < 3) return

  isLoading.value = true
  errorMessage.value = ''
  trackingData.value = null

  try {
    const res = await $fetch<{
      success: boolean
      data: PublicTrackingResult
      message?: string
    }>(`/api/tracking/search?q=${encodeURIComponent(queryStr.trim())}`)

    if (res?.data) {
      trackingData.value = res.data
    } else {
      errorMessage.value = 'Data pengiriman tidak ditemukan.'
    }
  } catch (err: unknown) {
    errorMessage.value = sanitizeUserErrorMessage(
      err,
      'Nomor resi tidak ditemukan. Pastikan nomor resi atau ID pesanan sudah sesuai.',
    )
  } finally {
    isLoading.value = false
  }
}

const handleSearch = () => {
  if (searchQuery.value.trim()) {
    router.replace({ path: '/tracking', query: { q: searchQuery.value.trim() } })
    executeTrackingSearch(searchQuery.value.trim())
  }
}

// Deep linking support via ?q=xxx, ?order_id=xxx, or ?ref=xxx
onMounted(() => {
  const queryParam = ((route.query.q || route.query.order_id || route.query.ref) as string)?.trim()
  if (queryParam) {
    searchQuery.value = queryParam
    executeTrackingSearch(queryParam)
  }
})
</script>
