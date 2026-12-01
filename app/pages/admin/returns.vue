<script setup lang="ts">
import { computed, ref, onMounted, watch } from 'vue'
import AdminPageHeader from '~/components/admin/AdminPageHeader.vue'
import AdminReturnMetrics from '~/components/admin/returns/AdminReturnMetrics.vue'
import AdminReturnTable from '~/components/admin/returns/AdminReturnTable.vue'
import AdminReturnDetailModal from '~/components/admin/returns/AdminReturnDetailModal.vue'
import UiButton from '~/components/ui/UiButton.vue'
import UiInput from '~/components/ui/UiInput.vue'
import UiSelect from '~/components/ui/UiSelect.vue'
import UiTabs from '~/components/ui/UiTabs.vue'
import UiDateRangePicker from '~/components/ui/UiDateRangePicker.vue'
import UiAlert from '~/components/ui/UiAlert.vue'
import type { ReturnRequestItem } from '~~/shared/schemas/return-request'
import { useAdminDebouncedSearch } from '~/composables/useAdminDebouncedSearch'

definePageMeta({ layout: 'admin', middleware: 'admin' })

useSeoMeta({
  title: 'Kelola Komplain & Retur - Admin ShelfStack',
})

const isLoading = ref(true)
const errorMessage = ref<string | null>(null)
const returnsList = ref<ReturnRequestItem[]>([])
const metrics = ref({
  total: 0,
  requested: 0,
  approved: 0,
  item_received: 0,
  completed: 0,
  rejected: 0,
})

const activeStatusFilter = ref<string>('all')
const solutionFilter = ref<string>('all')
const fromDate = ref<string>('')
const toDate = ref<string>('')
const searchQuery = ref('')
const currentPage = ref(1)
const pageSize = ref(10)
const totalCount = ref(0)
const totalPages = ref(1)
const selectedTicket = ref<ReturnRequestItem | null>(null)
const isDetailModalOpen = ref(false)

const statusFilterTabs = [
  { value: 'all', label: 'Semua' },
  { value: 'requested', label: 'Menunggu Review' },
  { value: 'approved', label: 'Disetujui' },
  { value: 'item_received', label: 'Di Gudang' },
  { value: 'completed', label: 'Selesai' },
  { value: 'rejected', label: 'Ditolak' },
]

const solutionFilterOptions = [
  { value: 'all', label: 'Semua Solusi' },
  { value: 'refund', label: 'Refund Dana' },
  { value: 'replacement', label: 'Tukar Unit' },
]

const hasActiveFilters = computed(() =>
  Boolean(
    searchQuery.value.trim() ||
    activeStatusFilter.value !== 'all' ||
    solutionFilter.value !== 'all' ||
    fromDate.value ||
    toDate.value,
  ),
)

const fetchFromFirstPage = () => {
  if (currentPage.value !== 1) {
    currentPage.value = 1
    return
  }
  void fetchReturns()
}

const { runAbortable, triggerNow, clearQuery } = useAdminDebouncedSearch(
  searchQuery,
  fetchFromFirstPage,
)

const fetchReturns = async () => {
  errorMessage.value = null
  await runAbortable(
    isLoading,
    async ({ signal, isCurrent }) => {
      const params = new URLSearchParams()
      params.append('page', String(currentPage.value))
      params.append('limit', String(pageSize.value))
      if (activeStatusFilter.value !== 'all') params.append('status', activeStatusFilter.value)
      if (solutionFilter.value !== 'all') params.append('solution_type', solutionFilter.value)
      if (fromDate.value) params.append('date_from', fromDate.value)
      if (toDate.value) params.append('date_to', toDate.value)
      if (searchQuery.value.trim()) params.append('search', searchQuery.value.trim())

      const response = await $fetch<{
        status: string
        data: {
          metrics: typeof metrics.value
          returns: ReturnRequestItem[]
          pagination?: { page: number; limit: number; total: number; totalPages: number }
        }
      }>(`/api/admin/returns?${params.toString()}`, { signal })

      if (!isCurrent()) return
      if (response && response.data) {
        returnsList.value = response.data.returns
        metrics.value = response.data.metrics
        if (response.data.pagination) {
          totalCount.value = response.data.pagination.total
          totalPages.value = response.data.pagination.totalPages
        }
      }
    },
    (err) => {
      const fetchErr = err as { data?: { message?: string }; message?: string }
      errorMessage.value =
        fetchErr?.data?.message || fetchErr?.message || 'Gagal memuat data retur.'
    },
  )
}

