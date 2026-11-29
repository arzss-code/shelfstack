<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import { useRevealOnScroll } from '~/composables/useRevealOnScroll'

interface FeatureStep {
  code: string
  title: string
  description: string
}

const steps: FeatureStep[] = [
  {
    code: '01',
    title: 'Kurasi Kualitas Terpilih',
    description:
      'Tiap keyboard, ketel seduh, dan kursi kerja melewati pemeriksaan fungsi tombol, kestabilan rangka, serta kelengkapan isi boks sebelum masuk inventaris.',
  },
  {
    code: '02',
    title: 'Transaksi Aman & Terlindungi',
    description:
      'Pembayaran VA, QRIS, dan kartu diproses lewat webhook Midtrans yang langsung mengunci alokasi stok selama proses checkout berlangsung.',
  },
  {
    code: '03',
    title: 'Pengiriman Cepat & Lacak Realtime',
    description:
      'Pesanan dikemas berlapis dari hub pusat Semarang lengkap dengan nomor resi dan linimasa status pengiriman yang bisa dipantau kapan saja.',
  },
]

const qcChecklist = ['Uji Fungsi Switch', 'Cek Kestabilan Rangka', 'Kelengkapan Boks Resmi']
const paymentChannels = ['Virtual Account', 'QRIS', 'Kartu Kredit/Debit']
const reservationFlow = [
  { step: '1. Checkout Dibuat', status: 'Validasi Harga Server' },
  { step: '2. Stok Dikunci', status: 'Alokasi Atomik Aktif' },
  { step: '3. Webhook Midtrans', status: 'Konfirmasi Otomatis' },
]
const shippingMilestones = [
  { title: 'Dikemas Berlapis', detail: 'Bantalan pelindung dan segel inspeksi gudang' },
  { title: 'Serah Terima Kurir', detail: 'Nomor resi tercatat otomatis di pesanan' },
  { title: 'Lacak Status Realtime', detail: 'Linimasa pengiriman terpantau kapan saja' },
]

const activeStep = shallowRef(0)
const sectionRef = ref<HTMLElement | null>(null)
useRevealOnScroll(sectionRef)

const selectStep = (idx: number) => {
  activeStep.value = idx
}
</script>

