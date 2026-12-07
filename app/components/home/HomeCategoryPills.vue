<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { CANONICAL_CATEGORIES, useCategories, type CategoryItem } from '~/composables/useCategories'

interface QuickPill {
  label: string
  to: string
  slug: string
  thumb: string
  videoSrc: string | null
  isPromo?: boolean
}

let categoriesRef = ref<CategoryItem[]>(CANONICAL_CATEGORIES)
try {
  const { categories } = useCategories()
  categoriesRef = categories
} catch {
  categoriesRef = ref<CategoryItem[]>(CANONICAL_CATEGORIES)
}

const canHover = ref(false)
const prefersReducedMotion = ref(false)

onMounted(() => {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    canHover.value = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    prefersReducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }
})

const CATEGORY_THUMBS: Record<string, { thumb: string; shortLabel: string; video: string | null }> =
  {
    tech: {
      thumb: '/images/products/keyboard-75-black.jpg',
      shortLabel: 'Tech & Audio',
      video: '/videos/home/pill-tech.webm',
    },
    home: {
      thumb: '/images/products/dripper-v60-white.jpg',
      shortLabel: 'Rumah & Kopi',
      video: '/videos/home/pill-home.webm',
    },
    furniture: {
      thumb: '/images/products/chair-mesh-black.jpg',
      shortLabel: 'Furnitur',
      video: '/videos/home/pill-furniture.webm',
    },
    lifestyle: {
      thumb: '/images/products/backpack-edc-black.jpg',
      shortLabel: 'Gaya Hidup',
      video: '/videos/home/pill-lifestyle.webm',
    },
    stationery: {
      thumb: '/images/products/journal-grid-green.jpg',
      shortLabel: 'Stationery',
      video: '/videos/home/pill-stationery.webm',
    },
  }

const pills = computed<QuickPill[]>(() => {
  const dynamicPills: QuickPill[] = categoriesRef.value.slice(0, 5).map((cat) => {
    const meta = CATEGORY_THUMBS[cat.slug]
    return {
      label: meta?.shortLabel || cat.name,
      to: `/c/${cat.slug}`,
      slug: cat.slug,
      thumb: cat.image_url || meta?.thumb || '/images/products/keyboard-75-black.jpg',
      videoSrc: meta?.video ?? null,
    }
  })

  return [
    {
      label: 'Promo Aktif',
      to: '/promos',
      slug: 'promos',
      thumb: '/images/products/headphone-anc-black.jpg',
      videoSrc: null,
      isPromo: true,
    },
    ...dynamicPills,
    {
      label: 'Semua Produk',
      to: '/katalog',
      slug: 'all',
      thumb: '/images/products/desk-oak-natural.jpg',
      videoSrc: null,
    },
  ]
})

function onPillEnter(event: MouseEvent) {
  if (!canHover.value || prefersReducedMotion.value) return
  const target = event.currentTarget as HTMLElement | null
  const video = target?.querySelector('video')
  if (video) {
    video.currentTime = 0
    void video.play().catch(() => {})
  }
}

function onPillLeave(event: MouseEvent) {
  const target = event.currentTarget as HTMLElement | null
  const video = target?.querySelector('video')
  if (video && !video.paused) {
    video.pause()
  }
}
</script>

<template>
  <nav
    aria-label="Pintasan kategori cepat"
    class="relative z-10 w-full overflow-x-auto md:overflow-visible no-scrollbar pt-1 pb-3 -mb-2 md:py-0 md:mb-0"
    data-testid="hero-category-pills"
  >
    <div
      class="flex items-center justify-start md:justify-center gap-2 sm:gap-2.5 min-w-max md:min-w-0 md:flex-wrap px-1 md:px-0"
    >
      <NuxtLink
        v-for="pill in pills"
        :key="pill.slug"
        :to="pill.to"
        class="group/pill btn-tactile hover-pill-lift inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full min-h-[44px] border-0 transition-[background-color,box-shadow,transform] duration-200 no-underline shrink-0"
        :class="
          pill.isPromo
            ? 'bg-brand-accent text-white btn-gloss-accent'
            : 'bg-brand-canvas dark:bg-brand-canvas-soft text-brand-ink shadow-whisper hover:shadow-shop-btn-hover ring-1 ring-black/[0.05] dark:ring-white/[0.05]'
        "
        @mouseenter="onPillEnter"
        @mouseleave="onPillLeave"
      >
        <span
          class="relative w-7 h-7 rounded-full overflow-hidden bg-brand-canvas-soft border-0 shrink-0 flex items-center justify-center shadow-whisper"
        >
          <img
            :src="pill.thumb"
            :alt="pill.label"
            width="32"
            height="32"
            decoding="async"
            class="w-full h-full object-cover hover-pill-artwork"
          />
          <video
            v-if="pill.videoSrc && canHover && !prefersReducedMotion"
            :src="pill.videoSrc"
            :poster="pill.thumb"
            muted
            loop
            playsinline
            preload="none"
            aria-hidden="true"
            class="absolute inset-0 w-full h-full object-cover opacity-0 group-hover/pill:opacity-100 transition-opacity duration-200 pointer-events-none hover-pill-artwork"
          />
        </span>

        <span class="text-xs sm:text-[13px] font-semibold tracking-tight whitespace-nowrap">
          {{ pill.label }}
        </span>
      </NuxtLink>
    </div>
  </nav>
</template>
