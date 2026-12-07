<script setup lang="ts">
import type { Order, OrderRefundRequest } from '~/types/order'
import { formatRupiah } from '~/utils/format'
import {
  formatRefundFailureReason,
  isAdminRejectedRefund,
  isGatewayRefundFailure,
} from '~~/shared/schemas/refund-request'

defineProps<{
  order: Order
  refundRequest: OrderRefundRequest
  updating: boolean
  formatDate: (dateStr?: string | null) => string
}>()

const emit = defineEmits<{
  approveRefund: []
  openRejectModal: []
}>()
</script>

<template>
  <!-- 1. Pending Customer Cancellation / Refund Review -->
  <section
    v-if="order.status === 'paid' && refundRequest.status === 'pending'"
    data-testid="admin-refund-review-banner"
    aria-label="Tinjauan pengajuan pembatalan dan refund"
    class="rounded-card border border-brand-warning-edge bg-brand-warning-tint p-5 shadow-whisper"
  >
    <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div class="min-w-0 space-y-2">
        <div class="flex flex-wrap items-center gap-2">
          <UiBadge variant="warning" label="Perlu Tinjauan Admin" />
          <span class="text-xs font-medium text-brand-warning-text tabular-nums">
            Nominal Refund: {{ formatRupiah(refundRequest.amount_cents / 100) }}
          </span>
        </div>
        <h2 class="m-0 font-display text-base font-bold text-brand-ink">
          Pelanggan Mengajukan Pembatalan &amp; Refund
        </h2>
        <p
          class="m-0 rounded-lg border border-brand-warning-edge/60 bg-brand-canvas px-3.5 py-2.5 text-xs leading-relaxed text-brand-ink"
        >
          Alasan pelanggan: "{{ refundRequest.reason }}"
        </p>
        <p class="m-0 text-xs text-brand-warning-text">
          Pengiriman dikunci sementara hingga pengajuan ini disetujui atau ditolak. Diajukan pada
          {{ formatDate(refundRequest.created_at) }}.
        </p>
      </div>

      <div class="flex shrink-0 flex-wrap items-center gap-2 lg:pt-1">
        <UiButton
          variant="outline"
          size="sm"
          icon="pi-times"
          :disabled="updating"
          data-testid="admin-reject-refund-btn"
          @click="emit('openRejectModal')"
        >
          Tolak Pengajuan
        </UiButton>
        <UiButton
          variant="danger"
          size="sm"
          icon="pi-check"
          :disabled="updating"
          data-testid="admin-approve-refund-btn"
          @click="emit('approveRefund')"
        >
          Setujui &amp; Refund
        </UiButton>
      </div>
    </div>
  </section>

  <!-- 2. Previously Rejected Request Audit Trail -->
  <section
    v-else-if="isAdminRejectedRefund(refundRequest)"
    data-testid="admin-refund-rejected-note"
    aria-label="Riwayat penolakan pengajuan refund"
    class="flex flex-col gap-1.5 rounded-card border border-brand-hair bg-brand-canvas-soft px-5 py-3.5 text-xs text-brand-muted sm:flex-row sm:items-center sm:justify-between"
  >
    <div class="min-w-0 space-y-0.5">
      <p class="m-0 font-semibold text-brand-ink">Pengajuan Pembatalan Sebelumnya Ditolak Admin</p>
      <p class="m-0 truncate">
        Alasan:
        {{
          formatRefundFailureReason(refundRequest.failure_reason) ||
          'Pesanan tetap dilanjutkan ke proses pengiriman.'
        }}
      </p>
    </div>
    <span class="shrink-0 tabular-nums text-[11px] text-brand-faint">
      {{ formatDate(refundRequest.processed_at || refundRequest.updated_at) }}
    </span>
  </section>

  <!-- 2b. Gateway failure retry notice -->
  <section
    v-else-if="
      refundRequest.status === 'failed' && isGatewayRefundFailure(refundRequest.failure_reason)
    "
    data-testid="admin-refund-gateway-error-note"
    aria-label="Kegagalan gateway pada percobaan refund sebelumnya"
    class="flex flex-col gap-1.5 rounded-card border border-brand-warning-edge bg-brand-warning-tint px-5 py-3.5 text-xs text-brand-warning-text sm:flex-row sm:items-center sm:justify-between"
  >
    <div class="min-w-0 space-y-0.5">
      <p class="m-0 font-semibold text-brand-ink">Percobaan Refund Gateway Sebelumnya Gagal</p>
      <p class="m-0 truncate">
        Kendala gateway:
        {{
          formatRefundFailureReason(refundRequest.failure_reason) ||
          'Payment gateway tidak merespons. Admin dapat mencoba proses refund ulang.'
        }}
      </p>
    </div>
    <span class="shrink-0 tabular-nums text-[11px] text-brand-faint">
      {{ formatDate(refundRequest.processed_at || refundRequest.updated_at) }}
    </span>
  </section>

  <!-- 3. Completed Refund Confirmation -->
  <section
    v-else-if="refundRequest.status === 'succeeded' || order.status === 'refunded'"
    data-testid="admin-refund-succeeded-note"
    aria-label="Informasi dana dikembalikan"
    class="flex flex-col gap-1.5 rounded-card border border-brand-danger-edge bg-brand-danger-tint px-5 py-3.5 text-xs text-brand-danger-text sm:flex-row sm:items-center sm:justify-between"
  >
    <div class="min-w-0 space-y-0.5">
      <p class="m-0 font-semibold">
        Dana Sebesar {{ formatRupiah(refundRequest.amount_cents / 100) }} Telah Dikembalikan
      </p>
      <p class="m-0 truncate opacity-90">Alasan: {{ refundRequest.reason }}</p>
    </div>
    <span class="shrink-0 tabular-nums text-[11px] opacity-80">
      {{ formatDate(refundRequest.processed_at || refundRequest.updated_at) }}
    </span>
  </section>
</template>