<template>
  <section ref="sectionRef" class="w-full">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start lg:items-center">
      <!-- Left Column: Editorial Heading + Interactive 01/02/03 Stepper -->
      <div class="lg:col-span-6 space-y-4 sm:space-y-5">
        <div class="space-y-2">
          <h2
            class="font-display m-0 text-xl sm:text-2xl lg:text-[1.75rem] font-bold tracking-tight text-brand-ink"
          >
            Kenapa ShelfStack
          </h2>
          <p class="font-body m-0 text-xs sm:text-sm leading-relaxed text-brand-muted max-w-md">
            Setiap unit kami periksa kelengkapan dan fisiknya sebelum masuk etalase, jadi Anda tidak
            menebak mutu barang hanya dari foto.
          </p>
        </div>

        <div data-reveal class="space-y-2.5">
          <button
            v-for="(item, idx) in steps"
            :key="item.code"
            type="button"
            class="step-trigger group w-full text-left rounded-[20px] p-3.5 sm:p-4 border-0 cursor-pointer flex items-start gap-3.5 transition-[background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
            :class="
              activeStep === idx
                ? 'bg-brand-canvas dark:bg-brand-canvas-soft shadow-shop-card surface-shop-tile [@media(hover:hover)_and_(pointer:fine)]:-translate-y-0.5 motion-reduce:translate-y-0'
                : 'bg-brand-canvas-soft/85 dark:bg-brand-canvas-soft/55 hover:bg-brand-canvas dark:hover:bg-brand-canvas-soft shadow-whisper hover:shadow-shop-sm [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 motion-reduce:hover:translate-y-0'
            "
            :aria-pressed="activeStep === idx"
            @mouseenter="selectStep(idx)"
            @focus="selectStep(idx)"
            @click="selectStep(idx)"
          >
            <span
              class="rounded-full px-2.5 py-0.5 font-display text-[11px] font-bold tracking-wider tabular-nums shrink-0 mt-0.5 transition-colors duration-200"
              :class="
                activeStep === idx
                  ? 'bg-brand-accent text-white badge-gloss'
                  : 'bg-brand-field text-brand-muted group-hover:text-brand-ink'
              "
            >
              {{ item.code }}
            </span>
            <div class="space-y-1 min-w-0">
              <h3
                class="font-display m-0 text-base sm:text-lg font-bold transition-colors duration-200"
                :class="activeStep === idx ? 'text-brand-ink' : 'text-brand-ink/85'"
              >
                {{ item.title }}
              </h3>
              <p
                class="font-body m-0 text-xs sm:text-sm leading-relaxed transition-colors duration-200"
                :class="activeStep === idx ? 'text-brand-muted' : 'text-brand-muted/85'"
              >
                {{ item.description }}
              </p>
            </div>
          </button>
        </div>
      </div>

      <!-- Right Column: Interactive Visual Craft Stage -->
      <div
        data-reveal
        class="lg:col-span-6 rounded-[24px] border-0 bg-brand-canvas-soft/90 dark:bg-brand-canvas-soft surface-shop-tile p-4 sm:p-5 shadow-shop-card"
      >
        <Transition name="stage-fade" mode="out-in">
          <!-- Stage 0: Studio QC Showcase -->
          <div v-if="activeStep === 0" key="stage-qc" class="space-y-4">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-muted">
                01 · Inspeksi Gudang Pusat
              </span>
              <span
                class="rounded-full bg-brand-accent-tint text-brand-accent-text badge-gloss px-3 py-1 text-[11px] font-semibold"
              >
                QC Fisik Mandiri
              </span>
            </div>
            <div
              class="group aspect-[16/10] w-full overflow-hidden rounded-[20px] border-0 shadow-shop-sm bg-brand-canvas"
            >
              <img
                src="/images/products/keyboard-75-black.jpg"
                alt="Unit keyboard mekanikal hasil kurasi inspeksi ShelfStack"
                width="640"
                height="400"
                loading="lazy"
                decoding="async"
                class="h-full w-full object-cover hover-media-zoom"
              />
            </div>
            <div class="flex flex-wrap gap-2">
              <span
                v-for="tag in qcChecklist"
                :key="tag"
                class="inline-flex items-center gap-1.5 rounded-full border-0 bg-brand-canvas dark:bg-brand-field badge-gloss shadow-shop-sm px-3 py-1.5 text-xs font-medium text-brand-ink"
              >
                <i class="pi pi-check text-[10px] text-brand-success" aria-hidden="true" />
                <span>{{ tag }}</span>
              </span>
            </div>
          </div>

          <!-- Stage 1: Midtrans Webhook Stock Lock Schematic -->
          <div v-else-if="activeStep === 1" key="stage-midtrans" class="space-y-4">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-muted">
                02 · Sistem Pembayaran Terverifikasi
              </span>
              <span
                class="rounded-full bg-brand-success-tint text-brand-success-text badge-gloss px-3 py-1 text-[11px] font-semibold"
              >
                Alokasi Stok Terkunci
              </span>
            </div>
            <div
              class="rounded-[22px] border-0 bg-brand-canvas dark:bg-brand-field p-4 sm:p-5 shadow-shop-sm space-y-4"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-display text-sm sm:text-base font-bold text-brand-ink"
                  >Midtrans Webhook</span
                >
                <span class="text-xs font-medium text-brand-muted">VA · QRIS · Kartu</span>
              </div>
              <div class="flex flex-wrap gap-2">
                <span
                  v-for="channel in paymentChannels"
                  :key="channel"
                  class="rounded-full border-0 bg-brand-canvas-soft dark:bg-brand-canvas badge-gloss shadow-whisper px-3 py-1 text-xs font-semibold text-brand-ink"
                >
                  {{ channel }}
                </span>
              </div>
              <div class="space-y-2.5 pt-1">
                <div
                  v-for="row in reservationFlow"
                  :key="row.step"
                  class="flex items-center justify-between gap-3 rounded-[14px] border-0 bg-brand-canvas-soft/90 dark:bg-brand-canvas px-4 py-2.5 text-xs shadow-whisper"
                >
                  <span class="font-semibold text-brand-ink">{{ row.step }}</span>
                  <span class="font-semibold text-brand-accent">{{ row.status }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Stage 2: Hub Semarang Packing & Realtime Tracking -->
          <div v-else key="stage-shipping" class="space-y-4">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-muted">
                03 · Logistik Terlacak
              </span>
              <span
                class="rounded-full bg-brand-canvas dark:bg-brand-field badge-gloss shadow-shop-sm px-3 py-1 text-[11px] font-semibold text-brand-ink"
              >
                Hub Pusat Semarang
              </span>
            </div>
            <div
              class="rounded-[22px] border-0 bg-brand-canvas dark:bg-brand-field p-4 sm:p-5 shadow-shop-sm space-y-3"
            >
              <div
                v-for="(milestone, mIdx) in shippingMilestones"
                :key="milestone.title"
                class="flex items-start gap-3 rounded-[14px] border-0 bg-brand-canvas-soft/90 dark:bg-brand-canvas p-3.5 shadow-whisper"
              >
                <span
                  class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full badge-gloss text-[11px] font-bold tabular-nums"
                  :class="
                    mIdx === 2 ? 'bg-brand-accent text-white' : 'bg-brand-ink text-brand-onink'
                  "
                >
                  {{ mIdx + 1 }}
                </span>
                <div class="min-w-0">
                  <p class="m-0 font-display text-xs sm:text-sm font-bold text-brand-ink">
                    {{ milestone.title }}
                  </p>
                  <p class="m-0 mt-0.5 text-xs text-brand-muted">
                    {{ milestone.detail }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </div>
  </section>
</template>

<style scoped>
.step-trigger:active {
  transform: none;
}
</style>
