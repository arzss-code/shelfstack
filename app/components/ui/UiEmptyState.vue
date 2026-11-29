<script setup lang="ts">
import { computed } from 'vue'

export type EmptyMascotVariant = 'empty-bag' | 'empty-search' | 'not-found' | 'error-offline'

const MASCOT_ASSETS: Record<EmptyMascotVariant, { src: string; alt: string }> = {
  'empty-bag': {
    src: '/images/mascots/mascot-empty-bag.jpg',
    alt: 'Ilustrasi maskot ShelfStack dengan tas belanja kosong',
  },
  'empty-search': {
    src: '/images/mascots/mascot-empty-search.jpg',
    alt: 'Ilustrasi maskot ShelfStack mencari produk dengan kaca pembesar',
  },
  'not-found': {
    src: '/images/mascots/mascot-not-found.jpg',
    alt: 'Ilustrasi maskot ShelfStack mencari halaman atau paket yang tidak ditemukan',
  },
  'error-offline': {
    src: '/images/mascots/mascot-error-offline.jpg',
    alt: 'Ilustrasi maskot ShelfStack memperbaiki koneksi yang terputus',
  },
}

const props = withDefaults(
  defineProps<{
    icon?: string
    mascot?: EmptyMascotVariant
    title: string
    description?: string
    /** Aksi pemulihan utama, misal "Tampilkan semua" atau "Coba lagi". */
    actionLabel?: string
    /** Aksi sekunder opsional. */
    secondaryActionLabel?: string
    /** Mode ringkas untuk drawer atau panel sempit. */
    compact?: boolean
  }>(),
  {
    icon: 'pi-inbox',
    mascot: undefined,
    description: '',
    actionLabel: '',
    secondaryActionLabel: '',
    compact: false,
  },
)

const emit = defineEmits<{
  action: []
  secondaryAction: []
}>()

const mascotMeta = computed(() => (props.mascot ? MASCOT_ASSETS[props.mascot] : null))
</script>

<template>
  <div
    class="ui-empty-state flex flex-col items-center justify-center rounded-[24px] bg-brand-canvas-soft/80 text-center ring-1 ring-inset ring-brand-hairsoft"
    :class="compact ? 'px-5 py-8' : 'px-6 py-12 sm:px-10 sm:py-14'"
  >
    <div
      v-if="mascotMeta"
      class="ui-empty-mascot mb-5 overflow-hidden rounded-[22px] bg-[#F4F6FA] shadow-shop-sm ring-1 ring-inset ring-black/[0.06] dark:ring-white/[0.12]"
      :class="compact ? 'h-24 w-24' : 'h-28 w-28 sm:h-32 sm:w-32'"
    >
      <img
        :src="mascotMeta.src"
        :alt="mascotMeta.alt"
        width="144"
        height="144"
        loading="lazy"
        decoding="async"
        class="h-full w-full object-cover"
      />
    </div>

    <span
      v-else
      class="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-canvas shadow-shop-sm"
    >
      <i :class="['pi', icon, 'text-xl text-brand-faint']" aria-hidden="true" />
    </span>

    <h3
      class="m-0 max-w-md font-display font-bold tracking-[-0.02em] text-brand-ink"
      :class="compact ? 'text-base' : 'text-lg sm:text-xl'"
    >
      {{ title }}
    </h3>
    <p
      v-if="description"
      class="m-0 mt-2 max-w-md text-xs leading-relaxed text-brand-muted sm:text-sm"
    >
      {{ description }}
    </p>

    <div
      v-if="actionLabel || secondaryActionLabel || $slots.actions"
      class="mt-6 flex flex-wrap items-center justify-center gap-2.5"
    >
      <slot name="actions">
        <UiButton
          v-if="actionLabel"
          variant="primary"
          size="md"
          class="min-h-[44px]"
          @click="emit('action')"
        >
          {{ actionLabel }}
        </UiButton>
        <UiButton
          v-if="secondaryActionLabel"
          variant="outline"
          size="md"
          class="min-h-[44px]"
          @click="emit('secondaryAction')"
        >
          {{ secondaryActionLabel }}
        </UiButton>
      </slot>
    </div>
  </div>
</template>

<style scoped>
.ui-empty-mascot {
  animation: ui-mascot-enter 280ms var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1)) both;
}

@keyframes ui-mascot-enter {
  from {
    opacity: 0;
    transform: translateY(6px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui-empty-mascot {
    animation: none;
  }
}
</style>
