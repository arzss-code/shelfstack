<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    /** Menambahkan padding default (p-5 sm:p-6) jika true */
    padded?: boolean
    /** Tampilkan interaksi hover (sedikit mengangkat shadow) */
    hoverable?: boolean
    /** Terapkan overflow-hidden jika kartu memiliki media flush di tepi */
    overflowHidden?: boolean
    /** Varian permukaan: default (table/admin border), shop (elevated 24px shadow), soft (tint halus). */
    surface?: 'default' | 'shop' | 'soft'
  }>(),
  {
    padded: true,
    hoverable: false,
    overflowHidden: false,
    surface: 'default',
  },
)

const surfaceClasses = computed(() => {
  switch (props.surface) {
    case 'shop':
      return 'bg-brand-canvas rounded-[24px] shadow-shop-card surface-shop-tile'
    case 'soft':
      return 'bg-brand-canvas-soft rounded-[24px] ring-1 ring-inset ring-brand-hairsoft'
    case 'default':
    default:
      return 'bg-brand-canvas border border-brand-hair rounded-card shadow-whisper'
  }
})
</script>

<template>
  <div
    :class="[
      'transition-[box-shadow,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]',
      surfaceClasses,
      padded ? 'p-5 sm:p-6' : '',
      hoverable ? 'hover-lift cursor-pointer' : '',
      overflowHidden ? 'overflow-hidden' : '',
    ]"
  >
    <slot />
  </div>
</template>
