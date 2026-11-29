<script setup lang="ts">
import { computed } from 'vue'
import {
  type ShippingService,
  shippingRateOptions,
  calculateShippingFee,
  supportedCouriers,
} from '~~/shared/schemas/shipping'
import { calculateDeliveryEta } from '~~/shared/utils/shipping-eta'
import { formatRupiah } from '~/utils/format'

const props = withDefaults(
  defineProps<{
    modelValue: ShippingService
    selectedCourier?: string | null
    subtotalCents: number
    disabled?: boolean
    destinationCity?: string | null
    destinationProvince?: string | null
  }>(),
  {
    selectedCourier: null,
    disabled: false,
    destinationCity: null,
    destinationProvince: null,
  },
)

const emit = defineEmits<{
  'update:modelValue': [service: ShippingService]
  'update:selectedCourier': [courier: string | null]
}>()

const serviceKeys: ShippingService[] = ['reguler', 'express', 'instant', 'cargo']

const servicesWithPricing = computed(() => {
  const destination =
    props.destinationCity || props.destinationProvince
      ? { city: props.destinationCity, province: props.destinationProvince }
      : null

  return serviceKeys.map((key) => {
    const opt = shippingRateOptions[key]
    const calc = calculateShippingFee(key, props.subtotalCents, destination)
    const dynamicEta = calculateDeliveryEta(key)
    const isAvailable = calc.isAvailable !== false
    return {
      key,
      name: key === 'express' ? 'Kilat / Next Day' : opt.name,
      description: isAvailable
        ? opt.description
        : 'Layanan tidak tersedia untuk wilayah tujuan ini',
      eta: calc.etd || opt.eta,
      dynamicEta,
      feeCents: calc.feeCents,
      isFree: calc.isFree,
      isAvailable,
      formattedPrice: !isAvailable
        ? 'Tidak Tersedia'
        : calc.isFree
          ? 'Gratis'
          : formatRupiah(calc.feeCents / 100),
    }
  })
})

const selectService = (service: ShippingService) => {
  if (props.disabled) return
  const item = servicesWithPricing.value.find((s) => s.key === service)
  if (item && !item.isAvailable) return
  emit('update:modelValue', service)
}

watch(
  () => servicesWithPricing.value,
  (pricing) => {
    const current = pricing.find((p) => p.key === props.modelValue)
    if (current && !current.isAvailable) {
      emit('update:modelValue', 'reguler')
    }
  },
)

const selectCourier = (courierCode: string | null) => {
  if (props.disabled) return
  emit('update:selectedCourier', courierCode)
}

const handleKeydown = (event: KeyboardEvent, currentIndex: number) => {
  if (props.disabled) return
  let nextIndex = currentIndex
  if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
    event.preventDefault()
    nextIndex = (currentIndex + 1) % serviceKeys.length
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
    event.preventDefault()
    nextIndex = (currentIndex - 1 + serviceKeys.length) % serviceKeys.length
  } else if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault()
    const activeService = serviceKeys[currentIndex]
    if (activeService) {
      selectService(activeService)
    }
    return
  }
  const nextService = serviceKeys[nextIndex]
  if (nextService) {
    selectService(nextService)
  }
}
</script>

