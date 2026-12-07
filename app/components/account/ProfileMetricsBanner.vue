<script setup lang="ts">
import type { AccountStats } from '~~/shared/schemas/profile'
import UiSkeleton from '~/components/ui/UiSkeleton.vue'

defineProps<{
  stats: AccountStats | null
  loading: boolean
}>()
</script>

<template>
  <UiCard surface="shop" :padded="false" class="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 sm:p-5">
    <div class="p-3.5 rounded-[18px] bg-brand-canvas-soft/80 ring-1 ring-inset ring-brand-hairsoft">
      <span class="text-[10px] font-bold uppercase tracking-wider text-brand-muted block">
        Status Akun
      </span>
      <span class="text-xs font-bold text-brand-success-text mt-0.5 flex items-center gap-1">
        <i class="pi pi-shield text-[10px]" />
        <span>Terverifikasi</span>
      </span>
    </div>

    <NuxtLink
      to="/orders"
      class="p-3.5 rounded-[18px] bg-brand-canvas-soft/80 ring-1 ring-inset ring-brand-hairsoft no-underline block hover:bg-brand-field transition-[background-color,transform] duration-150 active:scale-[0.96]"
    >
      <span class="text-[10px] font-bold uppercase tracking-wider text-brand-muted block">
        Total Pesanan
      </span>
      <div v-if="loading" class="mt-1">
        <UiSkeleton width="w-10" height="h-4" />
      </div>
      <span v-else class="font-display text-base font-bold text-brand-ink tabular-nums">
        {{ stats?.totalOrders ?? 0 }}
      </span>
    </NuxtLink>

    <NuxtLink
      to="/orders"
      class="p-3.5 rounded-[18px] bg-brand-canvas-soft/80 ring-1 ring-inset ring-brand-hairsoft no-underline block hover:bg-brand-field transition-[background-color,transform] duration-150 active:scale-[0.96]"
    >
      <span class="text-[10px] font-bold uppercase tracking-wider text-brand-muted block">
        Pesanan Aktif
      </span>
      <div v-if="loading" class="mt-1">
        <UiSkeleton width="w-10" height="h-4" />
      </div>
      <span v-else class="font-display text-base font-bold text-brand-accent tabular-nums">
        {{ stats?.activeOrders ?? 0 }}
      </span>
    </NuxtLink>

    <NuxtLink
      to="/account/addresses"
      class="p-3.5 rounded-[18px] bg-brand-canvas-soft/80 ring-1 ring-inset ring-brand-hairsoft no-underline block hover:bg-brand-field transition-[background-color,transform] duration-150 active:scale-[0.96]"
    >
      <span class="text-[10px] font-bold uppercase tracking-wider text-brand-muted block">
        Daftar Alamat
      </span>
      <div v-if="loading" class="mt-1">
        <UiSkeleton width="w-10" height="h-4" />
      </div>
      <span v-else class="font-display text-base font-bold text-brand-ink tabular-nums">
        {{ stats?.totalAddresses ?? 0 }} Alamat
      </span>
    </NuxtLink>
  </UiCard>
</template>
