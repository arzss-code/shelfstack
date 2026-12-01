import { ref, computed, onMounted } from 'vue'
import type { Order, OrderStatus } from '~/types/order'
import { getAvailableAdminTransitions } from '~~/shared/constants/order-transitions'
import {
  supportedCouriers,
  type CourierCode,
  type ShippingCheckpoint,
} from '~~/shared/schemas/shipping'
import { useUiToast } from '~/composables/useUiToast'
import {
  formatAdminOrderDate,
  getAdminOrderStatusBadge,
  getAdminOrderTransitionBtnVariant,
  getAdminOrderTransitionLabel,
} from '~/utils/admin-order-presentation'

export function useAdminOrderDetail(orderId: string) {
  const toast = useUiToast()

  const order = ref<Order | null>(null)
  const loading = ref(true)
  const updating = ref(false)
  const errorMessage = ref('')

  const isConfirmModalOpen = ref(false)
  const targetStatus = ref<OrderStatus | null>(null)
  const updateReason = ref('')

  const isRejectRefundModalOpen = ref(false)
  const rejectRefundReason = ref('')
  const rejectingRefund = ref(false)

  const selectedCourierCode = ref<CourierCode>('jne')
  const trackingNumberInput = ref('')
  const adminCheckpoints = ref<ShippingCheckpoint[]>([])

  const courierOptions = supportedCouriers.map((c) => ({
    label: c.name,
    value: c.code,
  }))

  const selectedCourierName = computed(() => {
    return (
      supportedCouriers.find((c) => c.code === selectedCourierCode.value)?.name || 'JNE Express'
    )
  })

  const handleAutoGenerateTracking = () => {
    const prefix =
      {
        jne: 'SS-JNE',
        sicepat: 'SS-SCP',
        jnt: 'SS-JNT',
        anteraja: 'SS-ANTR',
        pos: 'SS-POS',
      }[selectedCourierCode.value] || 'SS-LOG'

    const timestampPart = Date.now().toString().slice(-6)
    const randomPart = Math.floor(1000 + Math.random() * 9000).toString()
    trackingNumberInput.value = `${prefix}-${timestampPart}${randomPart}`
  }

  const fetchAdminTracking = async () => {
    if (!order.value?.tracking_number) {
      adminCheckpoints.value = []
      return
    }
    try {
      const res = await $fetch<{ success: boolean; data: { checkpoints: ShippingCheckpoint[] } }>(
        `/api/orders/${orderId}/tracking`,
      )
      if (res?.data?.checkpoints) {
        adminCheckpoints.value = res.data.checkpoints
      }
    } catch {
      adminCheckpoints.value = []
    }
  }

  const fetchOrderDetail = async () => {
    loading.value = true
    errorMessage.value = ''
    try {
      const res = await $fetch<{ status: string; data: Order }>(`/api/orders/${orderId}`)
      order.value = res.data
      await fetchAdminTracking()
    } catch (err: unknown) {
      const fetchErr = err as { data?: { message?: string } }
      errorMessage.value = fetchErr.data?.message || 'Gagal memuat detail pesanan.'
    } finally {
      loading.value = false
    }
  }

  const hasPendingRefundRequest = computed(
    () => order.value?.status === 'paid' && order.value?.refund_request?.status === 'pending',
  )

  const availableTransitions = computed<OrderStatus[]>(() => {
    if (!order.value) return []
    return getAvailableAdminTransitions(order.value.status)
  })

  const openTransitionModal = (status: OrderStatus) => {
    targetStatus.value = status
    updateReason.value =
      status === 'refunded' && order.value?.refund_request?.status === 'pending'
        ? order.value.refund_request.reason
        : ''
    if (status === 'shipped') {
      selectedCourierCode.value = (order.value?.courier_code as CourierCode) || 'jne'
      trackingNumberInput.value = order.value?.tracking_number || ''
      if (!trackingNumberInput.value) {
        handleAutoGenerateTracking()
      }
    }
    isConfirmModalOpen.value = true
  }

  const openRejectRefundModal = () => {
    rejectRefundReason.value = ''
    isRejectRefundModalOpen.value = true
  }

  const confirmRejectRefund = async () => {
    const trimmed = rejectRefundReason.value.trim()
    if (trimmed.length < 10 || rejectingRefund.value) return
    rejectingRefund.value = true
    try {
      await $fetch(`/api/orders/${orderId}/reject-refund`, {
        method: 'POST',
        body: { reason: trimmed },
      })
      toast.show({
        title: 'Pengajuan Ditolak',
        message: 'Pengajuan refund ditolak; pesanan siap dikirim.',
        tone: 'success',
      })
      isRejectRefundModalOpen.value = false
      await fetchOrderDetail()
    } catch (err: unknown) {
      const fetchErr = err as { data?: { message?: string } }
      toast.show({
        title: 'Gagal Menolak',
        message: fetchErr.data?.message || 'Gagal menolak pengajuan refund.',
        tone: 'error',
      })
    } finally {
      rejectingRefund.value = false
    }
  }

  const confirmStatusChange = async () => {
    if (!targetStatus.value) return

    updating.value = true
    try {
      if (targetStatus.value === 'refunded') {
        await $fetch(`/api/orders/${orderId}/refund`, {
          method: 'POST',
          body: {
            reason: updateReason.value || undefined,
          },
        })
      } else {
        await $fetch(`/api/orders/${orderId}/status`, {
          method: 'PUT',
          body: {
            status: targetStatus.value,
            reason: updateReason.value || undefined,
            courier_code: targetStatus.value === 'shipped' ? selectedCourierCode.value : undefined,
            courier_name: targetStatus.value === 'shipped' ? selectedCourierName.value : undefined,
            tracking_number:
              targetStatus.value === 'shipped' ? trackingNumberInput.value.trim() : undefined,
          },
        })
      }

      toast.show({
        title: 'Status Diperbarui',
        message: `Status pesanan berhasil diubah menjadi ${targetStatus.value}.`,
        tone: 'success',
      })

      isConfirmModalOpen.value = false
      await fetchOrderDetail()
    } catch (err: unknown) {
      const fetchErr = err as { data?: { message?: string } }
      toast.show({
        title: 'Gagal Memperbarui',
        message: fetchErr.data?.message || 'Terjadi kesalahan sistem saat memperbarui status.',
        tone: 'error',
      })
    } finally {
      updating.value = false
    }
  }

  const confirmVariant = computed(() => {
    if (targetStatus.value === 'cancelled' || targetStatus.value === 'refunded') {
      return 'danger' as const
    }
    if (targetStatus.value === 'shipped') {
      return 'accent' as const
    }
    return 'primary' as const
  })

  const simulatingTracking = ref(false)
  const handleSimulateTracking = async () => {
    if (simulatingTracking.value) return
    simulatingTracking.value = true
    try {
      const res = await $fetch<{ message: string }>(
        `/api/admin/orders/${orderId}/simulate-tracking`,
        { method: 'POST', body: { mode: 'all' } },
      )
      toast.show({ title: 'Simulasi Berhasil', message: res.message, tone: 'success' })
      await fetchOrderDetail()
    } catch (err: unknown) {
      const fetchErr = err as { data?: { message?: string } }
      toast.show({
        title: 'Gagal Simulasi',
        message: fetchErr.data?.message || 'Gagal memproses simulasi perjalanan kurir.',
        tone: 'error',
      })
    } finally {
      simulatingTracking.value = false
    }
  }

  onMounted(() => {
    fetchOrderDetail()
  })

  return {
    order,
    loading,
    updating,
    simulatingTracking,
    handleSimulateTracking,
    errorMessage,
    isConfirmModalOpen,
    targetStatus,
    updateReason,
    isRejectRefundModalOpen,
    rejectRefundReason,
    rejectingRefund,
    hasPendingRefundRequest,
    selectedCourierCode,
    trackingNumberInput,
    adminCheckpoints,
    courierOptions,
    selectedCourierName,
    availableTransitions,
    confirmVariant,
    handleAutoGenerateTracking,
    fetchOrderDetail,
    openTransitionModal,
    openRejectRefundModal,
    confirmRejectRefund,
    confirmStatusChange,
    getStatusBadge: getAdminOrderStatusBadge,
    getTransitionLabel: getAdminOrderTransitionLabel,
    getTransitionBtnVariant: getAdminOrderTransitionBtnVariant,
    formatDate: formatAdminOrderDate,
  }
}
