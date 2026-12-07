<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useCategories, CANONICAL_CATEGORIES, type CategoryItem } from '~/composables/useCategories'
import { useProductStore } from '~/features/products/stores/product'

const props = defineProps<{
  customCategories?: Array<{
    id: string
    name: string
    slug: string
    description?: string | null
    image_url?: string | null
  }>
}>()

let categoriesRef = ref<CategoryItem[]>(CANONICAL_CATEGORIES)
let fetchCategoriesFn: () => Promise<void> = async () => {}

try {
  const { categories, fetchCategories } = useCategories()
  categoriesRef = categories
  fetchCategoriesFn = fetchCategories
} catch {
  categoriesRef = ref<CategoryItem[]>(CANONICAL_CATEGORIES)
}

let productStore: ReturnType<typeof useProductStore> | null = null
try {
  productStore = useProductStore()
} catch {
  productStore = null
}

onMounted(async () => {
  if (categoriesRef.value.length === 0) {
    await fetchCategoriesFn()
  }
})

// Hitung jumlah produk dari database / store nyata tanpa angka fabrikasi
const getCategoryCountLabel = (categoryId: string): string => {
  const products = productStore?.products
  if (!products || products.length === 0) {
    return 'Koleksi Terkurasi'
  }
  const matching = products.filter((p) => p.category_id === categoryId && !p.deleted_at)
  if (matching.length > 0) {
    return `${matching.length} Produk Tersedia`
  }
  return 'Koleksi Terkurasi'
}

const CATEGORY_SHOWCASE: Record<
  string,
  { cover: string; previews: [string, string]; tintClass: string }
> = {
  tech: {
    cover: '/images/products/keyboard-75-black.jpg',
    previews: [
      '/images/products/headphone-anc-black.jpg',
      '/images/products/charger-gan-black.jpg',
    ],
    tintClass: 'from-[#161a24] via-[#1c2333] to-[#26324d]',
  },
  home: {
    cover: '/images/products/dripper-v60-white.jpg',
    previews: [
      '/images/products/kettle-gooseneck-black.jpg',
      '/images/products/coffee-grinder-silver.jpg',
    ],
    tintClass: 'from-[#28211c] via-[#342a22] to-[#47382c]',
  },
  furniture: {
    cover: '/images/products/desk-oak-natural.jpg',
    previews: ['/images/products/chair-mesh-black.jpg', '/images/products/desk-mat-black.jpg'],
    tintClass: 'from-[#1f2421] via-[#2b312d] to-[#3a423d]',
  },
  lifestyle: {
    cover: '/images/products/backpack-edc-black.jpg',
    previews: ['/images/products/field-watch-black.jpg', '/images/products/cap-baseball-khaki.jpg'],
    tintClass: 'from-[#1a1d24] via-[#252a34] to-[#323947]',
  },
  stationery: {
    cover: '/images/products/journal-grid-green.jpg',
    previews: ['/images/products/pen-titanium-raw.jpg', '/images/products/clips-brass-vintage.jpg'],
    tintClass: 'from-[#17241e] via-[#1f3129] to-[#294035]',
  },
}

function getPreviewThumbs(categoryId: string, slug: string): string[] {
  const realImages = (productStore?.products ?? [])
    .filter((p) => !p.deleted_at && p.category_id === categoryId && Boolean(p.image_url))
    .slice(0, 2)
    .map((p) => p.image_url as string)

  if (realImages.length === 2) return realImages

  const fallback = CATEGORY_SHOWCASE[slug]?.previews ?? [
    '/images/products/keyboard-75-angle.jpg',
    '/images/products/charger-gan-black.jpg',
  ]
  return [...realImages, ...fallback].slice(0, 2)
}

const displayCategories = computed(() => {
  const source = props.customCategories ?? categoriesRef.value
  return source.slice(0, 5).map((cat) => {
    const preset = CATEGORY_SHOWCASE[cat.slug]
    return {
      id: cat.id,
      name: cat.name,
      category: cat.slug,
      count: getCategoryCountLabel(cat.id),
      desc:
        cat.description ||
        'Koleksi kebutuhan harian terstandarisasi untuk kenyamanan dan produktivitas.',
      image: cat.image_url || preset?.cover || '/images/products/keyboard-75-black.jpg',
      previews: getPreviewThumbs(cat.id, cat.slug),
      tintClass: preset?.tintClass || 'from-[#17181c] to-[#262933]',
    }
  })
})
</script>

