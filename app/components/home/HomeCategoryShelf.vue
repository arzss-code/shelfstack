<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import { CANONICAL_CATEGORIES, useCategories, type CategoryItem } from '~/composables/useCategories'
import { useProductStore } from '~/features/products/stores/product'
import ProductCard from '~/features/products/components/ProductCard.vue'
import type { Product } from '~/types/product'

let categoriesRef = ref<CategoryItem[]>(CANONICAL_CATEGORIES)
try {
  const { categories } = useCategories()
  categoriesRef = categories
} catch {
  categoriesRef = ref<CategoryItem[]>(CANONICAL_CATEGORIES)
}

let productStore: ReturnType<typeof useProductStore> | null = null
try {
  productStore = useProductStore()
} catch {
  productStore = null
}

interface TabDef {
  slug: string
  label: string
  thumb: string
  route: string
}

const tabs = computed<TabDef[]>(() => [
  {
    slug: 'all',
    label: 'Semua',
    thumb: '/images/products/keyboard-75-angle.jpg',
    route: '/katalog',
  },
  ...categoriesRef.value.slice(0, 5).map((cat) => ({
    slug: cat.slug,
    label: cat.name.split('&')[0]?.trim() || cat.name,
    thumb: cat.image_url || '/images/products/keyboard-75-black.jpg',
    route: `/c/${cat.slug}`,
  })),
])

const activeSlug = shallowRef<string>('all')
const switchDirection = shallowRef<'next' | 'prev'>('next')
const railRef = ref<HTMLElement | null>(null)
const canScrollLeft = shallowRef(false)
const canScrollRight = shallowRef(false)

function selectTab(slug: string, idx: number) {
  const prevIdx = tabs.value.findIndex((t) => t.slug === activeSlug.value)
  switchDirection.value = idx >= prevIdx ? 'next' : 'prev'
  activeSlug.value = slug
  nextTick(() => {
    if (railRef.value) {
      railRef.value.scrollTo({ left: 0, behavior: 'auto' })
    }
    updateScrollArrows()
  })
}

const activeTab = computed(
  () => tabs.value.find((t) => t.slug === activeSlug.value) || tabs.value[0],
)

const filteredProducts = computed<Product[]>(() => {
  const list = (productStore?.products ?? []).filter((p) => !p.deleted_at)
  if (activeSlug.value === 'all') {
    return [...list]
      .sort(
        (a, b) => (b.sold_count ?? 0) - (a.sold_count ?? 0) || (b.rating ?? 0) - (a.rating ?? 0),
      )
      .slice(0, 8)
  }

  const targetCategory = categoriesRef.value.find((c) => c.slug === activeSlug.value)
  const matching = list.filter(
    (p) =>
      p.category_id === activeSlug.value || (targetCategory && p.category_id === targetCategory.id),
  )

  return matching.length > 0 ? matching.slice(0, 8) : list.slice(0, 8)
})

const isLoading = computed(() => productStore?.loading ?? false)

function updateScrollArrows() {
  const el = railRef.value
  if (!el) {
    canScrollLeft.value = false
    canScrollRight.value = false
    return
  }
  canScrollLeft.value = el.scrollLeft > 8
  canScrollRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 8
}

function scrollRail(direction: 'left' | 'right') {
  const el = railRef.value
  if (!el) return
  const step = Math.max(260, el.clientWidth - 16)
  el.scrollBy({ left: direction === 'right' ? step : -step, behavior: 'smooth' })
}

watch(
  () => [filteredProducts.value.length, isLoading.value],
  () => {
    nextTick(updateScrollArrows)
  },
)

onMounted(() => {
  updateScrollArrows()
})
</script>

