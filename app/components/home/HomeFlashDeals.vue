<script setup lang="ts">
import { computed } from 'vue'
import type { Product } from '~/types/product'
import { formatRupiah } from '~/utils/format'
import { useHomeFlashDeals } from '~/composables/useHomeFlashDeals'
import { useFlashSale } from '~/composables/useFlashSale'
import FlashSaleProgress from '~/components/promotions/FlashSaleProgress.vue'
import HomeFlashSpotlight from './HomeFlashSpotlight.vue'

const props = withDefaults(
  defineProps<{
    products?: Product[]
    loading?: boolean
    /** Waktu berakhir promo resmi dari database/campaign; null mencegah urgensi palsu. */
    promoEndsAt?: string | Date | null
  }>(),
  { products: undefined, loading: undefined, promoEndsAt: null },
)

const { campaign, isCampaignActive, getDealForProduct } = useFlashSale()
const dbPromoEndsAt = computed(() =>
  isCampaignActive.value ? (campaign.value?.ends_at ?? null) : null,
)

const {
  countdownData,
  isLoading,
  displayProducts,
  getProductBadge,
  failedDealImages,
  onImageError,
  flashSectionRef,
  activeDealIndex,
  setActiveDeal,
  spotlightProduct,
} = useHomeFlashDeals(props, dbPromoEndsAt)

const rowCls = (idx: number, active: string, idle: string) =>
  activeDealIndex.value === idx ? active : idle
</script>

