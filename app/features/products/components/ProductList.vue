<script setup lang="ts">
import { computed } from 'vue'
import type { Product } from '~/types/product'
import UiEmptyState from '~/components/ui/UiEmptyState.vue'
import UiSkeleton from '~/components/ui/UiSkeleton.vue'
import ProductCard from './ProductCard.vue'

const props = defineProps<{
  products: Product[]
  loading: boolean
  isSearching?: boolean
  isTrash?: boolean
  /** Mode etalase publik: sembunyikan tombol edit/hapus, kartu klik ke detail. */
  hideActions?: boolean
  /** Kepadatan grid: compact (4 kolom), dense (6 kolom kategori), spacious (3 kolom), atau admin (1/2/3/4 kolom adaptif). */
  density?: 'compact' | 'dense' | 'spacious' | 'admin'
}>()

const gridClass = computed(() => {
  if (props.density === 'admin') {
    return 'grid gap-3 sm:gap-4 md:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4'
  }
  if (props.density === 'dense') {
    return 'grid gap-2.5 sm:gap-3 lg:gap-3.5 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'
  }
  if (props.density === 'spacious') {
    return 'grid gap-3 sm:gap-4 md:gap-6 grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3'
  }
  return 'grid gap-3 sm:gap-4 md:gap-6 grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
})

const emit = defineEmits<{
  edit: [product: Product]
  delete: [id: number]
  restore: [id: number]
  viewStockMovements: [product: Product]
  manageVariants: [product: Product]
  resetFilters: []
}>()
</script>

<template>
  <div>
    <!-- Loading State: Concentric Skeletal Grid -->
    <div v-if="loading" :class="gridClass">
      <div
        v-for="i in density === 'dense' ? 12 : 8"
        :key="i"
        data-testid="product-skeleton-card"
        class="flex flex-col bg-brand-canvas rounded-[24px] p-2.5 shadow-shop-sm space-y-3"
      >
        <UiSkeleton width="w-full" height="aspect-square h-auto" shape="media" />
        <div class="px-1.5 pb-1.5 space-y-2 flex-1">
          <UiSkeleton width="w-3/4" height="h-3.5" shape="pill" />
          <UiSkeleton width="w-1/3" height="h-3" shape="pill" />
          <div class="pt-1">
            <UiSkeleton width="w-24" height="h-4" shape="pill" />
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else-if="products.length === 0" class="my-4">
      <UiEmptyState
        v-if="isSearching"
        :mascot="hideActions ? 'empty-search' : undefined"
        icon="pi-search"
        title="Tidak ada produk"
        description="Belum ada produk aktif yang sesuai dengan kata kunci atau filter saat ini."
        action-label="Reset Filter & Tampilkan Semua"
        @action="emit('resetFilters')"
      />

      <UiEmptyState
        v-else-if="isTrash"
        icon="pi-trash"
        title="Keranjang Sampah Kosong"
        description="Tidak ada produk yang dihapus saat ini. Semua data tersimpan dengan aman."
      />

      <UiEmptyState
        v-else
        :mascot="hideActions ? 'empty-search' : undefined"
        icon="pi-box"
        title="Tidak ada hasil"
        :description="
          hideActions
            ? 'Belum ada produk aktif yang tersedia pada koleksi ini. Silakan jelajahi kategori lainnya di katalog.'
            : 'Belum ada produk dalam katalog. Anda dapat mulai menambahkan item baru melalui dashboard manajemen katalog.'
        "
      />
    </div>

    <!-- Product Grid: Modernist Product Cards -->
    <div v-else :class="gridClass">
      <ProductCard
        v-for="product in products"
        :key="product.id"
        :product="product"
        :hide-actions="hideActions"
        :is-trash="isTrash"
        :dense="density === 'dense'"
        @edit="emit('edit', $event)"
        @delete="emit('delete', $event)"
        @restore="emit('restore', $event)"
        @view-stock-movements="emit('viewStockMovements', $event)"
        @manage-variants="emit('manageVariants', $event)"
      />
    </div>
  </div>
</template>
