import { computed, onMounted, ref, watch } from 'vue'
import type { FlashDealAdminRow } from '~/components/admin/promotions/AdminFlashDealModal.vue'
import { useAdminDebouncedSearch } from '~/composables/useAdminDebouncedSearch'
import { useServerPagination } from '~/composables/useServerPagination'
import type { AdminFlashDealStatusFilter } from '~~/shared/schemas/flash-deals'

export interface ProductChoice {
  id: number
  name: string
  price: number
  price_cents?: number | null
  stock: number
}

export interface FlashDealStatusCounts {
  total: number
  active: number
  scheduled: number
  expired: number
  inactive: number
}

export function useAdminPromotions() {
  const toast = useUiToast()
  const confirm = useUiConfirm()

  const deals = ref<FlashDealAdminRow[]>([])
  const products = ref<ProductChoice[]>([])
  const loading = ref(true)
  const errorMsg = ref<string | null>(null)
  const isModalOpen = ref(false)
  const editingDeal = ref<FlashDealAdminRow | null>(null)

  const searchQuery = ref('')
  const statusFilter = ref<AdminFlashDealStatusFilter>('all')
  const {
    currentPage,
    pageSize,
    totalCount,
    totalPages,
    fetchFromFirstPage,
    setPageSize,
    applyPagination,
  } = useServerPagination(() => fetchDeals(), 10)
  const counts = ref<FlashDealStatusCounts>({
    total: 0,
    active: 0,
    scheduled: 0,
    expired: 0,
    inactive: 0,
  })

  const statusOptions = [
    { value: 'all', label: 'Semua Status' },
    { value: 'active', label: 'Berlangsung' },
    { value: 'scheduled', label: 'Terjadwal' },
    { value: 'expired', label: 'Berakhir / Habis' },
    { value: 'inactive', label: 'Nonaktif' },
  ]

  const hasActiveFilters = computed(() =>
    Boolean(searchQuery.value.trim() || statusFilter.value !== 'all'),
  )

  const { runAbortable, triggerNow, clearQuery } = useAdminDebouncedSearch(
    searchQuery,
    fetchFromFirstPage,
  )

  async function fetchProductsChoices() {
    try {
      const productsRes = await $fetch<{ data: ProductChoice[] }>('/api/products', {
        params: { page: 1, limit: 100 },
      })
      products.value = productsRes.data || []
    } catch {
      // Keep existing choices if background refresh fails
    }
  }

  async function fetchDeals() {
    errorMsg.value = null
    await runAbortable(
      loading,
      async ({ signal, isCurrent }) => {
        const query: Record<string, string | number> = {
          page: currentPage.value,
          limit: pageSize.value,
        }
        if (statusFilter.value !== 'all') query.status = statusFilter.value
        if (searchQuery.value.trim()) query.search = searchQuery.value.trim()

        const dealsRes = await $fetch<{
          data: {
            deals: FlashDealAdminRow[]
            counts: FlashDealStatusCounts
            pagination: { page: number; limit: number; total: number; totalPages: number }
          }
        }>('/api/admin/promotions/flash-deals', { query, signal })

        if (!isCurrent()) return
        deals.value = dealsRes.data?.deals || []
        if (dealsRes.data?.counts) counts.value = dealsRes.data.counts
        applyPagination(dealsRes.data?.pagination)
      },
      (err) => {
        const e = err as { data?: { message?: string }; message?: string }
        errorMsg.value = e.data?.message || e.message || 'Gagal memuat daftar promo flash sale.'
      },
    )
  }

  async function loadData() {
    await Promise.all([fetchDeals(), fetchProductsChoices()])
  }

  function resetFilters() {
    clearQuery()
    const needsManualFetch = statusFilter.value === 'all' && currentPage.value === 1
    statusFilter.value = 'all'
    if (needsManualFetch) {
      void fetchDeals()
    }
  }

  watch(statusFilter, () => {
    fetchFromFirstPage()
  })

  function openCreate() {
    editingDeal.value = null
    isModalOpen.value = true
  }

  function openEdit(deal: FlashDealAdminRow) {
    editingDeal.value = deal
    isModalOpen.value = true
  }

  function confirmArchive(deal: FlashDealAdminRow) {
    confirm.require({
      header: 'Arsipkan Flash Sale',
      message: `Hapus kampanye untuk "${deal.products?.name || `Produk #${deal.product_id}`}"?`,
      tone: 'danger',
      acceptLabel: 'Hapus',
      rejectLabel: 'Batal',
      accept: async () => {
        try {
          await $fetch(`/api/admin/promotions/flash-deals/${deal.id}`, { method: 'DELETE' })
          toast.show({
            title: 'Diarsipkan',
            message: 'Kampanye flash sale dihapus.',
            tone: 'success',
          })
          await fetchDeals()
        } catch (err: unknown) {
          const e = err as { data?: { message?: string }; message?: string }
          toast.show({
            title: 'Gagal',
            message: e.data?.message || e.message || 'Gagal mengarsipkan kampanye.',
            tone: 'error',
          })
        }
      },
    })
  }

  onMounted(() => {
    void loadData()
  })

  return {
    deals,
    products,
    counts,
    loading,
    errorMsg,
    searchQuery,
    statusFilter,
    statusOptions,
    currentPage,
    pageSize,
    totalCount,
    totalPages,
    hasActiveFilters,
    loadData,
    fetchDeals,
    resetFilters,
    setPageSize,
    triggerSearchNow: triggerNow,
    isModalOpen,
    editingDeal,
    openCreate,
    openEdit,
    confirmArchive,
  }
}
