<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRevealOnScroll } from '~/composables/useRevealOnScroll'

export interface TrustCommitment {
  title: string
  tag: string
  icon: string
  description: string
  metric: string
}

export interface FeaturedReview {
  id: string
  product_id: number
  product_name: string
  product_slug: string | null
  product_image_url: string | null
  rating: number
  review_text: string
  reviewer_name: string
  created_at: string
}

const props = withDefaults(
  defineProps<{
    initialReviews?: FeaturedReview[]
  }>(),
  {
    initialReviews: () => [],
  },
)

const commitments: TrustCommitment[] = [
  {
    title: 'Kurasi Fisik 100% Asli',
    tag: 'Keaslian Terjamin',
    icon: 'pi pi-shield',
    description:
      'Setiap unit produk melewati pemeriksaan fisik dan inspeksi kelengkapan sebelum masuk katalog resmi.',
    metric: 'Inspeksi Mandiri',
  },
  {
    title: 'Jaminan Pengembalian 7 Hari',
    tag: 'Garansi Resmi',
    icon: 'pi pi-refresh',
    description:
      'Tukar unit baru atau pengembalian dana penuh jika produk mengalami cacat produksi dalam 7 hari.',
    metric: 'Garansi Purna Jual',
  },
  {
    title: 'Pengemasan Tahan Benturan',
    tag: 'Standar Logistik',
    icon: 'pi pi-box',
    description:
      'Bantalan pengaman berlapis dengan segel terpantau untuk menjaga keutuhan barang hingga tujuan.',
    metric: 'Proteksi Berlapis',
  },
  {
    title: 'Layanan Pelanggan Responsif',
    tag: 'Dukungan Langsung',
    icon: 'pi pi-headphones',
    description:
      'Tim dukungan langsung untuk cek pesanan, konfirmasi pembayaran, dan detail teknis produk.',
    metric: 'Dukungan Operasional',
  },
]

const reviews = ref<FeaturedReview[]>(props.initialReviews)
const isReviewsLoading = ref(false)
const sectionRef = ref<HTMLElement | null>(null)
useRevealOnScroll(sectionRef)

try {
  const { data: reviewsResponse, pending } = useFetch<{
    data: FeaturedReview[]
  }>('/api/reviews/featured', {
    lazy: true,
    server: false,
  })

  watch(
    () => Boolean(pending?.value),
    (isPending) => {
      isReviewsLoading.value = isPending
    },
    { immediate: true },
  )

  watch(
    () => reviewsResponse.value?.data,
    (newData) => {
      if (newData && newData.length > 0) {
        reviews.value = newData
      }
    },
    { immediate: true },
  )
} catch {
  // Fallback aman untuk unit test tanpa NuxtApp
}

const featuredReviews = computed<FeaturedReview[]>(() => reviews.value.slice(0, 3))
</script>

