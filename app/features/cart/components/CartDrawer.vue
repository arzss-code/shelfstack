<script setup lang="ts">
import { watch } from 'vue'
import { type CartItem, useCartStore } from '~/features/cart/stores/cart'
import { useCartReconciliation } from '~/features/cart/composables/useCartReconciliation'
import UiAlert from '~/components/ui/UiAlert.vue'
import UiBadge from '~/components/ui/UiBadge.vue'
import UiCard from '~/components/ui/UiCard.vue'
import UiEmptyState from '~/components/ui/UiEmptyState.vue'
import UiIconButton from '~/components/ui/UiIconButton.vue'
import CartDrawerItem from './CartDrawerItem.vue'

const cartStore = useCartStore()
const router = useRouter()
const { driftWarnings, hasOutOfStockItems, reconcileCart } = useCartReconciliation()

watch(
  () => cartStore.isDrawerOpen,
  (isOpen) => {
    if (isOpen) reconcileCart(true)
  },
)

const close = () => {
  cartStore.closeDrawer()
}

const goToCheckout = () => {
  if (hasOutOfStockItems.value) {
    goToCartPage()
    return
  }
  close()
  router.push('/checkout')
}

const goToCartPage = () => {
  close()
  router.push('/cart')
}

const goToKatalog = () => {
  close()
  router.push('/katalog')
}

const goToProduct = (item: CartItem) => {
  close()
  router.push(`/product/${item.slug || item.productId}`)
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-250 ease-[cubic-bezier(0.23,1,0.32,1)]"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="cartStore.isDrawerOpen"
        class="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-[90] transition-opacity"
        @click="close"
      />
    </Transition>

    <Transition
      enter-active-class="transform transition duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
      enter-from-class="translate-x-full"
      enter-to-class="translate-x-0"
      leave-active-class="transform transition duration-250 ease-[cubic-bezier(0.32,0.72,0,1)]"
      leave-from-class="translate-x-0"
      leave-to-class="translate-x-full"
    >
      <aside
        v-if="cartStore.isDrawerOpen"
        class="fixed top-0 right-0 h-[100dvh] w-full sm:w-[420px] bg-brand-canvas z-[100] shadow-floating flex flex-col border-l border-brand-hair select-none"
        aria-label="Keranjang Belanja"
      >
        <!-- Header -->
        <header
          class="flex items-center justify-between px-5 py-4 border-b border-brand-hairsoft bg-brand-canvas shrink-0"
        >
          <div class="flex items-center gap-2.5">
            <div
              class="w-9 h-9 rounded-full bg-brand-canvas-soft border border-brand-hairsoft text-brand-ink flex items-center justify-center"
            >
              <i class="pi pi-shopping-bag text-sm" aria-hidden="true" />
            </div>
            <div>
              <h2 class="font-display font-bold text-sm text-brand-ink m-0 flex items-center gap-2">
                <span>Keranjang Belanja</span>
                <UiBadge :label="String(cartStore.totalItems)" variant="default" />
              </h2>
            </div>
          </div>
          <UiTooltip text="Tutup Keranjang" position="bottom" align="end">
            <UiIconButton
              icon="pi-times"
              label="Tutup Keranjang"
              size="md"
              variant="neutral"
              @click="close"
            />
          </UiTooltip>
        </header>

        <!-- Drift Warnings Banner in Drawer -->
        <div v-if="driftWarnings.length > 0" class="mx-5 mt-3">
          <UiAlert tone="warning" title="Penyesuaian Stok Gudang">
            <div class="flex items-start justify-between gap-2">
              <p class="m-0 text-[11px] leading-relaxed">{{ driftWarnings[0] }}</p>
              <button
                type="button"
                class="shrink-0 text-[11px] font-semibold underline border-0 bg-transparent p-0 cursor-pointer text-brand-warning-text"
                @click="driftWarnings = []"
              >
                Tutup
              </button>
            </div>
          </UiAlert>
        </div>

        <!-- Body / Items List -->
        <div class="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4">
          <!-- Empty State -->
          <div v-if="cartStore.isEmpty" class="h-full flex items-center justify-center py-6">
            <UiEmptyState
              compact
              mascot="empty-bag"
              title="Keranjang Kamu Masih Kosong"
              description="Jelajahi katalog pilihan dan temukan perlengkapan kerja atau rumah yang sesuai kebutuhan."
              action-label="Mulai Belanja"
              class="w-full"
              @action="goToKatalog"
            />
          </div>

          <!-- Items Loop -->
          <TransitionGroup
            v-else
            tag="div"
            name="drawer-list"
            class="divide-y divide-brand-hairsoft"
          >
            <CartDrawerItem
              v-for="item in cartStore.items"
              :key="`${item.productId}-${item.color}-${item.material}`"
              :item="item"
              @navigate-product="goToProduct"
            />
          </TransitionGroup>
        </div>

        <!-- Footer / Checkout Action -->
        <footer
          v-if="!cartStore.isEmpty"
          class="p-5 border-t border-brand-hairsoft bg-brand-canvas space-y-3.5 shrink-0"
        >
          <!-- Voucher Promo Input -->
          <CartCouponInput compact />

          <div class="space-y-2 pt-1 border-t border-brand-hairsoft text-xs">
            <div class="flex items-center justify-between text-brand-muted">
              <span>Subtotal</span>
              <span class="font-semibold text-brand-ink tabular-nums">
                {{ cartStore.formattedTotalPrice }}
              </span>
            </div>
            <div
              v-if="cartStore.discountCents > 0"
              class="flex items-center justify-between text-brand-success-text"
            >
              <span>Diskon Voucher</span>
              <span class="font-bold tabular-nums">-{{ cartStore.formattedDiscountAmount }}</span>
            </div>
            <div
              class="flex items-center justify-between pt-1 border-t border-brand-hairsoft font-bold"
            >
              <span class="text-brand-ink">Total Tagihan</span>
              <span class="font-display text-base text-brand-ink tabular-nums">
                {{ cartStore.formattedFinalPrice }}
              </span>
            </div>
          </div>

          <UiCard
            surface="soft"
            :padded="false"
            class="p-3 rounded-[16px] flex items-center gap-2.5"
          >
            <i class="pi pi-verified text-brand-accent text-xs shrink-0" aria-hidden="true" />
            <p class="text-[11px] text-brand-muted m-0 leading-snug">
              Garansi produk asli &amp; pembayaran terlindungi melalui Midtrans.
            </p>
          </UiCard>

          <div class="space-y-2 pt-0.5">
            <UiButton
              variant="primary"
              size="md"
              block
              icon="pi-lock"
              class="min-h-[44px]"
              :disabled="hasOutOfStockItems"
              @click="goToCheckout"
            >
              {{ hasOutOfStockItems ? 'Ada Barang Habis' : 'Checkout Sekarang' }}
            </UiButton>

            <UiButton
              variant="ghost"
              size="sm"
              block
              class="min-h-[40px] text-brand-muted hover:text-brand-ink"
              @click="goToCartPage"
            >
              Buka Halaman Keranjang Lengkap
            </UiButton>
          </div>
        </footer>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
.drawer-list-enter-active,
.drawer-list-leave-active {
  transition:
    opacity 220ms var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1)),
    transform 220ms var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1));
}
.drawer-list-enter-from,
.drawer-list-leave-to {
  opacity: 0;
  transform: translateX(10px);
}
@media (prefers-reduced-motion: reduce) {
  .drawer-list-enter-active,
  .drawer-list-leave-active {
    transition: opacity 180ms ease;
    transform: none;
  }
}
</style>
