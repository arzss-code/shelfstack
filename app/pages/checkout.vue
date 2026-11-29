<script setup lang="ts">
import { useCheckoutOrder } from '~/composables/useCheckoutOrder'
import CheckoutAddressForm from '~/components/checkout/CheckoutAddressForm.vue'
import ShippingMethodSelector from '~/components/checkout/ShippingMethodSelector.vue'
import CheckoutCoinsToggle from '~/components/checkout/CheckoutCoinsToggle.vue'
import CheckoutOrderSummary from '~/components/checkout/CheckoutOrderSummary.vue'
import CheckoutPaymentNotice from '~/components/checkout/CheckoutPaymentNotice.vue'

useSeoMeta({
  title: 'Checkout - ShelfStack',
  description:
    'Selesaikan pemesanan produk pilihan Anda dengan aman melalui gateway resmi Midtrans.',
})

const {
  user,
  cartStore,
  address,
  errors,
  isSubmitting,
  isOrderPlaced,
  createdOrderId,
  generalError,
  selectedShippingService,
  selectedCourierCode,
  selectedSavedAddressId,
  saveAddressForNextOrder,
  useCoins,
  balanceCoins,
  maxUsableCoins,
  displayItems,
  displayTotalItems,
  displayTotalPrice,
  displayDiscountAmount,
  displayCouponCode,
  displayCoinsDiscountAmount,
  displayCoinsUsed,
  displayShippingFeeFormatted,
  displayIsFreeShipping,
  displayFinalPrice,
  submitButtonLabel,
  handleSelectSavedAddress,
  handleCreateOrder,
} = useCheckoutOrder()
</script>

