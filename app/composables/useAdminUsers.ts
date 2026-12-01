import { ref, computed, watch, onMounted } from 'vue'
import type {
  AdminCustomerSegment,
  AdminCustomerSummary,
  AdminCrmMetrics,
  AdminCustomersResponse,
} from '~~/shared/types/admin-crm'
import { useAdminDebouncedSearch } from '~/composables/useAdminDebouncedSearch'
import { useServerPagination } from '~/composables/useServerPagination'

export function useAdminUsers() {
  const customers = ref<AdminCustomerSummary[]>([])
  const metrics = ref<AdminCrmMetrics>({
    totalCustomers: 0,
    totalRevenueCents: 0,
    formattedTotalRevenue: 'Rp 0',
    averageLtvCents: 0,
    formattedAverageLtv: 'Rp 0',
    activeOrderingCustomers: 0,
  })
  const loading = ref(false)
  const error = ref<string | null>(null)

  const searchQuery = ref('')
  const selectedSegment = ref<AdminCustomerSegment>('all')
  const selectedSort = ref<'ltv_desc' | 'orders_desc' | 'latest' | 'name_asc'>('ltv_desc')
  const {
    currentPage,
    pageSize: itemsPerPage,
    totalCount: totalCustomersCount,
    totalPages,
    fetchFromFirstPage,
    setPageSize,
    applyPagination,
  } = useServerPagination(() => fetchCustomers(), 15)

  const segmentOptions = [
    { value: 'all', label: 'Semua Segmen' },
    { value: 'vip', label: 'VIP (>= Rp 1 Jt / 3+ Lunas)' },
    { value: 'repeat', label: 'Repeat (2+ Lunas)' },
    { value: 'active', label: 'Pernah Order' },
    { value: 'no_orders', label: 'Belum Order' },
  ]

  const sortOptions = [
    { value: 'ltv_desc', label: 'LTV Tertinggi' },
    { value: 'orders_desc', label: 'Pesanan Terbanyak' },
    { value: 'latest', label: 'Terbaru Bergabung' },
    { value: 'name_asc', label: 'Nama (A-Z)' },
  ]

  const hasActiveFilters = computed(() =>
    Boolean(searchQuery.value.trim() || selectedSegment.value !== 'all'),
  )

  const { runAbortable, triggerNow, clearQuery } = useAdminDebouncedSearch(
    searchQuery,
    fetchFromFirstPage,
  )

  const fetchCustomers = async () => {
    error.value = null
    await runAbortable(
      loading,
      async ({ signal, isCurrent }) => {
        const queryParams: Record<string, string | number> = {
          page: currentPage.value,
          limit: itemsPerPage.value,
          sort: selectedSort.value,
        }
        if (selectedSegment.value !== 'all') {
          queryParams.segment = selectedSegment.value
        }
        if (searchQuery.value.trim()) {
          queryParams.search = searchQuery.value.trim()
        }

        const res = await $fetch<AdminCustomersResponse>('/api/admin/users', {
          query: queryParams,
          signal,
        })

        if (!isCurrent()) return
        customers.value = res.customers || []
        metrics.value = res.metrics
        applyPagination(res.pagination)
      },
      (err) => {
        const e = err as { data?: { message?: string }; message?: string }
        error.value = e.data?.message || e.message || 'Gagal memuat data pelanggan admin CRM.'
      },
    )
  }

  const resetFilters = () => {
    clearQuery()
    const needsManualFetch = selectedSegment.value === 'all' && currentPage.value === 1
    selectedSegment.value = 'all'
    if (needsManualFetch) {
      void fetchCustomers()
    }
  }

  watch([selectedSegment, selectedSort], () => {
    fetchFromFirstPage()
  })

  onMounted(() => {
    fetchCustomers()
  })

  const hasCustomers = computed(() => customers.value.length > 0)

  return {
    customers,
    metrics,
    loading,
    error,
    searchQuery,
    selectedSegment,
    selectedSort,
    currentPage,
    totalPages,
    totalCustomersCount,
    pageSize: itemsPerPage,
    setPageSize,
    segmentOptions,
    sortOptions,
    hasCustomers,
    hasActiveFilters,
    fetchCustomers,
    resetFilters,
    triggerSearchNow: triggerNow,
  }
}
