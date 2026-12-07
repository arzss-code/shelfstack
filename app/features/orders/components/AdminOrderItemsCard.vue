<script setup lang="ts">
import { computed } from 'vue'
import type { OrderItem } from '~/types/order'
import { formatRupiah } from '~/utils/format'

const props = defineProps<{
  items?: OrderItem[]
  totalCents: number
}>()

const totalItemQty = computed(() => {
  return (props.items || []).reduce((acc, item) => acc + item.qty, 0)
})
</script>

<template>
  <section
    aria-label="Daftar produk pesanan"
    class="space-y-4 rounded-card border border-brand-hair bg-brand-canvas-soft p-5 shadow-whisper min-w-0"
  >
    <div class="flex items-center justify-between gap-2 pb-1">
      <h2 class="m-0 font-display text-base font-bold text-brand-ink">Daftar Produk</h2>
      <span class="text-xs font-medium tabular-nums text-brand-muted">
        {{ totalItemQty }} unit
      </span>
    </div>

    <div class="divide-y divide-brand-hairsoft border-t border-b border-brand-hairsoft">
      <div
        v-for="item in items"
        :key="item.id"
        class="flex items-center justify-between gap-4 py-4"
      >
        <div class="flex min-w-0 items-center gap-3">
          <img
            v-if="item.product?.image_url"
            :src="item.product.image_url"
            :alt="item.product?.name || 'Produk'"
            class="h-12 w-12 shrink-0 rounded-lg border border-brand-hair object-cover"
          />
          <div
            v-else
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-brand-hair bg-brand-canvas text-brand-muted"
          >
            <i class="pi pi-box text-sm" />
          </div>
          <div class="min-w-0">
            <p class="m-0 truncate text-xs font-semibold text-brand-ink sm:text-sm">
              {{ item.product?.name || `Produk #${item.product_id}` }}
            </p>
            <p class="m-0 mt-0.5 text-xs tabular-nums text-brand-muted">
              {{ item.qty }} x {{ formatRupiah(item.price_cents / 100) }}
            </p>
          </div>
        </div>
        <p
          class="m-0 shrink-0 whitespace-nowrap text-xs font-semibold tabular-nums text-brand-ink sm:text-sm"
        >
          {{ formatRupiah((item.price_cents * item.qty) / 100) }}
        </p>
      </div>
    </div>

    <div class="flex items-center justify-between gap-2 pt-1">
      <span class="text-xs font-medium text-brand-muted">Total Pembayaran Pesanan</span>
      <span class="font-display text-lg font-bold tabular-nums text-brand-ink">
        {{ formatRupiah(totalCents / 100) }}
      </span>
    </div>
  </section>
</template>
