<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useAuth } from '~/features/auth/composables/useAuth'
import { useHydrated } from '~/composables/useHydrated'
import { HERO_SLIDES } from '~/utils/home-hero-slides'
import HomeHeroGlowCanvas from './HomeHeroGlowCanvas.vue'

const props = defineProps<{
  isSearchFocused?: boolean
  fallbackImage?: string
}>()

const { isLoggedIn } = useAuth()

const carouselRef = ref<HTMLElement | null>(null)
const activeIndex = ref(0)
const isPaused = ref(false)
const isHydrated = useHydrated()
const prefersReducedMotion = ref(false)
const SLIDE_DURATION_MS = 7000
let rotationTimer: ReturnType<typeof setInterval> | null = null

const currentSlide = computed(() => HERO_SLIDES[activeIndex.value] ?? HERO_SLIDES[0]!)
const isAutoPlaying = computed(
  () => !isPaused.value && !props.isSearchFocused && !prefersReducedMotion.value,
)

function syncSlideVideos() {
  const root = carouselRef.value
  if (!root || prefersReducedMotion.value) return
  const slidePanels = root.querySelectorAll<HTMLElement>('[data-hero-slide]')
  slidePanels.forEach((panel, idx) => {
    const video = panel.querySelector('video')
    if (!video) return
    if (idx === activeIndex.value) {
      if (video.paused) {
        if (video.currentTime > 0 && video.ended) {
          video.currentTime = 0
        }
        void video.play().catch(() => {})
      }
    } else if (!video.paused) {
      video.pause()
    }
  })
}

function goToSlide(idx: number) {
  activeIndex.value = (idx + HERO_SLIDES.length) % HERO_SLIDES.length
}

function togglePause() {
  isPaused.value = !isPaused.value
}

function startTimer() {
  stopTimer()
  if (!isAutoPlaying.value) return
  rotationTimer = setInterval(() => {
    goToSlide(activeIndex.value + 1)
  }, SLIDE_DURATION_MS)
}

function stopTimer() {
  if (rotationTimer) {
    clearInterval(rotationTimer)
    rotationTimer = null
  }
}

watch(isAutoPlaying, startTimer)
watch([activeIndex, prefersReducedMotion], syncSlideVideos, { flush: 'post' })

onMounted(() => {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    prefersReducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }
  startTimer()
  syncSlideVideos()
})

onBeforeUnmount(() => {
  stopTimer()
})
</script>

