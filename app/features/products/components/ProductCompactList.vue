<script setup lang="ts">
import type { Product } from '~/types/product'
import ProductCompactCard from './ProductCompactCard.vue'
import UiEmptyState from '~/components/ui/UiEmptyState.vue'
import UiSkeleton from '~/components/ui/UiSkeleton.vue'

defineProps<{
  products: Product[]
  loading: boolean
  isSearching?: boolean
  hideActions?: boolean
}>()

const emit = defineEmits<{
  resetFilters: []
}>()
</script>

<template>
  <div class="space-y-3" data-testid="product-compact-list">
    <!-- Loading State: Skeletons -->
    <template v-if="loading">
      <div
        v-for="i in 6"
        :key="i"
        data-testid="compact-skeleton-card"
        class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-[22px] bg-brand-canvas shadow-shop-sm"
      >
        <div class="flex items-center gap-4 flex-1 w-full">
          <UiSkeleton width="w-20 sm:w-24 shrink-0" height="h-20 sm:h-24" shape="media" />
          <div class="space-y-2.5 flex-1">
            <UiSkeleton width="w-20" height="h-3" shape="pill" />
            <UiSkeleton width="w-3/5" height="h-4" shape="pill" />
            <UiSkeleton width="w-4/5 hidden sm:block" height="h-3" shape="pill" />
            <UiSkeleton width="w-28" height="h-3" shape="pill" />
          </div>
        </div>
        <div
          class="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-36 gap-2"
        >
          <UiSkeleton width="w-24" height="h-5" shape="pill" />
          <UiSkeleton width="w-20" height="h-9" shape="pill" />
        </div>
      </div>
    </template>

    <!-- Empty State -->
    <template v-else-if="products.length === 0">
      <UiEmptyState
        :mascot="hideActions ? 'empty-search' : undefined"
        icon="pi-box"
        title="Tidak ada produk ditemukan"
        description="Belum ada produk aktif yang sesuai dengan kriteria filter atau pencarian saat ini."
        action-label="Reset Filter & Tampilkan Semua"
        @action="emit('resetFilters')"
      />
    </template>

    <!-- Success State: List of Products -->
    <template v-else>
      <ProductCompactCard
        v-for="product in products"
        :key="product.id"
        :product="product"
        :hide-actions="hideActions"
      />
    </template>
  </div>
</template>
