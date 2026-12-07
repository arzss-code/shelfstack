<script setup lang="ts">
import type { PaidRefundRequestState } from '~/composables/usePaidOrderRefundRequest'
import UiButton from '~/components/ui/UiButton.vue'
import { formatRefundFailureReason, isAdminRejectedRefund } from '~~/shared/schemas/refund-request'

defineProps<{
  paidRefundRequest?: PaidRefundRequestState | null
}>()

defineEmits<{
  openPaidRefundModal: []
}>()
</script>

<template>
  <div class="space-y-2 pt-2">
    <div
      v-if="paidRefundRequest?.status === 'pending'"
      class="rounded-card border border-brand-warning-edge bg-brand-warning-tint px-3.5 py-2.5 text-xs font-medium text-brand-warning-text space-y-1"
    >
      <p class="m-0 font-semibold">Pengajuan Pembatalan &amp; Refund Sedang Ditinjau Admin</p>
      <p v-if="paidRefundRequest.reason" class="m-0 text-[11px] opacity-90">
        Alasan: "{{ paidRefundRequest.reason }}"
      </p>
    </div>
    <div
      v-else-if="isAdminRejectedRefund(paidRefundRequest)"
      class="rounded-card border border-brand-danger-edge bg-brand-danger-tint px-3.5 py-2.5 text-xs text-brand-danger-text space-y-1"
    >
      <p class="m-0 font-semibold">Pengajuan Pembatalan Ditolak Admin</p>
      <p class="m-0 text-[11px] leading-relaxed">
        {{
          formatRefundFailureReason(paidRefundRequest?.failure_reason) ||
          'Pesanan sedang dipersiapkan untuk segera diserahkan ke kurir.'
        }}
      </p>
    </div>
    <UiButton
      v-else
      variant="outline"
      size="sm"
      class="w-full justify-center text-xs !text-brand-danger-text !border-brand-danger-edge hover:!bg-brand-danger-tint"
      icon="pi-times-circle"
      @click="$emit('openPaidRefundModal')"
    >
      Ajukan Pembatalan &amp; Refund
    </UiButton>
  </div>
</template>
