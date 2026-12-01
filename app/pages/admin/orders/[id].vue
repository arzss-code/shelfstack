<script setup lang="ts">
import { computed, ref } from 'vue'
import OrderTrackingTimeline from '~/components/orders/OrderTrackingTimeline.vue'
import AdminOrderStatusModal from '~/features/orders/components/AdminOrderStatusModal.vue'
import AdminOrderItemsCard from '~/features/orders/components/AdminOrderItemsCard.vue'
import AdminOrderCustomerCard from '~/features/orders/components/AdminOrderCustomerCard.vue'
import AdminShippingLabelModal from '~/features/orders/components/AdminShippingLabelModal.vue'
import OrderInvoiceModal from '~/features/orders/components/OrderInvoiceModal.vue'
import AdminEmailPreviewModal from '~/components/admin/AdminEmailPreviewModal.vue'
import AdminAddCheckpointModal from '~/components/admin/orders/AdminAddCheckpointModal.vue'
import AdminRefundReviewBanner from '~/features/orders/components/AdminRefundReviewBanner.vue'
import AdminRejectRefundModal from '~/features/orders/components/AdminRejectRefundModal.vue'

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
  key: (route) => route.fullPath,
})

const route = useRoute()
const orderId = computed(() => route.params.id as string)

const isShippingLabelOpen = ref(false)
const isInvoiceModalOpen = ref(false)
const isEmailPreviewOpen = ref(false)
const isAddCheckpointOpen = ref(false)

const {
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
  availableTransitions,
  confirmVariant,
  handleAutoGenerateTracking,
  fetchOrderDetail,
  openTransitionModal,
  openRejectRefundModal,
  confirmRejectRefund,
  confirmStatusChange,
  getStatusBadge,
  getTransitionLabel,
  getTransitionBtnVariant,
  formatDate,
} = useAdminOrderDetail(orderId.value)

const visibleHeaderTransitions = computed(() => {
  if (hasPendingRefundRequest.value) {
    return availableTransitions.value.filter((t) => t !== 'refunded')
  }
  return availableTransitions.value
})

useSeoMeta({
  title: computed(() => `Detail Pesanan #${orderId.value.slice(0, 8)} - Admin ShelfStack`),
})
</script>

