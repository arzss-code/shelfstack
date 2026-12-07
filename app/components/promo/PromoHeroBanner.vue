<script setup lang="ts">
defineProps<{
  modelValue: string
}>()

defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <header
    class="relative overflow-hidden rounded-[28px] bg-brand-obsidian text-white p-6 sm:p-8 lg:p-10 shadow-floating"
  >
    <div
      class="pointer-events-none absolute -top-28 -right-20 h-72 w-72 rounded-full bg-brand-accent/20"
      aria-hidden="true"
    />

    <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
      <div class="space-y-2.5 max-w-xl">
        <h1 class="m-0 font-display text-2xl sm:text-3xl font-bold text-white tracking-[-0.03em]">
          Voucher &amp; Promo Belanja
        </h1>
        <p class="m-0 text-xs sm:text-sm text-white/75 leading-relaxed">
          Klaim voucher diskon dan nikmati potongan harga langsung saat checkout pesanan di
          ShelfStack.
        </p>
      </div>

      <!-- Search Bar -->
      <div class="w-full sm:w-80 shrink-0">
        <div class="bg-white/10 p-1 rounded-full ring-1 ring-inset ring-white/15">
          <UiInput
            :model-value="modelValue"
            size="sm"
            placeholder="Cari voucher promo..."
            left-icon="pi-search"
            @update:model-value="$emit('update:modelValue', $event)"
          />
        </div>
      </div>
    </div>
  </header>
</template>
