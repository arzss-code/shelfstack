<template>
  <article
    class="relative bg-brand-canvas rounded-[22px] shadow-shop-sm hover-lift overflow-hidden flex"
  >
    <!-- Left Badge Stub -->
    <div
      class="w-24 sm:w-28 shrink-0 bg-brand-warning-tint p-3 sm:p-3.5 flex flex-col justify-between items-center text-center border-r border-brand-hairsoft"
    >
      <UiBadge label="Ekspedisi" variant="warning" />
      <div class="my-auto py-1">
        <p
          class="text-xl sm:text-2xl font-extrabold text-brand-warning-text tracking-tight leading-none whitespace-nowrap m-0"
        >
          BEBAS
        </p>
        <p class="text-[10px] font-semibold text-brand-warning-text leading-tight mt-0.5 m-0">
          Ongkir
        </p>
      </div>
      <p
        class="text-[10px] font-medium text-brand-warning-text/80 pt-1.5 border-t border-brand-warning-edge w-full truncate m-0 tabular-nums"
      >
        Min. Rp 500rb
      </p>
    </div>

    <!-- Right Details -->
    <div class="flex-1 p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 min-w-0">
      <div>
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-xs sm:text-sm font-bold text-brand-ink truncate m-0">
            Gratis Ongkos Kirim Seluruh Indonesia
          </h2>
          <UiBadge label="Otomatis" variant="warning" />
        </div>
        <p class="mt-1 text-xs text-brand-muted leading-relaxed line-clamp-2 mb-0">
          Potongan ongkos kirim otomatis aktif saat belanja mencapai Rp500.000 untuk kurir JNE,
          SiCepat, dan J&amp;T.
        </p>
      </div>

      <div class="flex items-center justify-between gap-3 pt-2 border-t border-brand-hairsoft">
        <span class="text-[11px] text-brand-muted">Terpotong otomatis di form pengiriman.</span>
        <UiButton to="/katalog" variant="accent" size="xs">Belanja Sekarang</UiButton>
      </div>
    </div>
  </article>
</template>
