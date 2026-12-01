import { computed, onUnmounted, ref, watch } from 'vue'
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '~/types/database.types'
import { useAdminDebouncedSearch } from '~/composables/useAdminDebouncedSearch'
import { NO_FILTER } from '~/features/activities/utils/activity-filter'

export interface ActivityLog {
  id: string
  action: Database['public']['Enums']['activity_action']
  browser: string | null
  created_at: string | null
  description: string
  entity_id: number
  entity_type: string
  ip_address: string | null
  new_data: Record<string, unknown> | null
  old_data: Record<string, unknown> | null
  platform: string | null
  isNew?: boolean
}

export function useActivities() {
  const supabase: SupabaseClient<Database> = useSupabaseClient<Database>()
  const activities = ref<ActivityLog[]>([])
  const availableEntities = ref<string[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const selectedEntity = ref(NO_FILTER.entity)
  const selectedAction = ref(NO_FILTER.action)
  const searchQuery = ref('')
  const fromDate = ref('')
  const toDate = ref('')

  const currentPage = ref(1)
  const pageSize = ref(10)
  const totalCount = ref(0)
  const totalPages = ref(1)

  let channel: RealtimeChannel | null = null

  const filteringActive = computed(() =>
    Boolean(
      selectedEntity.value ||
      selectedAction.value ||
      searchQuery.value.trim() ||
      fromDate.value ||
      toDate.value,
    ),
  )

  const fetchFromFirstPage = () => {
    if (currentPage.value !== 1) {
      currentPage.value = 1
      return
    }
    void fetchActivities()
  }

  const { runAbortable, triggerNow, clearQuery } = useAdminDebouncedSearch(
    searchQuery,
    fetchFromFirstPage,
  )

  const fetchActivities = async () => {
    error.value = null
    await runAbortable(
      loading,
      async ({ signal, isCurrent }) => {
        const query: Record<string, string | number> = {
          page: currentPage.value,
          limit: pageSize.value,
        }
        if (selectedEntity.value) query.entity = selectedEntity.value
        if (selectedAction.value) query.action = selectedAction.value
        if (searchQuery.value.trim()) query.search = searchQuery.value.trim()
        if (fromDate.value) query.date_from = fromDate.value
        if (toDate.value) query.date_to = toDate.value

        const res = await $fetch<{
          data: {
            activities: ActivityLog[]
            entityTypes: string[]
            pagination: { page: number; limit: number; total: number; totalPages: number }
          }
        }>('/api/admin/activities', { query, signal })

        if (!isCurrent()) return
        activities.value = res.data?.activities || []
        if (res.data?.entityTypes) availableEntities.value = res.data.entityTypes
        if (res.data?.pagination) {
          totalCount.value = res.data.pagination.total
          totalPages.value = res.data.pagination.totalPages
        }
      },
      (err) => {
        const e = err as { data?: { message?: string }; message?: string }
        error.value = e.data?.message || e.message || 'Gagal memuat riwayat aktivitas.'
        if (import.meta.dev) {
          console.error(err)
        }
      },
    )
  }

  const resetFilters = () => {
    clearQuery()
    const needsManualFetch =
      !selectedEntity.value &&
      !selectedAction.value &&
      !fromDate.value &&
      !toDate.value &&
      currentPage.value === 1
    selectedEntity.value = NO_FILTER.entity
    selectedAction.value = NO_FILTER.action
    fromDate.value = ''
    toDate.value = ''
    if (needsManualFetch) {
      void fetchActivities()
    } else if (currentPage.value !== 1) {
      currentPage.value = 1
    } else {
      void fetchActivities()
    }
  }

  const setPageSize = (nextSize: number) => {
    const safe = Math.min(100, Math.max(1, nextSize))
    if (safe === pageSize.value) return
    pageSize.value = safe
    fetchFromFirstPage()
  }

  watch([selectedEntity, selectedAction], () => {
    fetchFromFirstPage()
  })

  watch(currentPage, () => {
    void fetchActivities()
  })

  const subscribeToRealtime = () => {
    channel = supabase
      .channel('public:activity_logs')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'activity_logs' },
        (payload) => {
          const newActivity: ActivityLog = {
            ...(payload.new as unknown as ActivityLog),
            isNew: true,
          }
          totalCount.value += 1
          if (currentPage.value === 1 && !filteringActive.value) {
            activities.value = [newActivity, ...activities.value].slice(0, pageSize.value)
            setTimeout(() => {
              const index = activities.value.findIndex((a) => a.id === newActivity.id)
              if (index !== -1 && activities.value[index]) {
                activities.value[index]!.isNew = false
              }
            }, 2000)
          }
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'activity_logs' },
        (payload) => {
          const updated = payload.new as unknown as ActivityLog
          const index = activities.value.findIndex((a) => a.id === updated.id)
          if (index !== -1) {
            activities.value[index] = {
              ...updated,
              isNew: activities.value[index]?.isNew,
            }
          }
        },
      )
      .subscribe()
  }

  const unsubscribeFromRealtime = () => {
    if (channel) {
      supabase.removeChannel(channel)
      channel = null
    }
  }

  onUnmounted(() => {
    unsubscribeFromRealtime()
  })

  return {
    activities,
    availableEntities,
    loading,
    error,
    selectedEntity,
    selectedAction,
    searchQuery,
    fromDate,
    toDate,
    currentPage,
    pageSize,
    totalCount,
    totalPages,
    filteringActive,
    fetchActivities,
    fetchFromFirstPage,
    resetFilters,
    setPageSize,
    triggerSearchNow: triggerNow,
    subscribeToRealtime,
    unsubscribeFromRealtime,
  }
}
