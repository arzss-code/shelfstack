<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import UiCard from '~/components/ui/UiCard.vue'
import UiBadge from '~/components/ui/UiBadge.vue'
import UiButton from '~/components/ui/UiButton.vue'
import UiAlert from '~/components/ui/UiAlert.vue'
import OrderReturnStepper from '~/components/orders/OrderReturnStepper.vue'
import OrderReturnTrackingPanel from '~/components/orders/OrderReturnTrackingPanel.vue'
import type { ReturnRequestItem } from '~~/shared/schemas/return-request'
import {
  RETURN_REASON_LABELS,
  RETURN_SOLUTION_LABELS,
  RETURN_STATUS_MAP,
} from '~~/shared/utils/return-request'
import { useReturnRequest } from '~/composables/useReturnRequest'
import { useUiConfirm } from '~/composables/useUiConfirm'

interface Props {
  ticket: ReturnRequestItem
  orderId: string
  canReapply?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  canReapply: false,
})

const emit = defineEmits<{
  refetch: []
  reapply: []
}>()

const { isSubmitting, cancelReturnRequest } = useReturnRequest()
const confirm = useUiConfirm()
const failedProofIndices = ref<number[]>([])

watch(
  () => props.ticket.id,
  () => {
    failedProofIndices.value = []
  },
)

const statusMeta = computed(() => RETURN_STATUS_MAP[props.ticket.status])

const markProofFailed = (idx: number) => {
  if (!failedProofIndices.value.includes(idx)) {
    failedProofIndices.value.push(idx)
  }
}

const handleCancelRequest = () => {
  confirm.require({
    header: 'Batalkan Pengajuan Retur',
    message:
      'Apakah Anda yakin ingin membatalkan tiket pengajuan retur ini? Anda tetap dapat mengajukan ulang selama masa garansi 7 hari masih berlaku.',
    tone: 'danger',
    acceptLabel: 'Ya, Batalkan Tiket',
    rejectLabel: 'Kembali',
    accept: async () => {
      const cancelled = await cancelReturnRequest(props.orderId)
      if (cancelled) {
        emit('refetch')
      }
    },
  })
}
</script>