<template>
  <div class="relative isolate">
    <HomeHeroGlowCanvas
      :primary-color="currentSlide.glowLeft"
      :secondary-color="currentSlide.glowRight"
    />

    <div
      ref="carouselRef"
      role="region"
      aria-roledescription="carousel"
      aria-label="Sorotan produk pilihan ShelfStack"
      class="relative w-full min-h-[360px] sm:min-h-[410px] lg:min-h-[450px] rounded-[24px] sm:rounded-[28px] overflow-hidden bg-brand-obsidian shadow-floating border border-black/[0.06] dark:border-white/[0.05]"
    >
      <div
        v-for="(slide, idx) in HERO_SLIDES"
        :key="slide.id"
        data-hero-slide
        class="absolute inset-0 w-full h-full transition-opacity duration-300 ease-out"
        :class="activeIndex === idx ? 'opacity-100 z-[1]' : 'opacity-0 pointer-events-none z-0'"
        :aria-hidden="activeIndex !== idx"
        :inert="activeIndex !== idx"
      >
        <img
          :src="slide.poster || props.fallbackImage || '/images/products/keyboard-75-black.jpg'"
          :alt="slide.headline"
          width="1376"
          height="768"
          :fetchpriority="idx === 0 ? 'high' : 'auto'"
          decoding="async"
          class="w-full h-full object-cover object-[76%_center] sm:object-[64%_center]"
        />
        <video
          v-if="!prefersReducedMotion && slide.webmSrc"
          :autoplay="idx === 0"
          muted
          loop
          playsinline
          preload="auto"
          :poster="slide.poster"
          aria-hidden="true"
          class="absolute inset-0 w-full h-full object-cover object-[76%_center] sm:object-[64%_center] pointer-events-none"
        >
          <source :src="slide.webmSrc" type="video/webm" />
          <source v-if="slide.mp4Src" :src="slide.mp4Src" type="video/mp4" />
        </video>
        <div
          class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15 sm:bg-[linear-gradient(90deg,rgba(12,13,14,0.86)_0%,rgba(12,13,14,0.48)_32%,rgba(12,13,14,0)_46%)]"
          aria-hidden="true"
        />
      </div>

      <!-- Foreground Editorial Overlay -->
      <div
        class="relative z-10 flex flex-col justify-end sm:justify-center h-full min-h-[360px] sm:min-h-[410px] lg:min-h-[450px] p-5 sm:p-8 max-w-[30rem] lg:max-w-[46%] lg:p-12"
      >
        <div :key="currentSlide.id" class="space-y-3 sm:space-y-4">
          <p
            class="hero-pop-item m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75"
          >
            {{ currentSlide.eyebrow }}
          </p>

          <h1
            v-if="activeIndex === 0"
            class="font-display text-2xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-[1.15] text-balance m-0"
          >
            <span class="hero-roll-mask">
              <span class="hero-roll-item">{{ currentSlide.headline }}</span>
            </span>
          </h1>
          <h2
            v-else
            class="font-display text-2xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-[1.15] text-balance m-0"
          >
            <span class="hero-roll-mask">
              <span class="hero-roll-item">{{ currentSlide.headline }}</span>
            </span>
          </h2>

          <p class="hero-pop-item font-body text-xs sm:text-sm text-white/85 max-w-md m-0">
            {{ currentSlide.subcopy }}
          </p>

          <div class="hero-pop-item flex flex-wrap items-center gap-2.5 pt-1 pb-10 sm:pb-8">
            <NuxtLink
              :to="currentSlide.ctaTo"
              class="btn-tactile rounded-full bg-white text-[#141414] hover:bg-brand-field font-bold text-xs sm:text-sm px-5 sm:px-6 py-2.5 min-h-[44px] inline-flex items-center gap-2 no-underline shadow-shop-sm transition-colors"
            >
              <span>{{ currentSlide.ctaLabel }}</span>
              <i class="pi pi-arrow-right text-[11px]" aria-hidden="true" />
            </NuxtLink>

            <NuxtLink
              :to="currentSlide.secondaryTo"
              class="btn-tactile rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/15 font-semibold text-xs sm:text-sm px-4 sm:px-5 py-2.5 min-h-[44px] inline-flex items-center no-underline transition-colors"
            >
              <span>{{ currentSlide.secondaryLabel }}</span>
            </NuxtLink>

            <NuxtLink
              v-if="!isHydrated || !isLoggedIn"
              to="/auth/login"
              class="hidden sm:inline-flex btn-tactile rounded-full text-white/80 hover:text-white font-semibold text-xs px-3 py-2 min-h-[40px] items-center no-underline transition-colors"
            >
              Masuk
            </NuxtLink>
          </div>
        </div>
      </div>

      <!-- Slide Dots + Progress Track + Pause -->
      <div class="absolute bottom-4 left-5 sm:left-8 lg:left-12 z-20 flex items-center gap-2.5">
        <div class="flex items-center gap-1.5">
          <button
            v-for="(slide, idx) in HERO_SLIDES"
            :key="slide.id"
            type="button"
            :aria-label="`Tampilkan slide ${idx + 1}: ${slide.eyebrow}`"
            :aria-pressed="activeIndex === idx"
            class="relative h-1.5 rounded-full overflow-hidden border-0 p-0 cursor-pointer transition-[width,background-color] duration-200"
            :class="activeIndex === idx ? 'w-8 bg-white/30' : 'w-2 bg-white/35 hover:bg-white/70'"
            @click="goToSlide(idx)"
          >
            <span
              v-if="activeIndex === idx"
              :key="`${slide.id}-${isAutoPlaying}`"
              class="absolute inset-0 bg-white rounded-full"
              :style="
                isAutoPlaying
                  ? `animation: progress-sweep ${SLIDE_DURATION_MS}ms linear 1 forwards`
                  : 'transform: translateX(0)'
              "
            />
          </button>

          <button
            type="button"
            :aria-label="isPaused ? 'Putar carousel hero' : 'Jeda carousel hero'"
            class="ml-1.5 w-7 h-7 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 border-0 p-0 cursor-pointer transition-colors"
            @click="togglePause"
          >
            <i
              :class="isPaused ? 'pi pi-play text-[10px]' : 'pi pi-pause text-[10px]'"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
