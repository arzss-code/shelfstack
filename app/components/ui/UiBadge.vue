<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    label: string
    /** Resep warna status, satu ramp yang sama dipakai badge, alert, dan toast. */
    variant?: 'default' | 'success' | 'warning' | 'danger' | 'solid-danger' | 'info'
  }>(),
  { variant: 'default' },
)

const variantClasses = computed(() => {
  switch (props.variant) {
    case 'solid-danger':
      return 'bg-brand-danger text-white font-bold'
    case 'success':
      return 'bg-brand-success-tint text-brand-success-text'
    case 'warning':
      return 'bg-brand-warning-tint text-brand-warning-text'
    case 'danger':
      return 'bg-brand-danger-tint text-brand-danger-text'
    case 'info':
      return 'bg-brand-accent-tint text-brand-accent-text'
    case 'default':
    default:
      return 'bg-brand-neutral-tint text-brand-muted'
  }
})
</script>

<template>
  <span
    class="inline-flex items-center rounded-full border-0 badge-gloss px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
    :class="variantClasses"
  >
    {{ label }}
  </span>
</template>