<template>
  <UiCard class="space-y-5" :class="{ 'opacity-60 pointer-events-none': disabled }">
    <!-- Header -->
    <div class="flex items-center justify-between pb-3 border-b border-brand-hairsoft">
      <div class="flex items-center gap-2">
        <i class="pi pi-truck text-brand-ink text-base" />
        <h2 class="font-display text-base font-bold text-brand-ink m-0">Metode Pengiriman</h2>
      </div>
      <span class="text-[11px] text-brand-muted">Estimasi &amp; Mitra Logistik</span>
    </div>

    <!-- Unified Delivery Options Inset Panel (Gallery Modernist Grouped List) -->
    <div
      role="radiogroup"
      aria-label="Pilihan Layanan Pengiriman"
      class="rounded-xl border border-brand-hair bg-brand-canvas divide-y divide-brand-hairsoft overflow-hidden shadow-xs"
    >
      <div
        v-for="(svc, index) in servicesWithPricing"
        :key="svc.key"
        role="radio"
        :aria-checked="modelValue === svc.key"
        :tabindex="modelValue === svc.key ? 0 : -1"
        :data-testid="`shipping-option-${svc.key}`"
        class="relative flex items-center justify-between p-4 cursor-pointer select-none transition-colors duration-150 group text-left focus-visible:outline focus-visible:outline-[1.5px] focus-visible:outline-brand-ink focus-visible:outline-offset-[-2px]"
        :class="[
          !svc.isAvailable
            ? 'opacity-40 cursor-not-allowed bg-brand-canvas-soft/20'
            : modelValue === svc.key
              ? 'bg-brand-canvas-soft/50'
              : 'bg-brand-canvas hover:bg-brand-canvas-soft/30',
        ]"
        @click="selectService(svc.key)"
        @keydown="handleKeydown($event, index)"
      >
        <!-- Active Left Indicator Bar -->
        <div
          v-if="modelValue === svc.key"
          class="absolute left-0 top-0 bottom-0 w-1 bg-brand-ink"
        />

        <!-- Radio & Service Info -->
        <div class="flex items-center gap-3.5 min-w-0 pr-4">
          <!-- Tactile Radio Button Indicator -->
          <div
            class="w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-[border-color,background-color] duration-150"
            :class="[
              modelValue === svc.key
                ? 'border-2 border-brand-ink bg-brand-canvas'
                : 'border border-brand-hair bg-brand-canvas group-hover:border-brand-ink/50',
            ]"
          >
            <div v-if="modelValue === svc.key" class="w-2 h-2 rounded-full bg-brand-ink" />
          </div>

          <!-- Titles & ETD -->
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-display font-bold text-sm text-brand-ink">
                {{ svc.name }}
              </span>
              <span
                class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium transition-colors"
                :class="[
                  modelValue === svc.key
                    ? 'bg-brand-canvas border border-brand-hair text-brand-ink font-semibold'
                    : 'bg-brand-canvas-soft text-brand-muted',
                ]"
              >
                {{ svc.eta }}
              </span>
              <span
                data-testid="dynamic-eta-badge"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-brand-canvas-soft text-brand-ink border border-brand-hairsoft"
              >
                <i class="pi pi-calendar text-[10px] text-brand-muted" />
                {{ svc.dynamicEta.badgeText }}
              </span>
            </div>
            <p class="text-xs text-brand-muted m-0 mt-0.5 leading-normal">
              {{ svc.description }}
            </p>
          </div>
        </div>

        <!-- Price or Free Shipping Badge -->
        <div class="shrink-0 text-right">
          <template v-if="!svc.isAvailable">
            <span class="text-xs font-semibold text-brand-muted">Tidak Tersedia</span>
          </template>
          <template v-else-if="svc.isFree">
            <UiBadge label="Bebas Ongkir" variant="success" class="text-xs font-semibold" />
          </template>
          <template v-else>
            <span class="font-display font-bold text-sm text-brand-ink tabular-nums">
              {{ svc.formattedPrice }}
            </span>
          </template>
        </div>
      </div>
    </div>

    <!-- Preferred Courier Pills -->
    <div class="pt-3 border-t border-brand-hairsoft space-y-2.5">
      <div class="flex items-center justify-between">
        <label class="block text-xs font-semibold text-brand-ink">Preferensi Mitra Kurir</label>
        <span class="text-[11px] text-brand-muted">Opsional</span>
      </div>

      <div class="flex flex-wrap gap-1.5 pt-0.5" role="group" aria-label="Preferensi Kurir">
        <button
          type="button"
          data-testid="courier-chip-auto"
          class="px-3 py-1.5 text-xs rounded-full border transition-all cursor-pointer flex items-center gap-1.5"
          :class="[
            selectedCourier === null || selectedCourier === ''
              ? 'border-brand-ink bg-brand-ink text-brand-onink font-medium shadow-2xs'
              : 'border-brand-hair hover:border-brand-ink/40 text-brand-muted bg-brand-canvas',
          ]"
          :disabled="disabled"
          @click="selectCourier(null)"
        >
          <i
            v-if="selectedCourier === null || selectedCourier === ''"
            class="pi pi-check text-[10px]"
          />
          Rekomendasi ShelfStack (Otomatis)
        </button>
        <button
          v-for="c in supportedCouriers"
          :key="c.code"
          type="button"
          :data-testid="`courier-chip-${c.code}`"
          class="px-3 py-1.5 text-xs rounded-full border transition-all cursor-pointer flex items-center gap-1.5"
          :class="[
            selectedCourier === c.code
              ? 'border-brand-ink bg-brand-ink text-brand-onink font-medium shadow-2xs'
              : 'border-brand-hair hover:border-brand-ink/40 text-brand-muted bg-brand-canvas',
          ]"
          :disabled="disabled"
          @click="selectCourier(c.code)"
        >
          <i v-if="selectedCourier === c.code" class="pi pi-check text-[10px]" />
          {{ c.name.replace(' Express', '').replace(' Ekspres', '') }}
        </button>
      </div>
    </div>
  </UiCard>
</template>
