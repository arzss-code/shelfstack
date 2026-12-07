<script setup lang="ts">
/**
 * AuthCard: Shell container card for all authentication pages.
 * Implements a modernist split layout with an ambient showroom video/image banner
 * on the left and a compact form container on the right.
 */
import { ref } from 'vue'

withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    imageSrc?: string
    posterSrc?: string
    videoSrc?: string
    imageAlt?: string
    visualTitle?: string
    visualSubtitle?: string
  }>(),
  {
    subtitle: '',
    imageSrc: '/images/auth-showcase.jpg',
    posterSrc: '/images/auth-showcase-poster.jpg',
    videoSrc: '/videos/auth-showcase.mp4',
    imageAlt: 'Display rak dan furnitur ShelfStack',
    visualTitle: 'Furnitur dan perlengkapan kerja',
    visualSubtitle: 'Pilihan meja, kursi ergonomis, dan rak penyimpanan dengan stok siap kirim.',
  },
)

const videoError = ref(false)
</script>

<template>
  <div
    class="min-h-[calc(100dvh-148px)] flex flex-col items-center justify-center py-2.5 sm:py-4 px-3 sm:px-6"
  >
    <!-- Split Container Card -->
    <div
      class="w-full max-w-[920px] bg-brand-canvas rounded-[24px] sm:rounded-[28px] shadow-shop-card ring-1 ring-inset ring-black/[0.04] dark:ring-white/[0.06] overflow-hidden grid grid-cols-1 md:grid-cols-12"
    >
      <!-- Left Column: Ambient Showroom Video Showcase & Brand Insignia -->
      <div
        class="relative col-span-12 md:col-span-5 bg-[#12131a] text-white p-5 sm:p-6 flex flex-col justify-between overflow-hidden min-h-[210px] sm:min-h-[240px] md:min-h-[430px]"
      >
        <!-- Ambient Showroom Loop Video with Reduced-Motion & Error Poster Fallback -->
        <video
          v-if="!videoError"
          :src="videoSrc"
          :poster="posterSrc"
          autoplay
          loop
          muted
          playsinline
          preload="metadata"
          aria-hidden="true"
          class="absolute inset-0 w-full h-full object-cover object-center opacity-85 contrast-105 motion-reduce:hidden"
          @error="videoError = true"
        />
        <img
          :src="imageSrc"
          :alt="imageAlt"
          class="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-luminosity filter brightness-90 contrast-105"
          :class="videoError ? '' : 'hidden motion-reduce:block'"
        />
        <!-- Dark Neutral Gradient Scrim -->
        <div
          class="absolute inset-0 bg-gradient-to-t from-[#12131a]/90 via-[#12131a]/25 to-[#12131a]/55 pointer-events-none"
        />

        <!-- Top Content: Brand Wordmark / Emblem -->
        <div class="relative z-10 flex items-center justify-between">
          <NuxtLink to="/" class="inline-block hover:opacity-90 transition-opacity">
            <AppLogo variant="inverse" size="md" />
          </NuxtLink>
        </div>

        <!-- Bottom Content: Natural Grounded Statement -->
        <div class="relative z-10 mt-6 md:mt-auto pt-4">
          <h2
            class="font-display text-base sm:text-lg font-bold tracking-tight text-white m-0 leading-snug"
          >
            {{ visualTitle }}
          </h2>
          <p class="font-body text-xs text-white/80 m-0 mt-1 leading-relaxed max-w-xs">
            {{ visualSubtitle }}
          </p>
        </div>
      </div>

      <!-- Right Column: Compact Form & Action Container -->
      <div
        class="col-span-12 md:col-span-7 p-5 sm:p-6 lg:p-7 flex flex-col justify-center bg-brand-canvas"
      >
        <div class="w-full max-w-md mx-auto">
          <!-- Form Header -->
          <div class="mb-3.5 sm:mb-4">
            <h1
              class="font-display text-2xl sm:text-3xl font-bold tracking-tight text-brand-ink m-0"
            >
              {{ title }}
            </h1>
            <p
              v-if="subtitle"
              class="font-body text-xs sm:text-sm text-brand-muted m-0 mt-1.5 leading-relaxed"
            >
              {{ subtitle }}
            </p>
          </div>

          <!-- Main Content (Form, Stepper, Success State) -->
          <slot />

          <!-- OAuth (Google Button, Divider) -->
          <slot name="oauth" />

          <!-- Footer (Links to login/register) -->
          <slot name="footer" />
        </div>
      </div>
    </div>

    <!-- Back to Home Link below card -->
    <div class="mt-4 text-center">
      <NuxtLink
        to="/"
        class="text-xs text-brand-muted hover:text-brand-ink transition-colors inline-flex items-center gap-1.5"
      >
        <i class="pi pi-arrow-left text-[10px]" />
        <span>Kembali ke Beranda ShelfStack</span>
      </NuxtLink>
    </div>
  </div>
</template>