<template>
  <section
    ref="sectionRef"
    class="w-full space-y-5 sm:space-y-6"
    data-testid="customer-trust-section"
  >
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-3">
      <div>
        <h2 class="font-display m-0 text-xl sm:text-2xl font-bold tracking-tight text-brand-ink">
          Standar Kualitas &amp; Kepuasan Pelanggan ShelfStack
        </h2>
        <p class="font-body text-xs sm:text-sm text-brand-muted max-w-2xl m-0 mt-1">
          Catatan ulasan terverifikasi dari pembeli selesai beserta standar operasional layanan
          kami.
        </p>
      </div>
      <span
        class="rounded-full bg-brand-canvas-soft dark:bg-brand-canvas-soft px-3.5 py-1.5 shadow-shop-sm badge-gloss text-xs font-semibold text-brand-ink shrink-0 w-fit"
      >
        Standar Operasional Terverifikasi
      </span>
    </div>

    <!-- Real Verified Buyer Floating Cards -->
    <div v-if="featuredReviews.length > 0" class="space-y-3" data-testid="featured-reviews-block">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-display text-sm sm:text-base font-bold text-brand-ink m-0">
          Ulasan Pembeli Terverifikasi
        </h3>
        <span class="text-[11px] font-medium text-brand-muted">Berdasarkan pesanan selesai</span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
        <article
          v-for="review in featuredReviews"
          :key="review.id"
          data-reveal
          class="rounded-[22px] border-0 bg-brand-canvas dark:bg-brand-canvas-soft surface-shop-tile p-4 shadow-shop-sm hover-lift flex flex-col justify-between gap-3"
          data-testid="featured-review-card"
        >
          <div class="space-y-2.5">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0 space-y-1">
                <p class="font-display text-sm font-bold text-brand-ink m-0 truncate">
                  {{ review.reviewer_name }}
                </p>
                <UiBadge label="Pembeli Terverifikasi" variant="success" />
              </div>
              <div
                role="img"
                class="flex items-center gap-0.5 text-brand-warning shrink-0 pt-0.5"
                :aria-label="`Rating ${review.rating} dari 5 bintang`"
              >
                <i
                  v-for="star in 5"
                  :key="star"
                  class="text-[11px]"
                  :class="star <= review.rating ? 'pi pi-star-fill' : 'pi pi-star'"
                  aria-hidden="true"
                />
              </div>
            </div>

            <blockquote class="font-body text-xs sm:text-sm text-brand-ink/85 leading-relaxed m-0">
              "{{ review.review_text }}"
            </blockquote>
          </div>

          <NuxtLink
            :to="`/product/${review.product_slug || review.product_id}`"
            class="flex items-center justify-between gap-2.5 rounded-[16px] border-0 bg-brand-canvas-soft/90 dark:bg-brand-field px-3 py-2 shadow-whisper hover:bg-brand-field transition-colors duration-200 no-underline group/link min-h-[44px]"
            :aria-label="`Buka detail produk ${review.product_name}`"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <img
                v-if="review.product_image_url"
                :src="review.product_image_url"
                :alt="review.product_name"
                width="32"
                height="32"
                class="w-8 h-8 rounded-[10px] object-cover shrink-0 outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
                loading="lazy"
                decoding="async"
              />
              <span
                class="text-xs font-semibold text-brand-ink group-hover/link:text-brand-accent transition-colors truncate"
              >
                {{ review.product_name }}
              </span>
            </div>
            <i
              class="pi pi-arrow-right text-[10px] text-brand-muted group-hover/link:text-brand-accent [@media(hover:hover)_and_(pointer:fine)]:group-hover/link:translate-x-0.5 transition-[color,transform] duration-200 shrink-0"
              aria-hidden="true"
            />
          </NuxtLink>
        </article>
      </div>
    </div>

    <!-- Loading Skeleton for Async Verified Reviews -->
    <div
      v-else-if="isReviewsLoading"
      class="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4"
      aria-hidden="true"
    >
      <div
        v-for="n in 3"
        :key="n"
        class="rounded-[22px] bg-brand-canvas dark:bg-brand-canvas-soft p-4 shadow-shop-sm space-y-3"
      >
        <div class="flex items-start justify-between gap-2">
          <div class="space-y-1.5 w-1/2">
            <UiSkeleton width="w-28" height="h-4" shape="pill" />
            <UiSkeleton width="w-24" height="h-4" shape="pill" />
          </div>
          <UiSkeleton width="w-16" height="h-3.5" shape="pill" />
        </div>
        <UiSkeleton width="w-full" height="h-3.5" />
        <UiSkeleton width="w-5/6" height="h-3.5" />
        <UiSkeleton width="w-full" height="h-11" shape="media" />
      </div>
    </div>

    <!-- Borderless Elevated Service Commitments -->
    <div class="space-y-3">
      <h3 class="font-display text-sm sm:text-base font-bold text-brand-ink m-0">
        Empat Komitmen Layanan Resmi
      </h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
        <div
          v-for="(item, idx) in commitments"
          :key="item.title"
          data-reveal
          class="rounded-[20px] border-0 bg-brand-canvas-soft/85 dark:bg-brand-canvas-soft surface-shop-tile p-3.5 sm:p-4 shadow-shop-sm hover-lift space-y-2"
          data-testid="trust-commitment-card"
        >
          <div class="flex items-center justify-between gap-2">
            <span
              class="w-9 h-9 rounded-full bg-brand-canvas dark:bg-brand-field badge-gloss shadow-whisper flex items-center justify-center shrink-0"
            >
              <i :class="[item.icon, 'text-xs text-brand-accent']" aria-hidden="true" />
            </span>
            <span
              class="rounded-full bg-brand-canvas dark:bg-brand-field badge-gloss shadow-whisper px-2.5 py-0.5 text-[10px] font-semibold text-brand-muted tabular-nums"
            >
              0{{ idx + 1 }} · {{ item.metric }}
            </span>
          </div>
          <h4 class="font-display text-xs sm:text-sm font-bold text-brand-ink m-0">
            {{ item.title }}
          </h4>
          <p class="font-body text-xs text-brand-muted leading-relaxed m-0">
            {{ item.description }}
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
