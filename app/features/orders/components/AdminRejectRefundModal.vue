<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  visible: boolean
  reason: string
  submitting: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:reason': [value: string]
  confirm: []
}>()

const isValidReason = computed(() => props.reason.trim().length >= 10)
</script>

<template>
  <UiModal
    :visible="visible"
    title="Tolak Pengajuan Pembatalan"
    size="sm"
    @update:visible="emit('update:visible', $event)"
  >
    <p class="m-0 text-xs leading-relaxed text-brand-muted">
      Berikan alasan yang jelas kepada pelanggan mengapa pengajuan pembatalan &amp; refund tidak
      dapat dipenuhi (misalnya pesanan sudah dikemas untuk diserahkan ke kurir).
    </p>

    <UiTextarea
      :model-value="reason"
      class="mt-4"
      label="Alasan Penolakan (Min. 10 karakter)"
      placeholder="Contoh: Pesanan sudah selesai dikemas dan siap diserahkan ke kurir."
      :rows="3"
      @update:model-value="emit('update:reason', $event)"
    />

    <p
      v-if="reason.length > 0 && !isValidReason"
      class="mt-1.5 m-0 text-[11px] text-brand-danger-text"
    >
      Minimal 10 karakter agar alasan penolakan jelas bagi pelanggan.
    </p>

    <template #footer>
      <UiButton
        variant="secondary"
        size="sm"
        :disabled="submitting"
        @click="emit('update:visible', false)"
      >
        Batal
      </UiButton>
      <UiButton
        variant="danger"
        size="sm"
        :loading="submitting"
        :disabled="!isValidReason"
        data-testid="confirm-reject-refund-btn"
        @click="emit('confirm')"
      >
        Tolak &amp; Lanjutkan Kirim
      </UiButton>
    </template>
  </UiModal>
</template>
