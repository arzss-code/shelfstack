import { computed, type Ref } from 'vue'
import { useClientPagination } from '~/composables/useClientPagination'

export interface TablePaginationProps {
  page?: number
  pageSize?: number
  totalCount?: number
  totalPages?: number
}

/**
 * Bridges a data table between server-driven pagination props and a client-side fallback
 * when the table is mounted standalone in isolated unit tests.
 */
export function useTablePaginationBridge<T>(
  sortedItems: Ref<T[]>,
  props: TablePaginationProps,
  onUpdatePage: (page: number) => void,
  onUpdatePageSize: (size: number) => void,
  defaultPageSize = 10,
) {
  const isServerPaginated = computed(() => props.totalCount !== undefined)

  const clientPagination = useClientPagination(sortedItems, defaultPageSize)

  const activePage = computed({
    get: () => (isServerPaginated.value ? (props.page ?? 1) : clientPagination.page.value),
    set: (val: number) => {
      if (isServerPaginated.value) {
        onUpdatePage(val)
      } else {
        clientPagination.page.value = val
      }
    },
  })

  const activePageSize = computed({
    get: () =>
      isServerPaginated.value
        ? (props.pageSize ?? defaultPageSize)
        : clientPagination.pageSize.value,
    set: (val: number) => {
      if (isServerPaginated.value) {
        onUpdatePageSize(val)
      } else {
        clientPagination.pageSize.value = val
      }
    },
  })

  const effectiveTotalCount = computed(() =>
    isServerPaginated.value ? (props.totalCount ?? 0) : clientPagination.totalCount.value,
  )

  const effectiveTotalPages = computed(() =>
    isServerPaginated.value ? (props.totalPages ?? 1) : clientPagination.totalPages.value,
  )

  const displayedItems = computed(() =>
    isServerPaginated.value ? sortedItems.value : clientPagination.paginatedItems.value,
  )

  return {
    isServerPaginated,
    clientPage: clientPagination.page,
    activePage,
    activePageSize,
    effectiveTotalCount,
    effectiveTotalPages,
    displayedItems,
  }
}
