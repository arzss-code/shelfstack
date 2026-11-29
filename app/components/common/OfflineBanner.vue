<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

const props = withDefaults(
  defineProps<{
    forceOffline?: boolean
  }>(),
  {
    forceOffline: false,
  },
)

const isOnline = ref(typeof navigator !== 'undefined' ? navigator.onLine : true)

const updateOnlineStatus = () => {
  if (typeof navigator !== 'undefined') {
    isOnline.value = navigator.onLine
  }
}

onMounted(() => {
  updateOnlineStatus()
  window.addEventListener('online', updateOnlineStatus)
  window.addEventListener('offline', updateOnlineStatus)
})

onUnmounted(() => {
  window.removeEventListener('online', updateOnlineStatus)
  window.removeEventListener('offline', updateOnlineStatus)
})

const showBanner = computed(() => props.forceOffline || !isOnline.value)

const retryConnection = () => {
  updateOnlineStatus()
  if (isOnline.value && typeof window !== 'undefined') {
    window.location.reload()
  }
}
</script>

<template>
  <Transition
    enter-active-class="transition duration-250 ease-[cubic-bezier(0.23,1,0.32,1)]"
    enter-from-class="-translate-y-full opacity-0"
    enter-to-class="translate-y-0 opacity-100"
    leave-active-class="transition duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
    leave-from-class="translate-y-0 opacity-100"
    leave-to-class="-translate-y-full opacity-0"
  >
    <div
      v-if="showBanner"
      class="bg-brand-warning-tint text-brand-warning-text px-4 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 shadow-shop-sm fixed top-0 left-0 right-0 z-50 border-b border-brand-warning-edge"
      role="alert"
      data-testid="offline-banner"
    >
      <div class="flex items-center gap-2 min-w-0">
        <i class="pi pi-wifi shrink-0" aria-hidden="true" />
        <span class="truncate">
          Koneksi internet terputus. Kamu sedang melihat konten yang tersimpan di perangkat.
        </span>
      </div>

      <UiButton
        variant="primary"
        size="xs"
        icon="pi-refresh"
        class="shrink-0 min-h-[36px]"
        @click="retryConnection"
      >
        Hubungkan Ulang
      </UiButton>
    </div>
  </Transition>
</template>
