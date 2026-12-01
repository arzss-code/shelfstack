import { ref, type Ref } from 'vue'
import type { Product } from '~/types/product'
import { useAdminDebouncedSearch } from '~/composables/useAdminDebouncedSearch'

export function useAdminProductsTable(
  activeTab: Ref<string>,
  searchQuery: Ref<string>,
  sortOption: Ref<string>,
  viewMode: Ref<'grid' | 'table'>,
) {
  const tableProducts = ref<Product[]>([])
  const tableLoading = ref(false)
  const criticalCount = ref<number | null>(null)
  const tablePage = ref(1)
  const tablePageSize = ref(10)
  const tableTotalCount = ref(0)
  const tableTotalPages = ref(1)

  const resolveTabParam = (): 'active' | 'critical' | 'trash' => {
    if (activeTab.value === '1') return 'trash'
    if (activeTab.value === '2') return 'critical'
    return 'active'
  }

  const fetchTableProducts = async () => {
    if (viewMode.value !== 'table') return
    await runAbortable(tableLoading, async ({ signal, isCurrent }) => {
      const query: Record<string, string | number> = {
        tab: resolveTabParam(),
        sort: sortOption.value,
        page: tablePage.value,
        limit: tablePageSize.value,
      }
      if (searchQuery.value.trim()) {
        query.search = searchQuery.value.trim()
      }

      const res = await $fetch<{
        data: {
          products: Product[]
          criticalCount: number
          pagination: { page: number; limit: number; total: number; totalPages: number }
        }
      }>('/api/admin/products', { query, signal })

      if (!isCurrent()) return
      tableProducts.value = res.data?.products || []
      if (typeof res.data?.criticalCount === 'number') {
        criticalCount.value = res.data.criticalCount
      }
      if (res.data?.pagination) {
        tableTotalCount.value = res.data.pagination.total
        tableTotalPages.value = res.data.pagination.totalPages
      }
    })
  }

  const fetchTableFromFirstPage = () => {
    if (viewMode.value !== 'table') return
    if (tablePage.value !== 1) {
      tablePage.value = 1
      return
    }
    void fetchTableProducts()
  }

  const { runAbortable } = useAdminDebouncedSearch(searchQuery, fetchTableFromFirstPage)

  const setTablePageSize = (nextSize: number) => {
    const safe = Math.min(100, Math.max(1, nextSize))
    if (safe === tablePageSize.value) return
    tablePageSize.value = safe
    fetchTableFromFirstPage()
  }

  return {
    tableProducts,
    tableLoading,
    criticalCount,
    tablePage,
    tablePageSize,
    tableTotalCount,
    tableTotalPages,
    fetchTableProducts,
    fetchTableFromFirstPage,
    setTablePageSize,
  }
}
