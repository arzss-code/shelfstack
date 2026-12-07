<script setup lang="ts">
import { ref } from 'vue'
import UiButton from '~/components/ui/UiButton.vue'
import UiInput from '~/components/ui/UiInput.vue'
import UiSelect from '~/components/ui/UiSelect.vue'
import UiAlert from '~/components/ui/UiAlert.vue'
import type { ReturnRequestItem } from '~~/shared/schemas/return-request'
import {
  RETURN_COURIER_OPTIONS,
  SHELFSTACK_WAREHOUSE_DESTINATION,
} from '~~/shared/utils/return-request'
import { useReturnRequest } from '~/composables/useReturnRequest'

const props = defineProps<{
  ticket: ReturnRequestItem
  orderId: string
}>()

const emit = defineEmits<{
  submitted: []
}>()

const { isSubmitting, submitReturnTracking } = useReturnRequest()

const returnCourier = ref('jne')
const returnTrackingNumber = ref('')
const trackingFormError = ref<string | null>(null)

const handleSaveTracking = async () => {
  trackingFormError.value = null
  const courier = returnCourier.value.trim()
  const tracking = returnTrackingNumber.value.trim()

  if (!tracking || tracking.length < 5) {
    trackingFormError.value = 'Nomor resi minimal 5 karakter.'
    return
  }

  const success = await submitReturnTracking(props.orderId, {
    return_courier: courier,
    return_tracking_number: tracking,
  })

  if (success) {
    emit('submitted')
  }
}
</script>

<template>
  <div class="space-y-4 pt-1">
    <!-- Alamat Gudang -->
    <div
      class="rounded-card border border-brand-accent/20 bg-brand-accent-tint p-3.5 leading-relaxed"
    >
      <div class="flex items-center gap-2 font-bold text-brand-accent mb-1">
        <i class="pi pi-map-marker text-xs" aria-hidden="true" />
        <span>Alamat Pengiriman Balik ke Gudang</span>
      </div>
      <p class="m-0 font-semibold text-brand-ink">
        {{ SHELFSTACK_WAREHOUSE_DESTINATION.facility_name }}
      </p>
      <p class="m-0 text-brand-muted text-[11px]">
        {{ SHELFSTACK_WAREHOUSE_DESTINATION.recipient_name }} ({{
          SHELFSTACK_WAREHOUSE_DESTINATION.contact_phone
        }})
      </p>
      <p class="m-0 text-brand-muted text-[11px]">
        {{ SHELFSTACK_WAREHOUSE_DESTINATION.street_address }},
        {{ SHELFSTACK_WAREHOUSE_DESTINATION.city }},
        {{ SHELFSTACK_WAREHOUSE_DESTINATION.province }}
        {{ SHELFSTACK_WAREHOUSE_DESTINATION.postal_code }}
      </p>
    </div>

    <!-- Jika Resi Sudah Ada -->
    <div
      v-if="ticket.return_tracking_number"
      class="rounded-card border border-brand-hair bg-brand-canvas-soft p-3"
    >
      <p class="m-0 text-[11px] font-medium text-brand-muted">Resi Pengiriman Balik Anda:</p>
      <p class="m-0 mt-0.5 font-bold text-brand-ink font-display tabular-nums">
        {{ ticket.return_courier?.toUpperCase() }} - {{ ticket.return_tracking_number }}
      </p>
      <p class="m-0 mt-1 text-[11px] text-brand-muted">
        Paket sedang dalam perjalanan. Sistem akan otomatis memperbarui status saat paket sampai di
        gudang.
      </p>
    </div>

    <!-- Jika Resi Belum Diinput: Form Input Resi -->
    <div v-else class="space-y-3 rounded-card border border-brand-hair p-3.5">
      <div class="flex items-center justify-between">
        <h4 class="m-0 text-xs font-bold text-brand-ink">Konfirmasi Nomor Resi Pengiriman</h4>
        <span class="text-[10px] text-brand-muted">Wajib diisi setelah paket dikirim</span>
      </div>

      <UiAlert v-if="trackingFormError" tone="danger">
        {{ trackingFormError }}
      </UiAlert>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            for="return-courier-select"
            class="block text-[11px] font-medium text-brand-muted mb-1"
          >
            Pilih Ekspedisi Kurir
          </label>
          <UiSelect
            id="return-courier-select"
            v-model="returnCourier"
            :options="RETURN_COURIER_OPTIONS"
          />
        </div>

        <div>
          <label
            for="return-tracking-input"
            class="block text-[11px] font-medium text-brand-muted mb-1"
          >
            Nomor Resi Paket
          </label>
          <UiInput
            id="return-tracking-input"
            v-model="returnTrackingNumber"
            placeholder="Contoh: JNE0123456789"
          />
        </div>
      </div>

      <div class="flex justify-end pt-1">
        <UiButton
          size="sm"
          variant="primary"
          :loading="isSubmitting"
          :disabled="returnTrackingNumber.trim().length < 5"
          @click="handleSaveTracking"
        >
          Simpan Nomor Resi
        </UiButton>
      </div>
    </div>
  </div>
</template>