<template>
  <div class="space-y-6">
    <!-- Loading State -->
    <div v-if="loading" class="space-y-4 py-6">
      <div class="h-10 w-64 animate-pulse rounded bg-brand-hairsoft" />
      <div class="h-48 w-full animate-pulse rounded-card bg-brand-hairsoft" />
    </div>

    <!-- Error State -->
    <UiAlert
      v-else-if="errorMessage"
      variant="danger"
      title="Gagal Memuat Pesanan"
      class="mx-auto max-w-md"
    >
      <p class="m-0 font-medium">{{ errorMessage }}</p>
      <UiButton variant="secondary" size="sm" class="mt-3" @click="fetchOrderDetail">
        Coba Lagi
      </UiButton>
    </UiAlert>

    <!-- Content State -->
    <div v-else-if="order" class="space-y-6">
      <!-- Header Banner: Order Identity + Grouped Document Tools & State Actions -->
      <header
        class="flex flex-col gap-4 rounded-card border border-brand-hair bg-brand-canvas-soft p-5 shadow-whisper xl:flex-row xl:items-center xl:justify-between"
      >
        <div class="min-w-0 space-y-2">
          <div class="flex flex-wrap items-center gap-2.5">
            <h1
              class="m-0 font-display text-xl font-bold tracking-tight text-brand-ink sm:text-2xl tabular-nums"
            >
              Pesanan #{{ order.id.slice(0, 8).toUpperCase() }}
            </h1>
            <UiBadge
              :label="getStatusBadge(order.status).label"
              :variant="getStatusBadge(order.status).variant"
              class="shrink-0"
            />
            <UiBadge
              v-if="hasPendingRefundRequest"
              variant="warning"
              label="Menunggu Review Pembatalan"
              class="shrink-0"
            />
          </div>
          <p class="m-0 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-brand-muted">
            <span class="break-all text-brand-faint">ID: {{ order.id }}</span>
            <span class="hidden sm:inline text-brand-hair">·</span>
            <span>Dibuat pada {{ formatDate(order.created_at) }}</span>
          </p>
        </div>

        <div class="flex min-w-0 max-w-full flex-wrap items-center gap-3 xl:justify-end">
          <!-- Secondary Document Utilities Grouped Together -->
          <div
            role="group"
            aria-label="Dokumen pesanan"
            class="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-brand-hair bg-brand-canvas p-1"
          >
            <UiButton
              v-if="['paid', 'shipped', 'completed'].includes(order.status)"
              variant="secondary"
              size="xs"
              icon="pi-tag"
              @click="isShippingLabelOpen = true"
            >
              Label Resi
            </UiButton>
            <UiButton
              v-if="['paid', 'shipped', 'completed'].includes(order.status)"
              variant="secondary"
              size="xs"
              icon="pi-print"
              @click="isInvoiceModalOpen = true"
            >
              Invoice
            </UiButton>
            <UiButton
              variant="secondary"
              size="xs"
              icon="pi-envelope"
              @click="isEmailPreviewOpen = true"
            >
              Pratinjau Email
            </UiButton>
          </div>

          <!-- Primary Fulfillment & Transition Controls -->
          <div v-if="visibleHeaderTransitions.length > 0" class="flex flex-wrap items-center gap-2">
            <UiButton
              v-for="target in visibleHeaderTransitions"
              :key="target"
              :variant="getTransitionBtnVariant(target)"
              size="sm"
              class="font-semibold"
              :disabled="target === 'shipped' && hasPendingRefundRequest"
              :title="
                target === 'shipped' && hasPendingRefundRequest
                  ? 'Tinjau pengajuan pembatalan pelanggan sebelum mengirim pesanan.'
                  : undefined
              "
              @click="openTransitionModal(target)"
            >
              {{ getTransitionLabel(target) }}
            </UiButton>
          </div>
          <span v-else class="text-xs font-medium italic text-brand-muted">
            Status Final (Tidak dapat diubah)
          </span>
        </div>
      </header>

      <!-- Priority Customer Refund Review Banner / Audit Trail -->
      <AdminRefundReviewBanner
        v-if="order.refund_request"
        :order="order"
        :refund-request="order.refund_request"
        :updating="updating || rejectingRefund"
        :format-date="formatDate"
        @approve-refund="openTransitionModal('refunded')"
        @open-reject-modal="openRejectRefundModal"
      />

      <!-- Aligned 2-Column Layout matching customer order view (8/4 grid) -->
      <div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <!-- Main Column: Product Breakdown & Logistics Timeline -->
        <div class="space-y-6 lg:col-span-8 min-w-0">
          <AdminOrderItemsCard :items="order.items" :total-cents="order.total_cents" />

          <!-- Tracking & Logistics Timeline Card (if shipped or completed) -->
          <section v-if="order.tracking_number" class="space-y-3 min-w-0">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="m-0 font-display text-base font-bold text-brand-ink">
                Linimasa Pengiriman &amp; Ekspedisi
              </h2>
              <div class="flex flex-wrap items-center gap-2">
                <UiButton
                  v-if="order.status === 'shipped'"
                  variant="outline"
                  size="sm"
                  icon="pi-play"
                  :loading="simulatingTracking"
                  @click="handleSimulateTracking"
                >
                  Simulasi Kurir
                </UiButton>
                <UiButton
                  variant="secondary"
                  size="sm"
                  icon="pi-plus"
                  @click="isAddCheckpointOpen = true"
                >
                  Tambah Checkpoint
                </UiButton>
              </div>
            </div>
            <OrderTrackingTimeline
              :tracking-number="order.tracking_number"
              :courier-name="order.courier_name || 'JNE Express'"
              :status="order.status"
              :destination-city="order.address?.city"
              :checkpoints="adminCheckpoints"
            />
          </section>
        </div>

        <!-- Sidebar Column: Delivery & Financial Breakdown -->
        <div class="lg:col-span-4 min-w-0">
          <AdminOrderCustomerCard :order="order" :format-date="formatDate" />
        </div>
      </div>
    </div>

    <!-- Confirm Transition Modal -->
    <AdminOrderStatusModal
      v-model:visible="isConfirmModalOpen"
      v-model:selected-courier-code="selectedCourierCode"
      v-model:tracking-number-input="trackingNumberInput"
      v-model:update-reason="updateReason"
      :target-status="targetStatus"
      :courier-options="courierOptions"
      :updating="updating"
      :confirm-variant="confirmVariant"
      @auto-generate-tracking="handleAutoGenerateTracking"
      @confirm="confirmStatusChange"
    />

    <!-- Reject Customer Refund Request Modal -->
    <AdminRejectRefundModal
      v-model:visible="isRejectRefundModalOpen"
      v-model:reason="rejectRefundReason"
      :submitting="rejectingRefund"
      @confirm="confirmRejectRefund"
    />

    <!-- Shipping Waybill & Invoice Modals -->
    <template v-if="order">
      <AdminShippingLabelModal v-model:visible="isShippingLabelOpen" :order="order" />
      <OrderInvoiceModal v-model:visible="isInvoiceModalOpen" :order="order" />
      <AdminEmailPreviewModal
        :show="isEmailPreviewOpen"
        :order="order"
        @close="isEmailPreviewOpen = false"
      />
      <AdminAddCheckpointModal
        v-if="order.tracking_number"
        v-model:visible="isAddCheckpointOpen"
        :order-id="order.id"
        :tracking-number="order.tracking_number"
        @checkpoint-added="fetchOrderDetail"
      />
    </template>
  </div>
</template>
