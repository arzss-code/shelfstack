<script setup lang="ts">
import type { Product } from '~/types/product'
import type { CountdownTime } from '~/utils/countdown'

defineProps<{
  countdownData: CountdownTime | null
  isLoading: boolean
  spotlightProduct: Product | null
  spotlightBadge: string
  imageFailed?: boolean
}>()
</script>

<template>
  <div class="lg:col-span-5 flex flex-col justify-between gap-3.5 sm:gap-4 h-full">
    <div class="space-y-2">
      <p
        :data-testid="countdownData ? undefined : 'flash-deals-curated-badge'"
        class="m-0 rounded-full bg-white/10 backdrop-blur-md px-3 py-1 badge-gloss inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/90 w-fit"
      >
        <span
          class="w-1.5 h-1.5 rounded-full shrink-0"
          :class="countdownData ? 'bg-brand-danger' : 'bg-brand-accent'"
          aria-hidden="true"
        />
        <span>{{ countdownData ? 'Flash Deals' : 'Pilihan Kurator' }}</span>
      </p>
      <h2
        class="m-0 font-display text-2xl sm:text-[1.75rem] font-bold text-white tracking-tight leading-tight"
      >
        {{ countdownData ? 'Promo Terbatas Hari Ini' : 'Sorotan Koleksi Pilihan' }}
      </h2>
      <p class="m-0 text-xs sm:text-sm leading-snug text-white/75">
        {{
          countdownData
            ? 'Potongan harga aktif dengan alokasi stok terbatas selama periode berjalan.'
            : 'Unit unggulan siap kirim yang dipilih dari stok terverifikasi di gudang pusat.'
        }}
      </p>
    </div>

    <!-- Countdown HANYA TAMPIL jika ada promoEndsAt nyata dari data backend -->
    <div
      v-if="countdownData"
      class="inline-flex items-center justify-between gap-3 rounded-[18px] border-0 bg-white/[0.08] backdrop-blur-md px-4 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
    >
      <span class="text-xs font-medium text-white/75">Berakhir dalam</span>
      <div
        data-testid="flash-deals-timer"
        class="font-display text-sm font-bold text-brand-warning tabular-nums tracking-widest"
      >
        {{ countdownData.formatted }}
      </div>
    </div>

    <!-- Live Interactive Spotlight Stage (Desktop lg+) -->
    <div
      v-if="!isLoading && spotlightProduct"
      class="hidden lg:block rounded-[22px] overflow-hidden bg-white/[0.08] backdrop-blur-md p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_28px_rgba(0,0,0,0.28)] border-0"
    >
      <Transition name="stage-fade" mode="out-in">
        <div :key="spotlightProduct.id" class="space-y-2.5">
          <div
            class="group relative aspect-[16/10] w-full overflow-hidden rounded-[15px] bg-white/[0.06] border-0"
          >
            <img
              v-if="spotlightProduct.image_url && !imageFailed"
              :src="spotlightProduct.image_url"
              :alt="spotlightProduct.name"
              width="480"
              height="300"
              decoding="async"
              class="h-full w-full object-cover hover-media-zoom"
            />
            <div v-else class="flex h-full w-full items-center justify-center text-white/30">
              <i class="pi pi-image text-2xl" aria-hidden="true" />
            </div>
          </div>
          <div class="flex items-center justify-between gap-3 px-1.5 pb-1">
            <div class="min-w-0">
              <p class="m-0 text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">
                {{ spotlightBadge }}
              </p>
              <p class="m-0 text-sm font-bold text-white truncate">
                {{ spotlightProduct.name }}
              </p>
            </div>
            <NuxtLink
              :to="`/product/${spotlightProduct.slug || spotlightProduct.id}`"
              class="shrink-0 btn-gloss-glass hover-pill-lift bg-white/15 hover:bg-white/25 text-white rounded-full px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 no-underline transition-[background-color,transform] duration-200"
            >
              <span>Detail</span>
              <i class="pi pi-arrow-right text-[10px]" aria-hidden="true" />
            </NuxtLink>
          </div>
        </div>
      </Transition>
    </div>

    <NuxtLink
      :to="countdownData ? '/promos' : '/katalog'"
      class="group/all text-xs sm:text-sm font-semibold text-white/90 hover:text-white inline-flex items-center gap-1.5 no-underline w-fit min-h-[36px]"
    >
      <span>{{ countdownData ? 'Lihat halaman promo' : 'Jelajahi semua koleksi' }}</span>
      <i
        class="pi pi-arrow-right text-[11px] [@media(hover:hover)_and_(pointer:fine)]:group-hover/all:translate-x-0.5 transition-transform duration-200"
        aria-hidden="true"
      />
    </NuxtLink>
  </div>
</template>
