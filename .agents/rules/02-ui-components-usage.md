# ATURAN PENGGUNAAN KOMPONEN UI GLOBAL (DESIGN SYSTEM)

File ini berisi panduan wajib bagi AI dan Developer dalam menggunakan komponen global di `app/components/ui/` serta standar visual aktif di `DESIGN.md`.

**ATURAN UTAMA (COMPONENT-FIRST, ZERO MANUAL ELEMENTS):**

1. DILARANG membuat tombol, input, textarea, checkbox, select, modal, skeleton, alert, atau empty state manual dengan elemen HTML mentah dan racikan class Tailwind ulang jika komponen `Ui*` tersedia.
2. Semua komponen di `app/components/ui/` sudah ter-auto-import oleh Nuxt.
3. Dilarang memakai em dash (karakter panjang U+2014) di teks user-facing dan komentar kode; gunakan koma, titik, titik dua, atau tanda kurung.

---

## 1. Peta Komponen `Ui*` Wajib Pakai

| Kebutuhan UI               | Komponen Wajib                  | Catatan Penting                                                                                                                                                                                                                                                                                                                               |
| :------------------------- | :------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tombol aksi & CTA navigasi | `<UiButton>`                    | `variant`: `'primary' \| 'secondary' \| 'outline' \| 'ghost' \| 'accent' \| 'danger'`, `size`: `'xs' \| 'sm' \| 'md' \| 'lg'`, isi `to` untuk link. **Aturan Slot**: `UiButton` membungkus default slot ke `<span><slot /></span>`. Jika menaruh ikon + teks di dalam slot, bungkus dengan `<span class="inline-flex items-center gap-1.5">`. |
| Tombol khusus ikon         | `<UiIconButton>`                | Wajib isi `:label` (untuk `aria-label` dan `title`) agar screen reader terbaca.                                                                                                                                                                                                                                                               |
| Input teks & pencarian     | `<UiInput>`                     | Mendukung `label`, `error`, `leftIcon`, `rightIcon`, dan v-model.                                                                                                                                                                                                                                                                             |
| Textarea & Checkbox        | `<UiTextarea>`, `<UiCheckbox>`  | Selalu pakai untuk form multi-baris dan persetujuan.                                                                                                                                                                                                                                                                                          |
| Dropdown / Urutan          | `<UiSelect>`                    | Pilih `size="xs" \| "sm" \| "md"`, `pill`, `teleport` saat di dalam card dengan `overflow-hidden`.                                                                                                                                                                                                                                            |
| Kontainer / Card           | `<UiCard>`                      | Storefront & halaman pelanggan wajib `surface="shop"` (`rounded-[24px]`, `shadow-shop-card`) atau `surface="soft"`. Biarkan default (`surface="default"`, `rounded-card`) hanya untuk tabel/panel admin padat.                                                                                                                                |
| Label status / kategori    | `<UiBadge>`                     | `variant`: `'default' \| 'success' \| 'warning' \| 'danger' \| 'solid-danger' \| 'info'`. Jangan hardcode `bg-rose-*` atau pill manual.                                                                                                                                                                                                       |
| Pesan status / peringatan  | `<UiAlert>`                     | `tone`: `'info' \| 'success' \| 'warning' \| 'danger' \| 'error'`, optional `title`, `align`. Jangan buat kotak error `bg-red-50` manual.                                                                                                                                                                                                     |
| Empty state & error view   | `<UiEmptyState>`                | Selalu pasang `mascot` yang sesuai: `'empty-bag'`, `'empty-search'`, `'not-found'`, atau `'error-offline'`, plus `action-label` untuk pemulihan.                                                                                                                                                                                              |
| Loading placeholder        | `<UiSkeleton>`                  | `shape`: `'block' \| 'pill' \| 'media' \| 'card'`. DILARANG memakai `div` `animate-pulse` mentah untuk skeleton storefront.                                                                                                                                                                                                                   |
| Dialog / Popup             | `<UiModal>`                     | Gunakan `v-model:visible`, `size="sm" \| "md" \| "lg"`, `maxHeight` default memakai `dvh` (`max-h-[90dvh] sm:max-h-[85dvh]`).                                                                                                                                                                                                                 |
| Tab navigasi               | `<UiTabs>`                      | Mendukung `items`, `ariaLabel`, dan navigasi keyboard panah/Home/End.                                                                                                                                                                                                                                                                         |
| Tooltip & Paginasi         | `<UiTooltip>`, `<UiPagination>` | Gunakan untuk hint singkat dan navigasi halaman.                                                                                                                                                                                                                                                                                              |

---

## 2. Token Warna & Keamanan Dark Mode

- **DILARANG menggabungkan `bg-white` hardcoded dengan `text-brand-ink`**. Pada `.dark`, `text-brand-ink` berubah terang (`#fcfcfc`) sedangkan `bg-white` tetap putih sehingga teks hilang. Selalu gunakan token semantik (`bg-brand-canvas`, `bg-brand-canvas-soft`, `bg-brand-field`, `text-brand-ink`, `text-brand-muted`).
- **DILARANG hardcode warna status Tailwind** (`bg-red-*`, `bg-amber-*`, `bg-emerald-*`, `bg-rose-*`) untuk UI pelanggan; gunakan token semantik (`bg-brand-danger-tint`, `text-brand-danger-text`, `border-brand-danger-edge`, dst.).
- **Aksen utama Storefront** adalah Electric Blue (`bg-brand-accent` / `#0066ff`), bukan warna referensi pihak ketiga.

---

## 3. Tipografi, Motion, & Fokus Keyboard

- **Zero `font-mono` di Etalase**: Harga, subtotal, jam hitung mundur, kode voucher, SKU tampilan, dan email pengguna wajib memakai `font-display` / `font-sans` dengan `tabular-nums`. `font-mono` hanya diizinkan pada halaman teknis admin atau dokumen cetak resi/label kurir (`waybill`).
- **Compositor Motion**: Gunakan `transition-[transform,opacity,background-color,border-color,box-shadow]` dan kurva `--ease-out` / `ease-out` (atau `--ease-drawer`). Hindari `transition-all`, hindari `ease-in` untuk transisi keluar, dan gunakan `active:scale-[0.96]` untuk efek tekan.
- **Hover & Reduced Motion**: Bungkus efek gerak hover di `@media (hover: hover) and (pointer: fine)` (atau helper `.hover-lift` / `.hover-media-zoom`), serta hormati `@media (prefers-reduced-motion: reduce)`.
- **Focus Visible & Viewport**: Jangan hapus outline tanpa `focus-visible:outline` yang kontras, dan selalu gunakan satuan `dvh` (`min-h-[100dvh]`, `max-h-[85dvh]`) ketimbang `vh`.

---

## 4. Sanitasi Error Pelanggan

- Setiap error API, jaringan, atau exception sebelum ditampilkan ke UI (`UiAlert`, `UiEmptyState`, toast) WAJIB melewati `sanitizeUserErrorMessage` atau `sanitizeAuthErrorMessage` dari `app/utils/error-message.ts` agar stack trace, HTTP code mentah, atau string teknis Supabase/database tidak pernah bocor ke layar pembeli.
