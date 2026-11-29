<script setup lang="ts">
import { ref } from 'vue'
import ProductList from '~/features/products/components/ProductList.vue'
import { useRevealOnScroll } from '~/composables/useRevealOnScroll'
import type { Product } from '~/types/product'

defineProps<{
  products: Product[]
  loading: boolean
}>()

const sectionRef = ref<HTMLElement | null>(null)
useRevealOnScroll(sectionRef)
</script>

<template>
  <section ref="sectionRef" class="scroll-mt-28">
    <div data-reveal class="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 class="font-display m-0 text-xl sm:text-2xl font-bold tracking-tight text-brand-ink">
          Produk Unggulan
        </h2>
        <p class="font-body m-0 mt-0.5 text-xs sm:text-sm text-brand-muted">
          Item terpilih lain yang siap dikirim dari inventaris ShelfStack.
        </p>
      </div>
      <NuxtLink
        to="/katalog"
        class="group/cta btn-tactile rounded-full bg-brand-canvas-soft dark:bg-brand-canvas-soft hover:bg-brand-field text-brand-ink px-3.5 py-1.5 text-xs sm:text-sm font-semibold shadow-whisper hover:shadow-shop-sm inline-flex items-center gap-1.5 no-underline shrink-0 min-h-[36px] transition-[background-color,box-shadow,transform] duration-200"
      >
        <span>Semua Katalog</span>
        <i
          class="pi pi-chevron-right text-[11px] [@media(hover:hover)_and_(pointer:fine)]:group-hover/cta:translate-x-0.5 transition-transform duration-200"
          aria-hidden="true"
        />
      </NuxtLink>
    </div>

    <div data-reveal>
      <ProductList :products="products" :loading="loading" hide-actions />
    </div>
  </section>
</template>