<template>
  <section class="w-full space-y-5 scroll-mt-28" data-testid="category-tab-shelf">
    <!-- Giant Editorial Category Tab Switcher (Pola Shop.com: Teks Besar + Preview Miring Aktif) -->
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div
        role="tablist"
        aria-label="Jelajahi rak produk per kategori"
        class="flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar py-2 pr-4"
      >
        <button
          v-for="(tab, idx) in tabs"
          :key="tab.slug"
          type="button"
          role="tab"
          :aria-selected="activeSlug === tab.slug"
          class="relative flex items-center gap-2 bg-transparent border-0 p-0 cursor-pointer shrink-0 transition-colors duration-200 focus-visible:rounded-md"
          @click="selectTab(tab.slug, idx)"
        >
          <span
            class="font-display text-xl sm:text-3xl font-bold tracking-tight transition-colors duration-200 whitespace-nowrap"
            :class="
              activeSlug === tab.slug
                ? 'text-brand-ink'
                : 'text-brand-faint/55 hover:text-brand-muted'
            "
          >
            {{ tab.label }}
          </span>
          <img
            v-if="activeSlug === tab.slug"
            :src="tab.thumb"
            :alt="tab.label"
            width="40"
            height="40"
            decoding="async"
            class="w-8 h-8 sm:w-10 sm:h-10 rounded-[14px] object-cover border-0 shadow-shop-card rotate-6 hero-pop-item shrink-0"
          />
        </button>
      </div>

      <NuxtLink
        v-if="activeTab"
        :to="activeTab.route"
        class="group/cta btn-tactile self-start sm:self-auto w-fit rounded-full bg-brand-canvas-soft dark:bg-brand-canvas-soft hover:bg-brand-field text-brand-ink px-3.5 py-1.5 text-xs sm:text-sm font-semibold shadow-whisper hover:shadow-shop-sm inline-flex items-center gap-1.5 no-underline shrink-0 min-h-[36px] transition-[background-color,box-shadow,transform] duration-200"
      >
        <span>Lihat {{ activeTab.label }}</span>
        <i
          class="pi pi-chevron-right text-[11px] [@media(hover:hover)_and_(pointer:fine)]:group-hover/cta:translate-x-0.5 transition-transform duration-200"
          aria-hidden="true"
        />
      </NuxtLink>
    </div>

    <!-- Horizontal Compact Product Rail + Carousel Buttons -->
    <div class="relative group/rail">
      <button
        v-if="canScrollLeft"
        type="button"
        aria-label="Geser produk ke kiri"
        class="hidden md:flex absolute -left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full btn-gloss-glass bg-brand-canvas/95 dark:bg-brand-canvas-soft/95 border-0 text-brand-ink shadow-shop-card hover:shadow-shop-card-hover items-center justify-center cursor-pointer hover:bg-brand-ink hover:text-brand-onink transition-[background-color,color,box-shadow,transform] duration-200"
        @click="scrollRail('left')"
      >
        <i class="pi pi-chevron-left text-xs" aria-hidden="true" />
      </button>

      <div
        v-if="isLoading"
        class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 animate-pulse"
      >
        <div
          v-for="n in 4"
          :key="n"
          class="rounded-[24px] border-0 shadow-shop-sm bg-brand-canvas p-3 space-y-2.5"
        >
          <div class="aspect-square w-full rounded-[18px] bg-brand-field" />
          <div class="h-3 w-2/3 rounded bg-brand-field" />
          <div class="h-3 w-1/3 rounded bg-brand-field" />
        </div>
      </div>

      <div
        v-else
        :key="activeSlug"
        ref="railRef"
        :class="[
          switchDirection === 'next' ? 'rail-enter-next' : 'rail-enter-prev',
          filteredProducts.length <= 4 ? 'lg:justify-center' : '',
        ]"
        class="flex items-stretch gap-3 sm:gap-4 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory scroll-pl-4 scroll-pr-4 pt-3 pb-6 px-4 -mx-4"
        @scroll.passive="updateScrollArrows"
      >
        <div
          v-for="product in filteredProducts"
          :key="product.id"
          class="flex w-[47%] sm:w-[31%] md:w-[calc((100%-32px)/3)] lg:w-[calc((100%-48px)/4)] shrink-0 snap-start"
        >
          <ProductCard :product="product" hide-actions dense />
        </div>
      </div>

      <button
        v-if="canScrollRight"
        type="button"
        aria-label="Geser produk ke kanan"
        class="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full btn-gloss-glass bg-brand-canvas/95 dark:bg-brand-canvas-soft/95 border-0 text-brand-ink shadow-shop-card hover:shadow-shop-card-hover items-center justify-center cursor-pointer hover:bg-brand-ink hover:text-brand-onink transition-[background-color,color,box-shadow,transform] duration-200"
        @click="scrollRail('right')"
      >
        <i class="pi pi-chevron-right text-xs" aria-hidden="true" />
      </button>
    </div>
  </section>
</template>
