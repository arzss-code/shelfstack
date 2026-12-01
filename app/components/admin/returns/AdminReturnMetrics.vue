<script setup lang="ts">
export interface ReturnMetricsSummary {
  requested: number
  approved: number
  item_received: number
  completed: number
}

type ReturnMetricStatus = keyof ReturnMetricsSummary

const props = withDefaults(
  defineProps<{
    metrics: ReturnMetricsSummary
    activeStatus?: string
  }>(),
  {
    activeStatus: 'all',
  },
)

const emit = defineEmits<{
  selectStatus: [status: string]
}>()

const cards: Array<{
  status: ReturnMetricStatus
  label: string
  subtitle: string
  icon: string
  valueClass: string
  iconClass: string
}> = [
  {
    status: 'requested',
    label: 'Menunggu Review',
    subtitle: 'Tiket menunggu otorisasi',
    icon: 'pi-clock',
    valueClass: 'text-brand-warning-text',
    iconClass: 'border-brand-warning-edge bg-brand-warning-tint text-brand-warning-text',
  },
  {
    status: 'approved',
    label: 'Menunggu Kiriman',
    subtitle: 'Disetujui, paket dalam perjalanan',
    icon: 'pi-truck',
    valueClass: 'text-brand-accent-text',
    iconClass: 'border-brand-accent-edge bg-brand-accent-tint text-brand-accent-text',
  },
  {
    status: 'item_received',
    label: 'Tiba di Gudang',
    subtitle: 'Menunggu inspeksi kondisi unit',
    icon: 'pi-box',
    valueClass: 'text-brand-ink',
    iconClass: 'border-brand-hair bg-brand-canvas-soft text-brand-ink',
  },
  {
    status: 'completed',
    label: 'Selesai',
    subtitle: 'Klaim telah dituntaskan',
    icon: 'pi-check-circle',
    valueClass: 'text-brand-success-text',
    iconClass: 'border-brand-success-edge bg-brand-success-tint text-brand-success-text',
  },
]

const handleSelect = (status: ReturnMetricStatus) => {
  emit('selectStatus', props.activeStatus === status ? 'all' : status)
}
</script>

<template>
  <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
    <button
      v-for="card in cards"
      :key="card.status"
      type="button"
      :aria-pressed="activeStatus === card.status"
      class="rounded-card border bg-brand-canvas p-4 text-left shadow-whisper space-y-2 transition-colors cursor-pointer min-h-[44px]"
      :class="
        activeStatus === card.status
          ? 'border-brand-ink ring-1 ring-inset ring-brand-ink'
          : 'border-brand-hair hover:border-brand-muted'
      "
      @click="handleSelect(card.status)"
    >
      <div class="flex items-center justify-between gap-2">
        <span class="text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
          {{ card.label }}
        </span>
        <span
          class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
          :class="card.iconClass"
        >
          <i class="pi text-xs" :class="card.icon" aria-hidden="true" />
        </span>
      </div>
      <div class="font-display text-xl sm:text-2xl font-bold tabular" :class="card.valueClass">
        {{ metrics[card.status] }}
      </div>
      <p class="m-0 text-[11px] text-brand-muted">{{ card.subtitle }}</p>
    </button>
  </div>
</template>
