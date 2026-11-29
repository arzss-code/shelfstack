<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { useAuth } from '~/features/auth/composables/useAuth'
import { useHydrated } from '~/composables/useHydrated'
import { useRevealOnScroll } from '~/composables/useRevealOnScroll'

const { isLoggedIn, isAdmin } = useAuth()
const isHydrated = useHydrated()
const clientLoggedIn = computed(() => isHydrated.value && isLoggedIn.value)
const clientAdmin = computed(() => isHydrated.value && isAdmin.value)

const sectionRef = ref<HTMLElement | null>(null)
useRevealOnScroll(sectionRef)

const isCopied = shallowRef(false)
let copyResetTimer: ReturnType<typeof setTimeout> | null = null

const copyVoucherCode = async () => {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText('WELCOME10')
    } catch {
      // Visual confirmation tetap berjalan jika clipboard permission dibatasi browser
    }
  }
  isCopied.value = true
  if (copyResetTimer) clearTimeout(copyResetTimer)
  copyResetTimer = setTimeout(() => {
    isCopied.value = false
    copyResetTimer = null
  }, 1800)
}

onBeforeUnmount(() => {
  if (copyResetTimer) {
    clearTimeout(copyResetTimer)
    copyResetTimer = null
  }
})
</script>

<template>
  <section
    ref="sectionRef"
    class="rounded-[26px] border-0 bg-brand-canvas dark:bg-brand-canvas-soft surface-shop-tile p-5 sm:p-7 lg:p-8 text-brand-ink shadow-shop-card"
  >
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
      <div data-reveal class="lg:col-span-7 space-y-3">
        <p
          class="m-0 rounded-full bg-brand-accent-tint text-brand-accent-text badge-gloss px-3 py-1 text-[11px] font-bold tracking-[0.12em] uppercase inline-flex items-center w-fit"
        >
          Penawaran Pelanggan Baru
        </p>

        <h2
          class="font-display m-0 text-xl sm:text-2xl lg:text-[1.75rem] font-bold leading-tight text-brand-ink"
        >
          Hemat 10% untuk Pesanan Pertamamu
        </h2>

        <p class="font-body m-0 text-xs sm:text-sm leading-relaxed text-brand-muted max-w-lg">
          Pakai kode WELCOME10 saat checkout pertama untuk potongan langsung dan koin belanja di
          setiap transaksi selesai.
        </p>

        <div class="pt-0.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-brand-muted">
          <span class="inline-flex items-center gap-2">
            <span
              class="w-5 h-5 rounded-full bg-brand-accent-tint text-brand-accent inline-flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <i class="pi pi-check text-[10px]" />
            </span>
            <span>Diskon 10% Pesanan Pertama</span>
          </span>
          <span class="inline-flex items-center gap-2">
            <span
              class="w-5 h-5 rounded-full bg-brand-accent-tint text-brand-accent inline-flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <i class="pi pi-check text-[10px]" />
            </span>
            <span>Bebas Ongkir min. Rp500.000</span>
          </span>
        </div>
      </div>

      <div data-reveal class="lg:col-span-5 flex flex-col gap-3 w-full lg:max-w-[430px] lg:ml-auto">
        <div
          class="rounded-[20px] border-0 bg-brand-obsidian text-white px-4 py-3 flex items-center justify-between gap-3 shadow-shop-card-hover"
        >
          <div class="min-w-0">
            <span class="block text-[10px] uppercase tracking-widest text-white/60">
              Kode Voucher
            </span>
            <strong class="font-display text-base tracking-wider text-white tabular-nums">
              WELCOME10
            </strong>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              class="btn-tactile btn-gloss-glass hover-pill-lift rounded-full border-0 bg-white/15 hover:bg-white/25 text-white px-3 py-2 text-xs font-semibold transition-[background-color,box-shadow,transform] duration-200 min-h-[36px] inline-flex items-center gap-1.5 cursor-pointer"
              :aria-label="
                isCopied ? 'Kode voucher WELCOME10 tersalin' : 'Salin kode voucher WELCOME10'
              "
              @click="copyVoucherCode"
            >
              <span
                class="relative w-3.5 h-3.5 flex items-center justify-center"
                aria-hidden="true"
              >
                <i
                  class="pi pi-copy text-[11px] icon-morph"
                  :class="
                    isCopied ? 'opacity-0 scale-[0.25] blur-[4px]' : 'opacity-100 scale-100 blur-0'
                  "
                />
                <i
                  class="pi pi-check text-[11px] text-emerald-400 absolute inset-0 flex items-center justify-center icon-morph"
                  :class="
                    isCopied ? 'opacity-100 scale-100 blur-0' : 'opacity-0 scale-[0.25] blur-[4px]'
                  "
                />
              </span>
              <span>{{ isCopied ? 'Tersalin' : 'Salin' }}</span>
            </button>
            <NuxtLink
              to="/promos"
              class="btn-tactile btn-gloss-glass hover-pill-lift rounded-full border-0 bg-white/15 hover:bg-white/25 text-white px-3.5 py-2 text-xs font-semibold no-underline transition-[background-color,box-shadow,transform] duration-200 min-h-[36px] inline-flex items-center whitespace-nowrap"
            >
              Lihat Voucher
            </NuxtLink>
          </div>
        </div>

        <NuxtLink
          v-if="!clientLoggedIn"
          to="/auth/login"
          class="w-full btn-tactile btn-gloss-accent hover-pill-lift rounded-full border-0 bg-brand-accent hover:bg-brand-accent-hover text-white px-6 py-3 text-sm font-bold no-underline transition-[background-color,box-shadow,transform] duration-200 inline-flex items-center justify-center min-h-[44px]"
        >
          Masuk
        </NuxtLink>
        <NuxtLink
          v-else-if="clientAdmin"
          to="/admin/products"
          class="w-full btn-tactile btn-gloss-accent hover-pill-lift rounded-full border-0 bg-brand-accent hover:bg-brand-accent-hover text-white px-6 py-3 text-sm font-bold no-underline transition-[background-color,box-shadow,transform] duration-200 inline-flex items-center justify-center gap-2 min-h-[44px]"
        >
          <span>Kelola Produk (Admin)</span>
          <i class="pi pi-arrow-right text-xs" aria-hidden="true" />
        </NuxtLink>
        <NuxtLink
          v-else
          to="/katalog"
          class="w-full btn-tactile btn-gloss-accent hover-pill-lift rounded-full border-0 bg-brand-accent hover:bg-brand-accent-hover text-white px-6 py-3 text-sm font-bold no-underline transition-[background-color,box-shadow,transform] duration-200 inline-flex items-center justify-center gap-2 min-h-[44px]"
        >
          <span>Jelajahi Katalog</span>
          <i class="pi pi-arrow-right text-xs" aria-hidden="true" />
        </NuxtLink>
      </div>
    </div>
  </section>
</template>
