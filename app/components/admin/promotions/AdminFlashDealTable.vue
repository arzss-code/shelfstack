<script setup lang="ts">
import UiBadge from '~/components/ui/UiBadge.vue'
import UiIconButton from '~/components/ui/UiIconButton.vue'
import UiPagination from '~/components/ui/UiPagination.vue'
import UiSortHeader from '~/components/ui/UiSortHeader.vue'
import type { FlashDealAdminRow } from '~/components/admin/promotions/AdminFlashDealModal.vue'
import { useTablePaginationBridge } from '~/composables/useTablePaginationBridge'
import { useClientTableSort } from '~/composables/useClientTableSort'
import { classifyFlashDealStatus } from '~~/shared/schemas/flash-deals'
import { formatRupiah } from '~/utils/format'

const props = withDefaults(
  defineProps<{
    deals: FlashDealAdminRow[]
    loading?: boolean
    page?: number
    pageSize?: number
    totalCount?: number
    totalPages?: number
  }>(),
  {
    loading: false,
    page: undefined,
    pageSize: undefined,
    totalCount: undefined,
    totalPages: undefined,
  },
)

const emit = defineEmits<{
  edit: [deal: FlashDealAdminRow]
  archive: [deal: FlashDealAdminRow]
  'update:page': [page: number]
  'update:pageSize': [size: number]
}>()

function getDealStatusBadge(deal: FlashDealAdminRow): {
  label: string
  variant: 'success' | 'info' | 'warning' | 'default'
} {
  switch (classifyFlashDealStatus(deal)) {
    case 'inactive':
      return { label: 'Nonaktif', variant: 'default' }
    case 'scheduled':
      return { label: 'Terjadwal', variant: 'info' }
    case 'expired':
      return { label: 'Berakhir', variant: 'warning' }
    default:
      return { label: 'Berlangsung', variant: 'success' }
  }
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const promoColumns = [
  { key: 'product', label: 'Produk', ariaLabel: 'produk', align: 'left' as const },
  { key: 'discount', label: 'Diskon', ariaLabel: 'persentase diskon', align: 'center' as const },
  { key: 'promo_price', label: 'Harga Promo', ariaLabel: 'harga promo', align: 'right' as const },
  { key: 'claimed', label: 'Kuota Klaim', ariaLabel: 'kuota klaim', align: 'center' as const },
  { key: 'starts_at', label: 'Jadwal Promo', ariaLabel: 'jadwal promo', align: 'left' as const },
  { key: 'status', label: 'Status', ariaLabel: 'status promo', align: 'left' as const },
]

const {
  sortKey,
  sortDirection,
  sortedItems: sortedDeals,
  onSortChange,
  getAriaSort,
} = useClientTableSort(() => props.deals, {
  product: (d) => d.products?.name || `Produk #${d.product_id}`,
  discount: (d) => d.discount_percentage,
  promo_price: (d) => d.promo_price_cents,
  claimed: (d) => d.claimed,
  starts_at: (d) => new Date(d.starts_at).getTime() || 0,
  status: (d) => getDealStatusBadge(d).label,
})

const {
  activePage,
  activePageSize,
  effectiveTotalCount,
  effectiveTotalPages,
  displayedItems: displayedDeals,
} = useTablePaginationBridge(
  sortedDeals,
  props,
  (val) => emit('update:page', val),
  (val) => emit('update:pageSize', val),
  10,
)
</script>

<template>
  <div class="overflow-hidden rounded-card border border-brand-hair bg-brand-canvas shadow-whisper">
    <div
      tabindex="0"
      role="region"
      aria-label="Tabel daftar kampanye flash sale"
      :aria-busy="loading ? 'true' : undefined"
      :class="[
        'overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-ink transition-opacity',
        loading ? 'opacity-60' : '',
      ]"
    >
      <table class="w-full text-left text-xs border-collapse">
        <thead>
          <tr
            class="border-b border-brand-hair bg-brand-canvas-soft text-[11px] font-semibold uppercase tracking-wider text-brand-muted"
          >
            <th
              v-for="col in promoColumns"
              :key="col.key"
              scope="col"
              class="py-2.5 px-3.5 whitespace-nowrap"
              :class="
                col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : ''
              "
              :aria-sort="getAriaSort(col.key)"
            >
              <UiSortHeader
                :sort-key="col.key"
                :label="col.label"
                :align="col.align"
                :active-key="sortKey"
                :direction="sortDirection"
                @sort="onSortChange"
              >
                {{ col.label }}
              </UiSortHeader>
            </th>
            <th scope="col" class="py-2.5 px-3.5 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-brand-hairsoft text-brand-ink">
          <tr
            v-for="deal in displayedDeals"
            :key="deal.id"
            class="hover:bg-brand-canvas-soft/50 transition-colors"
          >
            <td class="py-2.5 px-3.5 font-semibold text-brand-ink max-w-[220px] truncate">
              {{ deal.products?.name || `Produk #${deal.product_id}` }}
            </td>
            <td class="py-2.5 px-3.5 text-center whitespace-nowrap">
              <UiBadge :label="`-${deal.discount_percentage}%`" variant="danger" />
            </td>
            <td
              class="py-2.5 px-3.5 text-right font-display font-bold tabular-nums whitespace-nowrap"
            >
              {{ formatRupiah(deal.promo_price_cents / 100) }}
            </td>
            <td class="py-2.5 px-3.5 text-center text-brand-muted tabular-nums whitespace-nowrap">
              {{ deal.claimed }} / {{ deal.quota }}
            </td>
            <td class="py-2.5 px-3.5 text-brand-muted tabular-nums whitespace-nowrap">
              {{ formatDateTime(deal.starts_at) }} - {{ formatDateTime(deal.ends_at) }}
            </td>
            <td class="py-2.5 px-3.5 whitespace-nowrap">
              <UiBadge
                :label="getDealStatusBadge(deal).label"
                :variant="getDealStatusBadge(deal).variant"
              />
            </td>
            <td class="py-2.5 px-3.5 text-right whitespace-nowrap">
              <div class="inline-flex items-center gap-1">
                <UiIconButton
                  icon="pi-pencil"
                  label="Ubah flash sale"
                  size="sm"
                  @click="emit('edit', deal)"
                />
                <UiIconButton
                  icon="pi-trash"
                  label="Hapus flash sale"
                  variant="danger"
                  size="sm"
                  @click="emit('archive', deal)"
                />
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <UiPagination
      v-if="deals.length > 0"
      v-model="activePage"
      v-model:page-size="activePageSize"
      :total-pages="effectiveTotalPages"
      :total-count="effectiveTotalCount"
      :loading="Boolean(loading)"
      item-name="kampanye"
      compact
    />
  </div>
</template>
