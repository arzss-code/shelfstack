<script setup lang="ts">
import { ref } from 'vue'
import type { Order } from '~/types/order'
import { formatRupiah } from '~/utils/format'
import AdminCustomer360Drawer from '~/components/admin/users/AdminCustomer360Drawer.vue'

defineProps<{
  order: Order
  formatDate: (dateStr?: string | null) => string
}>()

const isCustomer360Open = ref(false)
</script>

<template>
  <div class="space-y-6 min-w-0">
    <!-- Delivery Address -->
    <div
      class="rounded-card border border-brand-hair bg-brand-canvas-soft p-5 shadow-whisper space-y-3 min-w-0"
    >
      <div class="flex items-center justify-between gap-2">
        <h2 class="font-display text-base font-bold text-brand-ink m-0">Informasi Pengiriman</h2>
        <UiButton
          v-if="order.user_id"
          size="xs"
          variant="outline"
          icon="pi-user"
          @click="isCustomer360Open = true"
        >
          Detail Pelanggan
        </UiButton>
      </div>
      <div class="text-xs text-brand-ink space-y-1.5 pt-1">
        <p class="font-semibold m-0">{{ order.address.name }}</p>
        <p class="text-brand-muted m-0">{{ order.address.phone }}</p>
        <p class="m-0">{{ order.address.street }}</p>
        <p class="text-brand-muted m-0">{{ order.address.city }}, {{ order.address.postal }}</p>
        <p
          v-if="order.address.note"
          class="italic text-brand-muted mt-2 m-0 bg-brand-canvas p-2 rounded-lg"
        >
          "{{ order.address.note }}"
        </p>
      </div>
    </div>

    <!-- Payment Info -->
    <div
      class="rounded-card border border-brand-hair bg-brand-canvas-soft p-5 shadow-whisper space-y-3 min-w-0"
    >
      <h2
        class="font-display text-base font-bold text-brand-ink m-0 pb-2 border-b border-brand-hairsoft"
      >
        Detail Pembayaran
      </h2>
      <div class="text-xs text-brand-muted space-y-2.5 pt-0.5">
        <div class="flex items-center justify-between gap-2">
          <span>Metode</span>
          <span class="font-semibold uppercase text-brand-ink">{{
            order.payment_type || 'Midtrans Snap'
          }}</span>
        </div>
        <div v-if="order.subtotal_cents" class="flex items-center justify-between gap-2">
          <span>Subtotal Produk</span>
          <span class="font-semibold tabular-nums text-brand-ink">{{
            formatRupiah(order.subtotal_cents / 100)
          }}</span>
        </div>
        <div
          v-if="order.discount_cents && order.discount_cents > 0"
          class="flex items-center justify-between gap-2 text-brand-success-text font-medium"
        >
          <span class="truncate"
            >Diskon Voucher {{ order.coupon_code ? `(${order.coupon_code})` : '' }}</span
          >
          <span class="font-bold tabular-nums shrink-0"
            >-{{ formatRupiah(order.discount_cents / 100) }}</span
          >
        </div>
        <div
          v-if="
            (order.coins_discount_cents && order.coins_discount_cents > 0) ||
            (order.coins_used && order.coins_used > 0)
          "
          class="flex items-center justify-between gap-2 text-brand-warning-text font-medium"
        >
          <span>Potongan Koin</span>
          <span class="font-bold tabular-nums shrink-0">
            -{{
              formatRupiah(
                (order.coins_discount_cents ?? (order.coins_used ? order.coins_used * 100 : 0)) /
                  100,
              )
            }}
          </span>
        </div>
        <div class="flex items-center justify-between gap-2">
          <span>Ongkos Kirim</span>
          <span
            class="font-semibold tabular-nums shrink-0"
            :class="
              (order.shipping_cost_cents ?? 0) === 0 ? 'text-brand-success-text' : 'text-brand-ink'
            "
          >
            {{
              (order.shipping_cost_cents ?? 0) === 0
                ? 'Gratis Ongkir'
                : formatRupiah((order.shipping_cost_cents ?? 0) / 100)
            }}
          </span>
        </div>
        <div class="flex items-center justify-between gap-2">
          <span>Waktu Pembayaran</span>
          <span class="font-medium text-brand-ink text-right">{{ formatDate(order.paid_at) }}</span>
        </div>
      </div>

      <div class="pt-3 border-t border-brand-hairsoft flex items-center justify-between gap-2">
        <span class="font-display text-xs font-bold text-brand-ink">Total Dibayar</span>
        <span class="font-display text-base font-bold tabular-nums text-brand-ink">
          {{ formatRupiah(order.total_cents / 100) }}
        </span>
      </div>
    </div>

    <!-- Customer 360 Slide-Over Drawer -->
    <AdminCustomer360Drawer
      v-if="order.user_id"
      v-model:visible="isCustomer360Open"
      :user-id="order.user_id"
      :fallback-customer="null"
    />
  </div>
</template>
