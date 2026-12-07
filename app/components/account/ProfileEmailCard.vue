<script setup lang="ts">
import { ref } from 'vue'
import UiAlert from '~/components/ui/UiAlert.vue'
import UiInput from '~/components/ui/UiInput.vue'
import UiButton from '~/components/ui/UiButton.vue'

defineProps<{
  currentEmail?: string | null
  emailNotice?: string
  emailError?: string
  isUpdatingEmail: boolean
}>()

const emit = defineEmits<{
  updateEmail: [newEmail: string]
}>()

const newEmail = ref('')

const handleUpdate = () => {
  if (newEmail.value.trim()) {
    emit('updateEmail', newEmail.value.trim())
  }
}
</script>

<template>
  <UiCard surface="shop">
    <div class="flex items-center gap-2 mb-1">
      <i class="pi pi-envelope text-brand-muted text-sm" />
      <h2 class="text-base font-display font-bold text-brand-ink m-0">
        Kontak Pribadi &amp; Email
      </h2>
    </div>
    <p class="text-xs text-brand-muted mb-4">
      Alamat email utama digunakan untuk login, verifikasi keamanan, dan notifikasi transaksi
      belanja.
    </p>

    <UiAlert v-if="emailNotice" variant="info" class="mb-4">{{ emailNotice }}</UiAlert>

    <div class="space-y-4 max-w-lg">
      <div
        class="p-3.5 rounded-[18px] bg-brand-canvas-soft/80 ring-1 ring-inset ring-brand-hairsoft flex items-center justify-between gap-3"
      >
        <div>
          <span class="text-[11px] text-brand-muted block font-medium"
            >Alamat Email Terdaftar:</span
          >
          <span class="font-semibold text-brand-ink font-sans text-xs">{{ currentEmail }}</span>
        </div>
        <UiBadge label="Terverifikasi" variant="success" />
      </div>

      <UiInput
        v-model="newEmail"
        label="Ganti dengan Email Baru"
        type="email"
        placeholder="email-baru@example.com"
        hint="Tautan verifikasi akan dikirimkan ke alamat email baru."
        :error="emailError"
        :disabled="isUpdatingEmail"
      />
    </div>

    <div class="pt-5 mt-6 border-t border-brand-hairsoft flex justify-end">
      <UiButton
        variant="secondary"
        size="sm"
        :loading="isUpdatingEmail"
        :disabled="!newEmail || isUpdatingEmail"
        @click="handleUpdate"
      >
        Perbarui Email
      </UiButton>
    </div>
  </UiCard>
</template>
