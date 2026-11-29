<script setup lang="ts">
import { ref } from 'vue'
import HomeHeroSearch from './HomeHeroSearch.vue'
import HomeCategoryPills from './HomeCategoryPills.vue'
import HomeHeroCarousel from './HomeHeroCarousel.vue'

const HERO_FALLBACK_PRODUCT_IMG = '/images/products/keyboard-75-black.jpg'
const isSearchFocused = ref(false)
</script>

<template>
  <section class="w-full flex flex-col gap-5 sm:gap-6 lg:gap-8" data-testid="hero-section">
    <!-- Mobile-only Search Omnibox: desktop sudah memiliki search lengket di Navbar -->
    <HomeHeroSearch class="md:hidden" @focus-search="isSearchFocused = $event" />

    <HomeCategoryPills />

    <HomeHeroCarousel
      :is-search-focused="isSearchFocused"
      :fallback-image="HERO_FALLBACK_PRODUCT_IMG"
    />
  </section>
</template>