<template>
  <div class="space-y-6 pb-20">
    <!-- Breadcrumbs & Trust Badge Header -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 border-b border-brand-hairsoft pb-3"
    >
      <nav
        aria-label="Breadcrumbs"
        class="flex items-center gap-2 text-xs font-medium text-brand-muted"
      >
        <NuxtLink
          to="/"
          class="text-brand-muted no-underline transition-colors hover:text-brand-ink"
        >
          ShelfStack
        </NuxtLink>
        <span class="text-brand-faint">/</span>
        <NuxtLink
          to="/cart"
          class="text-brand-muted no-underline transition-colors hover:text-brand-ink"
        >
          Keranjang
        </NuxtLink>
        <span class="text-brand-faint">/</span>
        <span class="font-semibold text-brand-ink">Checkout</span>
      </nav>

      <div class="flex items-center gap-1.5 text-[11px]">
        <span
          class="inline-flex items-center gap-1.5 rounded-full border border-brand-hair bg-brand-canvas px-2.5 py-0.5 font-semibold text-brand-ink shadow-2xs"
        >
          <i class="pi pi-check-circle text-xs text-brand-success" /> Checkout Aman
        </span>
        <span
          class="inline-flex items-center gap-1 rounded-full border border-brand-hair bg-brand-canvas-soft px-2 py-0.5 font-medium text-[10.5px] text-brand-muted"
        >
          <i class="pi pi-lock text-[10px]" /> Enkripsi Midtrans 256-Bit
        </span>
      </div>
    </div>

    <!-- Page Title -->
    <div>
      <h1 class="m-0 font-display font-bold text-2xl text-brand-ink sm:text-3xl">Checkout</h1>
      <p class="m-0 mt-1 font-body text-xs text-brand-muted sm:text-sm">
        Periksa alamat pengiriman dan opsi ekspedisi sebelum memproses pembayaran resmi Anda.
      </p>
    </div>

    <!-- Auth Guard Check -->
    <UiCard v-if="!user" surface="shop" class="mx-auto max-w-md space-y-4 p-8 text-center">
      <div
        class="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-brand-hair bg-brand-canvas-soft text-brand-ink"
      >
        <i class="pi pi-lock text-lg" aria-hidden="true" />
      </div>
      <div>
        <h2 class="m-0 font-display font-bold text-base text-brand-ink">Login Diperlukan</h2>
        <p class="m-0 mt-1.5 font-body text-xs leading-relaxed text-brand-muted">
          Masuk ke akun ShelfStack agar alamat pengiriman tersimpan aman dan status pesanan dapat
          dipantau langsung.
        </p>
      </div>
      <UiButton
        to="/auth/login?redirect=/checkout"
        variant="primary"
        size="md"
        class="w-full min-h-[44px]"
      >
        Masuk ke Akun
      </UiButton>
    </UiCard>

    <!-- Empty Cart Check -->
    <div
      v-else-if="cartStore.isEmpty && !isOrderPlaced && !isSubmitting"
      class="mx-auto max-w-lg py-6"
    >
      <UiEmptyState
        mascot="empty-bag"
        icon="pi-shopping-bag"
        title="Keranjang Belanja Kosong"
        description="Belum ada produk yang siap di-checkout. Pilih perlengkapan dari katalog terlebih dahulu."
        action-label="Kembali ke Katalog"
        @action="navigateTo('/katalog')"
      />
    </div>

    <!-- Checkout Main Content -->
    <div v-else class="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <!-- Left Column: Delivery Form, Shipping Option, Payment Gateway -->
      <section class="space-y-6 lg:col-span-7" aria-labelledby="shipping-heading">
        <!-- Error Alert -->
        <UiAlert v-if="generalError" tone="danger" title="Kendala Checkout">
          {{ generalError }}
        </UiAlert>

        <!-- Payment Processing Banner -->
        <UiAlert v-if="isOrderPlaced && createdOrderId" tone="success">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>Pesanan berhasil dibuat. Menyiapkan popup pembayaran resmi Midtrans...</span>
            <NuxtLink
              :to="`/orders/${createdOrderId}`"
              class="shrink-0 font-semibold text-brand-success-text underline hover:opacity-80"
            >
              Buka Pesanan &rarr;
            </NuxtLink>
          </div>
        </UiAlert>

        <!-- Step 1: Delivery Address Form (Modular Component) -->
        <CheckoutAddressForm
          v-model="address"
          v-model:save-address-for-next-order="saveAddressForNextOrder"
          :errors="errors"
          :disabled="isSubmitting || isOrderPlaced"
          :is-logged-in="Boolean(user)"
          :selected-saved-address-id="selectedSavedAddressId"
          @select-saved="handleSelectSavedAddress"
        />

        <!-- Step 2: Shipping Method Selector -->
        <ShippingMethodSelector
          v-model="selectedShippingService"
          v-model:selected-courier="selectedCourierCode"
          :subtotal-cents="cartStore.totalPriceCents"
          :destination-city="address.city"
          :disabled="isSubmitting || isOrderPlaced"
        />

        <!-- Step 3: Tukarkan Koin Loyalitas -->
        <CheckoutCoinsToggle
          v-model="useCoins"
          :balance-coins="balanceCoins"
          :max-usable-coins="maxUsableCoins"
          :disabled="isSubmitting || isOrderPlaced"
        />

        <!-- Step 4: Payment Notice -->
        <CheckoutPaymentNotice />
      </section>

      <!-- Right Column: Order Summary & Bill (Modular Component) -->
      <section class="lg:col-span-5" aria-labelledby="summary-heading">
        <CheckoutOrderSummary
          :items="displayItems"
          :total-items="displayTotalItems"
          :total-price="displayTotalPrice"
          :discount-amount="displayDiscountAmount"
          :coupon-code="displayCouponCode"
          :coins-discount-amount="displayCoinsDiscountAmount"
          :coins-used="displayCoinsUsed"
          :shipping-fee-formatted="displayShippingFeeFormatted"
          :is-free-shipping="displayIsFreeShipping"
          :final-price="displayFinalPrice"
          :is-submitting="isSubmitting"
          :is-order-placed="isOrderPlaced"
          :submit-button-label="submitButtonLabel"
          @submit="handleCreateOrder"
        />
      </section>
    </div>
  </div>
</template>