<template>
  <UiCard class="border-brand-hair bg-brand-canvas p-4 sm:p-5">
    <!-- Header: Status & Solusi -->
    <div
      class="flex flex-wrap items-center justify-between gap-3 border-b border-brand-hairsoft pb-3.5"
    >
      <div class="flex items-center gap-2">
        <span
          class="flex h-7 w-7 items-center justify-center rounded-full bg-brand-canvas-soft text-brand-ink text-sm"
        >
          <i class="pi pi-replay" aria-hidden="true" />
        </span>
        <div>
          <h3 class="m-0 text-sm font-bold text-brand-ink">Status Klaim Garansi &amp; Retur</h3>
          <p class="m-0 text-[11px] text-brand-muted">
            Tiket #{{ ticket.id.slice(0, 8).toUpperCase() }} •
            {{ RETURN_SOLUTION_LABELS[ticket.solution_type] }}
          </p>
        </div>
      </div>

      <UiBadge v-if="statusMeta" :label="statusMeta.label" :variant="statusMeta.tone" />
    </div>

    <!-- Stepper 4 Tahap (Jika bukan rejected/cancelled) -->
    <OrderReturnStepper
      v-if="ticket.status !== 'rejected' && ticket.status !== 'cancelled'"
      :current-step="statusMeta.step"
    />

    <!-- Informasi Detail Tiket -->
    <div class="space-y-3.5 pt-3.5 text-xs text-brand-ink">
      <div class="rounded-card bg-brand-canvas-soft p-3 leading-relaxed">
        <p class="m-0 font-medium text-brand-muted text-[11px]">Kendala yang Dilaporkan:</p>
        <p class="m-0 mt-0.5 font-semibold text-brand-ink">
          {{ RETURN_REASON_LABELS[ticket.reason_type] }}
        </p>
        <p class="m-0 mt-1 text-brand-muted">"{{ ticket.customer_notes }}"</p>

        <div
          v-if="ticket.proof_image_urls && ticket.proof_image_urls.length > 0"
          class="mt-2.5 flex flex-wrap gap-2"
        >
          <template v-for="(url, idx) in ticket.proof_image_urls" :key="`${ticket.id}-${idx}`">
            <a
              v-if="!failedProofIndices.includes(idx)"
              :href="url"
              target="_blank"
              rel="noopener noreferrer"
              class="block h-14 w-14 overflow-hidden rounded-field border border-brand-hair bg-brand-canvas hover:border-brand-ink transition-colors"
            >
              <img
                :src="url"
                alt="Foto bukti retur"
                class="h-full w-full object-cover"
                @error="markProofFailed(idx)"
              />
            </a>
            <div
              v-else
              class="flex h-14 w-14 flex-col items-center justify-center rounded-field border border-dashed border-brand-hair bg-brand-canvas text-[10px] text-brand-muted"
            >
              <i class="pi pi-image text-xs" aria-hidden="true" />
            </div>
          </template>
        </div>
      </div>

      <!-- Aksi Pembatalan oleh Pelanggan saat Status: Requested -->
      <div
        v-if="ticket.status === 'requested'"
        class="flex flex-wrap items-center justify-between gap-2 rounded-card border border-brand-hairsoft bg-brand-canvas-soft/60 px-3 py-2.5"
      >
        <p class="m-0 text-[11px] text-brand-muted">
          Tim kami sedang meninjau pengajuan Anda. Ingin mengubah alasan atau bukti?
        </p>
        <UiButton
          size="xs"
          variant="danger"
          class="shrink-0"
          :loading="isSubmitting"
          @click="handleCancelRequest"
        >
          Batalkan Pengajuan
        </UiButton>
      </div>

      <!-- Jika Status: Cancelled -->
      <UiAlert v-if="ticket.status === 'cancelled'" tone="info" title="Pengajuan Dibatalkan">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <p class="m-0">Tiket retur ini telah Anda batalkan.</p>
          <UiButton v-if="canReapply" size="xs" variant="outline" @click="emit('reapply')">
            Ajukan Klaim Ulang
          </UiButton>
        </div>
      </UiAlert>

      <!-- Jika Status: Rejected -->
      <UiAlert
        v-if="ticket.status === 'rejected'"
        tone="danger"
        title="Klaim Tidak Dapat Disetujui"
      >
        <div class="space-y-2 text-xs">
          <p class="m-0">
            {{
              ticket.admin_notes ||
              'Pengajuan garansi retur tidak memenuhi syarat inspeksi administratif.'
            }}
          </p>
          <UiButton v-if="canReapply" size="xs" variant="outline" @click="emit('reapply')">
            Ajukan Klaim Ulang
          </UiButton>
        </div>
      </UiAlert>

      <!-- Jika Status: Item Received -->
      <UiAlert v-if="ticket.status === 'item_received'" tone="info" title="Unit Tiba di Gudang">
        <p class="m-0 text-xs">
          Paket pengembalian Anda telah sampai di gudang sentral Semarang dan sedang melewati
          pemeriksaan teknisi.
        </p>
      </UiAlert>

      <!-- Jika Status: Completed -->
      <UiAlert v-if="ticket.status === 'completed'" tone="success" title="Resolusi Tuntas">
        <div class="space-y-1 text-xs">
          <p class="m-0">Klaim garansi Anda telah selesai diproses dengan sukses.</p>
          <p v-if="ticket.replacement_tracking_number" class="m-0 font-medium">
            Pengiriman unit pengganti:
            <span class="font-bold">{{
              ticket.replacement_courier?.toUpperCase() || 'KURIR'
            }}</span>
            (Resi:
            <span class="font-display tabular-nums font-bold">{{
              ticket.replacement_tracking_number
            }}</span
            >)
          </p>
        </div>
      </UiAlert>

      <!-- Jika Status: Approved -> Alamat Gudang & Input Resi Kirim Balik -->
      <OrderReturnTrackingPanel
        v-if="ticket.status === 'approved'"
        :ticket="ticket"
        :order-id="orderId"
        @submitted="emit('refetch')"
      />
    </div>
  </UiCard>
</template>