<template>
  <section class="w-full scroll-mt-28" data-testid="featured-categories-section">
    <div class="flex items-end justify-between mb-4 sm:mb-5 gap-4">
      <div>
        <h2 class="font-display m-0 text-xl sm:text-2xl font-bold tracking-tight text-brand-ink">
          Kategori Pilihan
        </h2>
        <p class="font-body text-xs sm:text-sm text-brand-muted m-0 mt-0.5">
          Pilih kategori sesuai kebutuhan kerja maupun seduh harian di rumah.
        </p>
      </div>
      <NuxtLink
        to="/katalog"
        class="group/cta btn-tactile rounded-full bg-brand-canvas-soft dark:bg-brand-canvas-soft hover:bg-brand-field text-brand-ink px-3.5 py-1.5 text-xs sm:text-sm font-semibold shadow-whisper hover:shadow-shop-sm inline-flex items-center gap-1.5 no-underline shrink-0 min-h-[36px] transition-[background-color,box-shadow,transform] duration-200"
      >
        <span>Lihat Semua</span>
        <i
          class="pi pi-chevron-right text-[11px] [@media(hover:hover)_and_(pointer:fine)]:group-hover/cta:translate-x-0.5 transition-transform duration-200"
          aria-hidden="true"
        />
      </NuxtLink>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
      <NuxtLink
        v-for="(cat, idx) in displayCategories"
        :key="cat.name"
        :to="'/c/' + cat.category"
        data-testid="featured-category-card"
        :class="[
          idx < 2
            ? 'lg:col-span-3 aspect-[4/4.6] sm:aspect-[16/10]'
            : 'lg:col-span-2 aspect-[4/4.6] sm:aspect-[4/3]',
          idx === 4 ? 'col-span-2 lg:col-span-2 aspect-[16/9] sm:aspect-[4/3]' : '',
        ]"
        class="group relative isolate rounded-[28px] overflow-hidden border-0 shadow-shop-card hover-lift no-underline flex flex-col justify-between p-4 sm:p-5 bg-brand-canvas-soft"
      >
        <!-- Backdrop Studio Image + Gradient Scrim -->
        <img
          :src="cat.image"
          :alt="cat.name"
          width="480"
          height="600"
          decoding="async"
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover hover-media-zoom -z-20"
        />
        <div
          class="absolute inset-0 bg-gradient-to-b from-black/85 via-black/30 to-black/85 -z-10"
          aria-hidden="true"
        />

        <!-- Top Label + Honest Product Count + Subtle Glass Chevron -->
        <div class="flex items-start justify-between gap-2">
          <div class="space-y-1.5 min-w-0">
            <h3
              class="font-display m-0 text-sm sm:text-lg font-bold text-white leading-tight line-clamp-2"
            >
              {{ cat.name }}
            </h3>
            <span
              data-testid="category-badge"
              class="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-[11px] font-semibold text-white badge-gloss tabular-nums"
            >
              {{ cat.count }}
            </span>
          </div>
          <span
            class="hidden sm:flex w-8 h-8 rounded-full bg-white/15 backdrop-blur-md items-center justify-center text-white opacity-75 group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0 transition-[opacity,transform] duration-200 shrink-0"
            aria-hidden="true"
          >
            <i class="pi pi-chevron-right text-xs" />
          </span>
        </div>

        <!-- Bottom Dual Mini Studio Thumbnails -->
        <div
          class="grid grid-cols-2 gap-2 pt-2"
          :class="idx < 2 ? 'max-w-[190px] sm:max-w-[210px]' : 'max-w-[164px]'"
        >
          <div
            v-for="(thumbUrl, tIdx) in cat.previews"
            :key="`${cat.category}-${tIdx}`"
            class="aspect-square rounded-[14px] overflow-hidden bg-white ring-0 border-0 shadow-md [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5 motion-reduce:group-hover:translate-y-0 transition-transform duration-200"
          >
            <img
              :src="thumbUrl"
              :alt="`${cat.name} pratinjau ${tIdx + 1}`"
              width="180"
              height="180"
              decoding="async"
              loading="lazy"
              class="w-full h-full object-cover"
            />
          </div>
        </div>
      </NuxtLink>
    </div>
  </section>
</template>