const openDetailModal = (ticket: ReturnRequestItem) => {
  selectedTicket.value = ticket
  isDetailModalOpen.value = true
}

const handleMetricStatusSelect = (status: string) => {
  activeStatusFilter.value = status
}

const resetFilters = () => {
  clearQuery()
  const needsManualFetch =
    activeStatusFilter.value === 'all' && solutionFilter.value === 'all' && currentPage.value === 1
  activeStatusFilter.value = 'all'
  solutionFilter.value = 'all'
  fromDate.value = ''
  toDate.value = ''
  if (needsManualFetch) {
    void fetchReturns()
  }
}

const setPageSize = (nextSize: number) => {
  const safe = Math.min(100, Math.max(1, nextSize))
  if (safe === pageSize.value) return
  pageSize.value = safe
  fetchFromFirstPage()
}

watch([activeStatusFilter, solutionFilter], () => {
  fetchFromFirstPage()
})

watch(currentPage, () => {
  void fetchReturns()
})

onMounted(() => {
  void fetchReturns()
})
</script>

<template>
  <div class="space-y-5 text-brand-ink">
    <AdminPageHeader
      title="Komplain & Retur"
      subtitle="Pengajuan pengembalian barang, tukar unit, dan pengembalian dana."
    >
      <template #actions>
        <UiButton
          size="sm"
          variant="outline"
          icon="pi-refresh"
          :loading="isLoading"
          @click="fetchReturns"
        >
          Muat Ulang
        </UiButton>
      </template>
    </AdminPageHeader>

    <!-- Error Alert -->
    <UiAlert v-if="errorMessage" tone="danger">
      {{ errorMessage }}
    </UiAlert>

    <!-- Stat Cards KPI Interaktif -->
    <AdminReturnMetrics
      :metrics="metrics"
      :active-status="activeStatusFilter"
      @select-status="handleMetricStatusSelect"
    />

    <!-- Filter Bar & Search -->
    <div class="space-y-3 rounded-card border border-brand-hair bg-brand-canvas p-3 shadow-whisper">
      <div class="flex flex-wrap items-center justify-between gap-2.5">
        <UiTabs
          v-model="activeStatusFilter"
          :items="statusFilterTabs"
          aria-label="Filter status retur"
        />

        <UiButton
          v-if="hasActiveFilters"
          size="xs"
          variant="ghost"
          icon="pi-filter-slash"
          @click="resetFilters"
        >
          Reset Filter
        </UiButton>
      </div>

      <div class="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
        <form class="w-full lg:w-64" @submit.prevent="triggerNow">
          <label for="admin-returns-search" class="sr-only">Cari order atau pemohon</label>
          <UiInput
            id="admin-returns-search"
            v-model="searchQuery"
            size="sm"
            type="search"
            left-icon="pi-search"
            placeholder="Cari order / nama / resi..."
          />
        </form>

        <div class="w-full sm:w-44">
          <label for="admin-returns-solution-filter" class="sr-only">Filter opsi solusi</label>
          <UiSelect
            id="admin-returns-solution-filter"
            v-model="solutionFilter"
            size="sm"
            :options="solutionFilterOptions"
          />
        </div>

        <UiDateRangePicker
          v-model:from="fromDate"
          v-model:to="toDate"
          class="w-full sm:w-auto"
          @change="fetchFromFirstPage"
        />
      </div>
    </div>

    <!-- Data Table -->
    <AdminReturnTable
      :returns="returnsList"
      :loading="isLoading"
      :has-active-filters="hasActiveFilters"
      :page="currentPage"
      :page-size="pageSize"
      :total-count="totalCount"
      :total-pages="totalPages"
      @update:page="(p) => (currentPage = p)"
      @update:page-size="setPageSize"
      @review="openDetailModal"
      @reset-filters="resetFilters"
    />

    <!-- Review Modal -->
    <AdminReturnDetailModal
      v-model="isDetailModalOpen"
      :ticket="selectedTicket"
      @reviewed="fetchReturns"
    />
  </div>
</template>
