import { ref, watch } from 'vue'

export interface ServerPaginationPayload {
  page?: number
  limit?: number
  total?: number
  totalCount?: number
  totalPages?: number
}

/**
 * Shared server-side pagination state, page-size handling, and automatic page clamping
 * so deleting the last row on page > 1 reloads the preceding valid page.
 */
export function useServerPagination(onReload: () => void | Promise<void>, initialPageSize = 10) {
  const currentPage = ref(1)
  const pageSize = ref(initialPageSize)
  const totalCount = ref(0)
  const totalPages = ref(1)

  const fetchFromFirstPage = () => {
    if (currentPage.value !== 1) {
      currentPage.value = 1
      return
    }
    void onReload()
  }

  const setPageSize = (nextSize: number) => {
    const safe = Math.min(100, Math.max(1, nextSize))
    if (safe === pageSize.value) return
    pageSize.value = safe
    fetchFromFirstPage()
  }

  const applyPagination = (meta?: ServerPaginationPayload | null) => {
    if (!meta) return
    const nextTotal = meta.total ?? meta.totalCount ?? 0
    const nextTotalPages = Math.max(
      1,
      meta.totalPages ?? (Math.ceil(nextTotal / pageSize.value) || 1),
    )
    totalCount.value = nextTotal
    totalPages.value = nextTotalPages
    if (currentPage.value > nextTotalPages) {
      currentPage.value = nextTotalPages
    }
  }

  watch(currentPage, () => {
    void onReload()
  })

  return {
    currentPage,
    pageSize,
    totalCount,
    totalPages,
    fetchFromFirstPage,
    setPageSize,
    applyPagination,
  }
}
