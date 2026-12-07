<script setup lang="ts">
import type { PromoCoupon } from '~/types/promo'

defineProps<{
  coupon: PromoCoupon
  isCopied: boolean
  isClaimed: boolean
}>()

defineEmits<{
  copy: [code: string]
  claim: [coupon: PromoCoupon]
  'open-terms': [coupon: PromoCoupon]
}>()

const formatDiscountBadge = (coupon: PromoCoupon) => {
  if (coupon.discount_type === 'percentage') {
    return `${coupon.discount_value}%`
  }
  const thousands = Math.floor(coupon.discount_value / 100000)
  return `${thousands.toLocaleString('id-ID')}rb`
}
</script>

<template>
  <article
    class="relative bg-brand-canvas rounded-[22px] shadow-shop-sm hover-lift overflow-hidden flex"
  >
    <!-- Left Stub: Discount value -->
    <div
      class="w-24 sm:w-28 shrink-0 p-3 sm:p-3.5 flex flex-col justify-between items-center text-center border-r border-brand-hairsoft"
      :class="
        coupon.discount_type === 'percentage'
          ? 'bg-brand-accent-tint/70'
          : 'bg-brand-success-tint/80'
      "
    >
      <UiBadge
        :label="coupon.discount_type === 'percentage' ? 'Diskon' : 'Potongan'"
        :variant="coupon.discount_type === 'percentage' ? 'info' : 'success'"
      />

      <div class="my-auto py-1">
        <p
          class="text-xl sm:text-2xl font-extrabold tracking-tight leading-none whitespace-nowrap tabular-nums"
          :class="
            coupon.discount_type === 'percentage'
              ? 'text-brand-accent-text'
              : 'text-brand-success-text'
          "
        >
          {{ formatDiscountBadge(coupon) }}
        </p>
      </div>

      <p
        class="text-[10px] font-medium text-brand-muted pt-1.5 border-t border-brand-hairsoft w-full truncate tabular-nums"
      >
        Min. {{ coupon.formatted_min_purchase }}
      </p>
    </div>

    <!-- Right Body: Detail, actions, S&K -->
    <div class="flex-1 p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 min-w-0">
      <div>
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-xs sm:text-sm font-bold text-brand-ink truncate m-0">
            {{ coupon.name }}
          </h2>
          <UiBadge :label="coupon.code" variant="default" />
        </div>

        <!-- Compact info row -->
        <div class="mt-1 flex items-center gap-1.5 text-[11px] text-brand-muted truncate">
          <span v-if="coupon.formatted_max_discount" class="font-medium text-brand-ink shrink-0">
            Maks. {{ coupon.formatted_max_discount }}
          </span>
          <span v-if="coupon.formatted_max_discount" class="text-brand-faint">•</span>
          <span class="inline-flex items-center gap-1 shrink-0">
            <i class="pi pi-clock text-[10px]" />
            <span>{{
              coupon.expires_at
                ? `Hingga ${new Date(coupon.expires_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}`
                : 'Seterusnya'
            }}</span>
          </span>
          <span v-if="coupon.remaining_quota != null" class="text-brand-faint">•</span>
          <span v-if="coupon.remaining_quota != null" class="shrink-0">
            Sisa {{ coupon.remaining_quota }}
          </span>
        </div>
      </div>

      <!-- Action & S&K row -->
      <div class="flex items-center justify-between gap-2 pt-2 border-t border-brand-hairsoft">
        <button
          type="button"
          class="text-[11px] font-semibold text-brand-muted hover:text-brand-ink flex items-center gap-1 cursor-pointer border-0 bg-transparent p-0 transition-colors"
          title="Lihat Syarat & Ketentuan Lengkap"
          @click="$emit('open-terms', coupon)"
        >
          <span>S&amp;K</span>
          <i class="pi pi-angle-right text-[10px]" />
        </button>

        <div class="flex items-center gap-1.5 shrink-0">
          <UiButton
            variant="outline"
            size="xs"
            :icon="isCopied ? 'pi-check' : 'pi-copy'"
            @click="$emit('copy', coupon.code)"
          >
            {{ isCopied ? 'Tersalin' : 'Salin' }}
          </UiButton>

          <UiButton
            :variant="isClaimed ? 'primary' : 'accent'"
            size="xs"
            @click="$emit('claim', coupon)"
          >
            {{ isClaimed ? 'Pakai' : 'Klaim' }}
          </UiButton>
        </div>
      </div>
    </div>
  </article>
</template>
