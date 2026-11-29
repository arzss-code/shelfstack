<script setup lang="ts">
import { ref } from 'vue'
import type { CoinExchangeCatalogItem } from '~~/shared/schemas/loyalty-coin'

interface Props {
  catalog: CoinExchangeCatalogItem[]
  userBalance: number
  isExchanging: boolean
  isLoading: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'exchange', couponId: string): void
}>()

const exchangingCouponId = ref<string | null>(null)

const handleExchange = async (couponId: string) => {
  exchangingCouponId.value = couponId
  emit('exchange', couponId)
}
</script>

<template>
  <div class="space-y-4">
    <!-- Loading skeleton -->
    <div v-if="isLoading" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <UiCard v-for="i in 3" :key="i" surface="shop" class="space-y-4">
        <UiSkeleton width="w-24" height="h-6" shape="pill" />
        <UiSkeleton width="w-40" height="h-5" />
        <UiSkeleton width="w-48" height="h-4" />
        <div class="pt-2 flex items-center justify-between">
          <UiSkeleton width="w-20" height="h-4" />
          <UiSkeleton width="w-28" height="h-9" shape="pill" />
        </div>
      </UiCard>
    </div>

    <!-- Empty catalog state -->
    <UiEmptyState
      v-else-if="catalog.length === 0"
      icon="pi-ticket"
      title="Belum Ada Voucher Penukaran"
      description="Saat ini belum ada voucher penukaran koin yang tersedia. Nantikan penawaran eksklusif berikutnya!"
      compact
    />

    <!-- Catalog grid -->
    <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <UiCard
        v-for="item in catalog"
        :key="item.id"
        surface="shop"
        class="group relative flex flex-col justify-between"
      >
        <div>
          <!-- Header: Discount pill & Coin cost badge -->
          <div class="flex items-start justify-between gap-2">
            <span
              class="inline-flex items-center gap-1.5 rounded-lg bg-brand-warning-tint px-2.5 py-1 text-xs font-bold text-brand-warning-text"
            >
              <i class="pi pi-tag text-xs" />
              {{ item.formatted_discount }}
            </span>

            <span
              class="inline-flex items-center gap-1 rounded-full bg-brand-warning-tint px-3 py-1 text-xs font-extrabold text-brand-warning-text border border-brand-warning-edge"
            >
              <i class="pi pi-dollar text-xs text-brand-warning" />
              {{ item.formatted_coin_cost }}
            </span>
          </div>

          <!-- Voucher Name & Description -->
          <h4
            class="mt-3 text-base font-bold text-brand-ink transition-colors group-hover:text-brand-warning-text"
          >
            {{ item.name }}
          </h4>
          <p v-if="item.description" class="mt-1 text-xs text-brand-muted">
            {{ item.description }}
          </p>

          <!-- Min purchase & terms -->
          <div
            class="mt-4 space-y-1 rounded-xl bg-brand-canvas-soft p-2.5 text-[11px] text-brand-muted"
          >
            <div class="flex justify-between">
              <span>Min. Belanja:</span>
              <span class="font-semibold text-brand-ink">{{ item.formatted_min_purchase }}</span>
            </div>
            <div v-if="item.formatted_max_discount" class="flex justify-between">
              <span>Maks. Potongan:</span>
              <span class="font-semibold text-brand-ink">{{ item.formatted_max_discount }}</span>
            </div>
          </div>
        </div>

        <!-- Exchange Action Button -->
        <div class="mt-5 border-t border-brand-hairsoft pt-3">
          <UiButton
            v-if="item.is_claimed"
            variant="secondary"
            size="md"
            icon="pi-check"
            disabled
            block
          >
            Sudah Ditukarkan
          </UiButton>

          <UiButton
            v-else-if="userBalance < item.coin_cost"
            variant="outline"
            size="md"
            icon="pi-lock"
            disabled
            block
          >
            Koin Tidak Cukup
          </UiButton>

          <UiButton
            v-else
            variant="primary"
            size="md"
            icon="pi-sync"
            :loading="isExchanging && exchangingCouponId === item.id"
            :disabled="isExchanging"
            block
            @click="handleExchange(item.id)"
          >
            {{
              isExchanging && exchangingCouponId === item.id
                ? 'Memproses...'
                : 'Tukar Koin Sekarang'
            }}
          </UiButton>
        </div>
      </UiCard>
    </div>
  </div>
</template>
