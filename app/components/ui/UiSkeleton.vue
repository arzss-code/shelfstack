<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    /** Lebar dalam token Tailwind, misal `w-32` atau `w-full`. */
    width?: string
    /** Tinggi dalam token Tailwind, misal `h-4` atau `h-48`. */
    height?: string
    /** Bentuk geometri: `pill` untuk badge/tombol, `block` untuk baris, `media` (18px), `card` (24px). */
    shape?: 'block' | 'pill' | 'media' | 'card'
  }>(),
  { width: 'w-full', height: 'h-4', shape: 'block' },
)

const radiusClass = computed(() => {
  switch (props.shape) {
    case 'pill':
      return 'rounded-full'
    case 'media':
      return 'rounded-[18px]'
    case 'card':
      return 'rounded-[24px]'
    case 'block':
    default:
      return 'rounded-field'
  }
})
</script>

<template>
  <div
    aria-hidden="true"
    class="ui-skeleton bg-brand-hairsoft"
    :class="[width, height, radiusClass]"
  />
</template>

<style scoped>
.ui-skeleton {
  position: relative;
  overflow: hidden;
}
.ui-skeleton::after {
  content: '';
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  background-image: linear-gradient(90deg, transparent, var(--brand-canvas), transparent);
  opacity: 0.72;
  animation: ui-skeleton-sweep 1.45s cubic-bezier(0.16, 1, 0.3, 1) infinite;
}
@keyframes ui-skeleton-sweep {
  100% {
    transform: translateX(100%);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ui-skeleton::after {
    animation: none;
    opacity: 0.35;
    transform: none;
  }
}
</style>