<template>
  <section
    ref="flashSectionRef"
    class="relative w-full overflow-hidden rounded-[28px] bg-brand-obsidian p-5 sm:p-6 lg:p-7 text-white shadow-shop-card-hover"
  >
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch">
      <HomeFlashSpotlight
        :countdown-data="countdownData"
        :is-loading="isLoading"
        :spotlight-product="spotlightProduct"
        :spotlight-badge="spotlightProduct ? getProductBadge(spotlightProduct) : ''"
        :image-failed="Boolean(spotlightProduct && failedDealImages[spotlightProduct.id])"
      />

      <!-- Right Interactive Product Selector Feed -->
      <div class="lg:col-span-7 flex flex-col justify-center">
        <div v-if="isLoading" data-testid="flash-deals-skeleton" class="space-y-2.5 animate-pulse">
          <div v-for="i in 4" :key="i" class="rounded-[20px] border-0 bg-white/10 p-3 h-[88px]" />
        </div>

        <div
          v-else-if="displayProducts.length === 0"
          data-testid="flash-deals-empty"
          class="flex flex-col items-center justify-center py-12 text-center rounded-[22px] border-0 bg-white/[0.06] px-4"
        >
          <div
            class="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-brand-accent"
          >
            <i class="pi pi-bolt text-xl" aria-hidden="true" />
          </div>
          <h3 class="m-0 font-display text-lg font-bold text-white">
            Penawaran Spesial Segera Hadir
          </h3>
          <p class="m-0 mt-1 max-w-md text-xs text-white/70 sm:text-sm">
            Saat ini penawaran terbatas sedang dipersiapkan. Pantau terus halaman ini untuk alokasi
            produk pilihan berikutnya.
          </p>
          <UiButton
            to="/katalog"
            variant="accent"
            size="sm"
            icon="pi-arrow-right"
            icon-pos="right"
            class="mt-4"
          >
            Jelajahi Semua Produk
          </UiButton>
        </div>

        <div v-else data-testid="flash-deals-grid" class="space-y-2.5">
          <div
            v-for="(product, idx) in displayProducts"
            :key="product.id"
            data-testid="flash-deal-card"
            class="group rounded-[20px] border-0 p-2.5 sm:p-3.5 flex items-center gap-3 sm:gap-3.5 transition-[background-color,box-shadow,transform] duration-200"
            :class="
              rowCls(
                idx,
                'bg-brand-canvas text-brand-ink shadow-shop-card-hover [@media(hover:hover)_and_(pointer:fine)]:lg:-translate-x-1 motion-reduce:lg:translate-x-0',
                'bg-white/[0.06] hover:bg-white/[0.11] text-white',
              )
            "
            @mouseenter="setActiveDeal(idx)"
            @focusin="setActiveDeal(idx)"
          >
            <div
              class="relative w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-[13px] shrink-0 overflow-hidden border-0"
              :class="rowCls(idx, 'bg-brand-canvas-soft', 'bg-white/[0.08]')"
            >
              <img
                v-if="product.image_url && !failedDealImages[product.id]"
                :src="product.image_url"
                :alt="product.name"
                :data-product-id="product.id"
                width="160"
                height="160"
                decoding="async"
                class="h-full w-full object-cover hover-media-zoom"
                loading="lazy"
                @error="onImageError(product.id)"
              />
              <div
                v-else
                class="flex h-full w-full items-center justify-center"
                :class="rowCls(idx, 'text-brand-muted', 'text-white/30')"
              >
                <i class="pi pi-image text-lg opacity-40" aria-hidden="true" />
              </div>
            </div>

            <div
              class="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4"
            >
              <div class="min-w-0 space-y-1 flex-1">
                <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span
                    data-testid="deal-badge"
                    class="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] badge-gloss whitespace-nowrap"
                    :class="
                      rowCls(
                        idx,
                        'bg-brand-accent-tint text-brand-accent-text',
                        'bg-white/15 text-white/90',
                      )
                    "
                  >
                    {{ getProductBadge(product) }}
                  </span>
                  <div
                    v-if="product.rating && Number(product.rating) > 0"
                    class="flex items-center gap-1 text-[11px] tabular-nums"
                    :class="rowCls(idx, 'text-brand-muted', 'text-white/70')"
                  >
                    <i class="pi pi-star-fill text-[10px] text-brand-warning" aria-hidden="true" />
                    <span class="font-bold" :class="rowCls(idx, 'text-brand-ink', 'text-white')">
                      {{ Number(product.rating).toFixed(1) }}
                    </span>
                    <span v-if="product.review_count">({{ product.review_count }})</span>
                    <span v-else-if="product.sold_count">· {{ product.sold_count }} terjual</span>
                  </div>
                  <div v-else class="flex items-center gap-1 text-[11px]">
                    <span
                      v-if="product.stock > 0"
                      class="flex items-center gap-1 font-medium"
                      :class="rowCls(idx, 'text-brand-success-text', 'text-emerald-400')"
                    >
                      <i class="pi pi-check-circle text-[10px]" aria-hidden="true" />
                      Stok Tersedia
                    </span>
                    <span
                      v-else
                      class="font-medium"
                      :class="rowCls(idx, 'text-brand-danger-text', 'text-rose-400')"
                    >
                      Stok Habis
                    </span>
                  </div>
                </div>

                <h3
                  class="m-0 font-display text-sm sm:text-[15px] font-bold line-clamp-1"
                  :class="rowCls(idx, 'text-brand-ink', 'text-white')"
                  :title="product.name"
                >
                  {{ product.name }}
                </h3>

                <div class="flex flex-wrap items-baseline gap-2 pt-0.5">
                  <template v-if="getDealForProduct(product.id)">
                    <span
                      data-testid="deal-price"
                      class="font-display text-base font-extrabold tabular-nums"
                      :class="rowCls(idx, 'text-brand-danger', 'text-rose-400')"
                    >
                      {{ formatRupiah(getDealForProduct(product.id)!.promo_price_cents / 100) }}
                    </span>
                    <span
                      class="text-xs line-through tabular-nums"
                      :class="rowCls(idx, 'text-brand-muted', 'text-white/60')"
                    >
                      {{ formatRupiah(product.price) }}
                    </span>
                    <UiBadge
                      :label="`-${getDealForProduct(product.id)!.discount_percentage}%`"
                      variant="solid-danger"
                    />
                  </template>
                  <span
                    v-else
                    data-testid="deal-price"
                    class="font-display text-base font-bold tabular-nums"
                    :class="rowCls(idx, 'text-brand-ink', 'text-white')"
                  >
                    {{ formatRupiah(product.price) }}
                  </span>
                </div>

                <div v-if="getDealForProduct(product.id)" class="pt-1">
                  <FlashSaleProgress
                    :claimed="getDealForProduct(product.id)!.claimed"
                    :quota="getDealForProduct(product.id)!.quota"
                    :theme="activeDealIndex === idx ? 'light' : 'dark'"
                  />
                </div>
              </div>

              <div class="shrink-0">
                <UiButton
                  :to="`/product/${product.slug || product.id}`"
                  data-testid="deal-link"
                  :variant="activeDealIndex === idx ? 'primary' : 'outline'"
                  size="sm"
                  :class="
                    rowCls(
                      idx,
                      '',
                      'btn-gloss-glass !bg-white/15 !text-white !border-0 hover:!bg-white/25',
                    )
                  "
                >
                  Lihat Produk
                </UiButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
