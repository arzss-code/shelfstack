<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/logo-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="public/logo.svg" />
  <img src="public/logo.svg" alt="ShelfStack logo" height="44" />
</picture>

<br />

<p>
  <strong>Platform e-commerce kurasi single-vendor dengan transaksi atomik PostgreSQL, antrean BullMQ, dan Midtrans Sandbox.</strong>
</p>

<p>
  <a href="#alur-fitur-utama">Showcase Fitur</a> &middot;
  <a href="#masalah-yang-diselesaikan">Masalah &amp; Solusi</a> &middot;
  <a href="#arsitektur-sistem">Arsitektur</a> &middot;
  <a href="#quickstart-lokal">Quickstart</a> &middot;
  <a href="#verifikasi--quality-gate">Quality Gate</a>
</p>

<p>
  <a href="https://github.com/arzss-code/shelfstack/actions/workflows/ci.yml"><img src="https://github.com/arzss-code/shelfstack/actions/workflows/ci.yml/badge.svg" alt="CI/CD Pipeline" /></a>
  <img src="https://img.shields.io/badge/release-v1.1.0--rc.1-12131a" alt="Release v1.1.0-rc.1" />
  <img src="https://img.shields.io/badge/runtime-Node%20%3E%3D22%20%7C%20pnpm%2011.5-0066ff" alt="Runtime Node 22 and pnpm 11.5" />
</p>

<picture>
  <source srcset="docs/assets/shelfstack-showcase.webp" type="image/webp" />
  <img src="docs/assets/shelfstack-showcase.poster.jpg" alt="Alur lengkap ShelfStack dari etalase publik, checkout Midtrans Sandbox, kendali admin, hingga pelacakan pelanggan" width="100%" />
</picture>

<p>
  <sub>Satu alur penuh dalam 20 detik: etalase kurasi, penguncian stok PostgreSQL saat checkout Midtrans Sandbox, kontrol admin, dan pelacakan pesanan di desktop maupun mobile.</sub>
</p>

</div>

> [!NOTE]
> **Ruang Lingkup & Batasan (`v1.1.0-rc.1`)**
>
> - **Single-Vendor Storefront**: Seluruh alur belanja dikelola oleh satu toko kurasi resmi, bukan marketplace multi-penjual.
> - **Midtrans Sandbox**: Snap API dan verifikasi webhook SHA-512 berjalan nyata di lingkungan Sandbox (tanpa lapisan mock dan tanpa akun merchant Live KYB).
> - **Batas Pengujian**: Suite unit Vitest menggunakan test double pada batas Auth/Storage/PostgreSQL saat Docker lokal tidak aktif; pengujian konkurensi nyata tersedia melalui skenario Grafana k6 (`pnpm test:load`).

---

## Alur Fitur Utama

<table>
<tr>
<td width="50%" valign="middle">

### Etalase Kurasi & Katalog

Pengunjung menelusuri 25 produk kurasi resmi dengan filter kategori, rentang harga rupiah, status stok real-time, dan pencarian instan di navbar (`/api/products/search-instant`). Setiap produk mendukung varian SKU terpisah serta spesifikasi teknis lengkap di halaman detail.

</td>
<td width="50%">
  <picture>
    <source srcset="docs/assets/feature-storefront.webp" type="image/webp" />
    <img src="docs/assets/feature-storefront.poster.jpg" alt="Etalase publik dan katalog terfilter ShelfStack" width="100%" />
  </picture>
</td>
</tr>
<tr>
<td width="50%">
  <picture>
    <source srcset="docs/assets/feature-checkout.webp" type="image/webp" />
    <img src="docs/assets/feature-checkout.poster.jpg" alt="Halaman detail varian produk dan checkout Midtrans Sandbox" width="100%" />
  </picture>
</td>
<td width="50%" valign="middle">

### Checkout Atomik & Midtrans Sandbox

Mutasi stok induk dan varian, validasi kuota kupon, potongan koin loyalitas, serta ongkos kirim dihitung penuh di server melalui RPC PostgreSQL `create_order` memakai satuan integer `*_cents`. Baris produk dikunci deterministik (`ORDER BY product_id ASC FOR UPDATE`) sebelum Snap token diterbitkan.

</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Panel Admin, Guard Refund & BullMQ

Status pesanan dipisahkan dari status pembayaran dan dijaga oleh trigger PostgreSQL (`enforce_order_status_state_machine`). Admin dapat meninjau pengajuan refund order berstatus `paid`, menolak atau menyetujui klaim komplain/retur (`/admin/returns`), serta mengirim pesanan hanya ketika tidak ada refund `pending` (`REFUND_PENDING_CONFLICT`).

</td>
<td width="50%">
  <picture>
    <source srcset="docs/assets/feature-admin.webp" type="image/webp" />
    <img src="docs/assets/feature-admin.poster.jpg" alt="Kelola pesanan admin, audit penolakan refund, dan hub komplain retur" width="100%" />
  </picture>
</td>
</tr>
<tr>
<td width="50%">
  <picture>
    <source srcset="docs/assets/feature-tracking.webp" type="image/webp" />
    <img src="docs/assets/feature-tracking.poster.jpg" alt="Timeline status pesanan pelanggan real-time dan tampilan katalog mobile 390px" width="100%" />
  </picture>
</td>
<td width="50%" valign="middle">

### Pelacakan Real-Time & Responsif 390px

Pelanggan memantau perubahan status dari `pending` hingga `completed` melalui Supabase Realtime ditambah polling sinkronisasi untuk order menunggu pembayaran, mencetak invoice dan label resi, serta menelusuri etalase di viewport mobile tanpa horizontal overflow.

</td>
</tr>
</table>

---

## Kemampuan Platform

<table>
<tr>
<td width="50%" valign="top">

### Pengalaman Pembeli (Storefront)

- Etalase kurasi dengan kategori, promo flash sale, wishlist, dan buku kas mutasi koin (`/account/coins`) serta dompet voucher (`/account/vouchers`).
- Manajemen buku alamat multi-tujuan lengkap dengan penandaan alamat utama otomatis (`is_default`).
- Checkout tervalidasi Zod dengan dukungan `Idempotency-Key` dan pembayaran Snap Sandbox (Virtual Account, QRIS, e-Wallet Sandbox).
- Pengajuan pembatalan order prapengiriman serta alur komplain & retur 7 hari lengkap dengan unggah bukti terenkripsi dan cetak invoice/label pengiriman.

</td>
<td width="50%" valign="top">

### Operasional & Back-Office (`/admin`)

- Dasbor ringkasan omzet harian, grafik tren, pelacak stok menipis (`stock < 5`), dan segmen pelanggan (`VIP`, `Repeat`, `Pernah Order`).
- Penanganan penuh siklus pesanan (`/admin/orders`), manajemen produk/varian/kategori, voucher, flash sale, serta live chat bantuan pelanggan (`/admin/support`).
- Pagination server-side terpadu (`useServerPagination`) di seluruh modul tabel utama dengan clamp halaman otomatis.
- Monitor aktivitas sistem (`/admin/activities`) beserta antrean retry asinkron dan Dead Letter Queue dari `@shelfstack/order-service`.

</td>
</tr>
</table>

---

## Masalah yang Diselesaikan

| Masalah Klasik E-Commerce                                   | Implementasi di ShelfStack                                                                                                                                           |
| :---------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Overselling saat checkout bersamaan**                     | RPC `create_order` mengunci baris produk secara terurut (`ORDER BY product_id ASC FOR UPDATE`) dan mengeksekusi pengurangan stok dalam satu transaksi PostgreSQL.    |
| **Manipulasi harga & ongkir dari browser**                  | Seluruh subtotal, ongkos kirim (`shared/schemas/shipping.ts`), PPN 11%, voucher, dan koin dihitung ulang di Nitro API sebelum tagihan dikirim ke Midtrans.           |
| **Duplikasi atau balapan webhook pembayaran**               | Endpoint notifikasi memverifikasi signature `SHA512` memakai `crypto.timingSafeEqual`, mencocokkan `gross_amount`, dan menolak penimpaan status terminal.            |
| **Order terbengkalai tanpa pembayaran**                     | Setiap order `pending` menjadwalkan delayed job 120 menit di BullMQ (`order-expiry`) + sweep rekonsiliasi tiap 5 menit + eskalasi ke `order-expiry-dlq`.             |
| **Kegagalan cleanup storage atau email memblokir checkout** | Email transaksional dicatat lewat pola non-blocking outbox (`email_outbox`) dan kegagalan hapus foto profil lama dijadwalkan ulang lewat queue `avatar-cleanup`.     |
| **Pelanggaran CSP akibat schema validation**                | Zod v4 dikonfigurasi pada mode `jitless` (`app/plugins/00.zod-jitless.ts`) dengan per-request script `'nonce-{{nonce}}'` dari `nuxt-security` tanpa `'unsafe-eval'`. |

---

## Arsitektur Sistem

Aplikasi utama berjalan di **Nuxt 4 + Nitro** sebagai BFF/API terautentikasi, berpasangan dengan worker mikroservis **Fastify + BullMQ + Redis 7** (`@shelfstack/order-service`) di belakang Nginx reverse proxy:

```mermaid
flowchart LR
  Browser["Browser (Nuxt 4 / Vue 3 SSR)"] --> Nginx["Nginx Reverse Proxy"]
  Nginx --> Nitro["Nuxt Nitro API (/api/**)"]
  Nginx --> Fastify["Order Service (/api/v1/**)"]
  Nitro --> Supabase[("Supabase PostgreSQL + RLS + Realtime")]
  Nitro -. "Fail-Open Queue & Telemetry" .-> Fastify
  Fastify --> BullMQ[("Redis 7: Cache + BullMQ + DLQ")]
  Fastify --> Supabase
  Midtrans["Midtrans Sandbox"] --> Nginx
```

### Lapisan Utama

- **Frontend (`app/features/`)**: Memakai struktur FSD-Lite (8 domain fitur terisolasi) dan 11 komponen primitif internal (`UiInput`, `UiModal`, `UiSelect`, `UiToastHost`, dll) dengan batas ukuran berkas komponen `<= 300` baris serta strict TypeScript tanpa `: any`.
- **BFF & API (`server/api/`)**: 111 route handler di 21 domain API dengan validasi input Zod di batas server, rate limiting tahan spoofing IP (`03.rate-limit.ts`), inspeksi magic bytes unggahan file (`detectImageMagicBytes`), serta signed URL untuk bucket privat `return-proofs` dan `chat-attachments`.
- **Worker & Microservice (`services/order-service/`)**: 15 modul TypeScript menjalankan antrean `order-expiry` (4 worker / retry eksponensial + `order-expiry-dlq`), `avatar-cleanup` + `avatar-cleanup-dlq`, rekonsiliasi status Midtrans, dan endpoint internal terproteksi `x-internal-secret` (fail-closed HTTP `503` bila secret belum terkonfigurasi di non-test).
- **SEO & Aksesibilitas**: Canonical URL dinamis (`useSiteSeo.ts`), `noindex, nofollow` untuk rute privat/admin/auth, status HTTP `404` sesungguhnya plus SSR `301` redirect ID numerik ke slug produk, `/sitemap.xml` dinamis, JSON-LD `WebSite` & `Product`, serta uji `@axe-core/playwright`.

---

## Stack & Versi Utama

| Lapisan               | Teknologi & Versi Terpasang                                                | Peran dalam Sistem                                                  |
| :-------------------- | :------------------------------------------------------------------------- | :------------------------------------------------------------------ |
| **Web Framework**     | Nuxt `~4.6.4`, Vue `^3.5.45`, Pinia `^4.0.2`                               | SSR storefront, layout admin, state keranjang & autentikasi         |
| **Bahasa & Validasi** | TypeScript `^6.0.3`, Zod `^4.6.7` (`jitless`)                              | Strict type-safety dan validasi kontrak skema client/server         |
| **Database & Auth**   | Supabase (`@nuxtjs/supabase ^2.0.9`, 53 migrasi SQL)                       | PostgreSQL RPC atomik, Row Level Security, Storage privat, Realtime |
| **Worker & Cache**    | Fastify `^5.12.6`, BullMQ `^6.7.0`, ioredis `^6.0.0`, Pino `^9.6.0`        | Delayed order expiry, DLQ, avatar cleanup, cache, log terstruktur   |
| **Keamanan**          | `nuxt-security ^2.6.0`                                                     | Nonce CSP per-request, header keamanan, proteksi rute               |
| **Pembayaran**        | Midtrans Sandbox (Snap API + SHA-512 Webhook)                              | Token transaksi pembayaran dan verifikasi callback                  |
| **Pengujian**         | Vitest `^4.1.12`, Playwright `^1.62.1`, `@axe-core/playwright`, Grafana k6 | Unit/handler test, E2E Chromium, audit a11y, uji beban konkurensi   |

---

## Struktur Proyek

```text
shelfstack/
├── app/
│   ├── components/         # Primitif UI reusable (ui/), home sections, navbar, footer
│   ├── composables/        # useSiteSeo, useServerPagination, useOrderTracking, dll.
│   ├── features/           # Modul FSD-Lite (activities, admin, auth, cart, notifications, orders, products, wishlist)
│   └── pages/              # 45 rute Nuxt App Router (storefront, akun, checkout, admin)
├── server/
│   ├── api/                # 111 Nitro endpoint handlers di 21 domain API
│   ├── middleware/         # Rate limiting tahan spoofing proxy dan guard autentikasi
│   └── utils/              # Validasi Midtrans, private storage signed URL, PostgREST sanitizer
├── services/order-service/ # Mikroservis Fastify + BullMQ + Redis 7 (order-expiry & avatar-cleanup + DLQ)
├── shared/schemas/         # Skema Zod tunggal yang dipakai bersama client dan server
├── supabase/migrations/    # 53 berkas migrasi PostgreSQL, RPC atomik, trigger state machine, & RLS
├── scripts/load-test/      # Suite Grafana k6 (catalog-browse, checkout-concurrency, webhook-dedup, health-readiness)
├── deploy/                 # Konfigurasi Docker Compose produksi & reverse proxy Nginx
└── tests/                  # Suite pengujian unit Vitest dan E2E + a11y Playwright
```

---

## Quickstart Lokal

> [!IMPORTANT]
> Repositori ini menggunakan **pnpm** secara eksklusif (`pnpm@11.5.3`). Gunakan `pnpm dlx` atau `pnpm exec` alih-alih `npm`, `npx`, `yarn`, atau `bun`.

### Prasyarat

- **Node.js** `>= 22.0.0`
- **pnpm** `>= 11.5.0`
- **Docker & Docker Compose** (untuk stack Supabase lokal dan/atau Redis)

### Langkah Instalasi

1. Salin berkas environment dari [`.env.example`](.env.example):

   ```bash
   cp .env.example .env
   ```

   Isi `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, kredensial Midtrans Sandbox (`MIDTRANS_SERVER_KEY`, `NUXT_PUBLIC_MIDTRANS_CLIENT_KEY`), serta `INTERNAL_SERVICE_KEY`.

2. Pasang dependensi workspace:

   ```bash
   pnpm install --frozen-lockfile
   ```

3. Terapkan migrasi SQL (`supabase/migrations/`) dan seed data demo awal (`supabase/seed.sql`):

   ```bash
   # Opsi A: Stack Supabase lokal via Docker
   pnpm dlx supabase start
   pnpm dlx supabase db reset
   pnpm db:seed:local

   # Opsi B: Hubungkan ke proyek Supabase Cloud yang sudah ada
   pnpm dlx supabase link --project-ref <project-ref>
   pnpm dlx supabase db push
   pnpm db:seed
   ```

4. Jalankan server pengembangan Nuxt di `http://localhost:3000`:

   ```bash
   pnpm dev
   ```

5. _(Opsional)_ Jalankan Redis dan worker mikroservis `@shelfstack/order-service`:

   ```bash
   docker compose -f docker-compose.dev.yml up -d
   pnpm --filter @shelfstack/order-service dev
   ```

### Akun Demo (`/auth/login`)

Tersedia tombol pengisian kredensial 1-klik langsung pada halaman `/auth/login` sesuai data seed:

| Peran         | Email                            | Kata Sandi     | Cakupan Akses                                                                        |
| :------------ | :------------------------------- | :------------- | :----------------------------------------------------------------------------------- |
| **Pelanggan** | `demo-customer@shelfstack.local` | `Password123!` | Katalog, keranjang, checkout Midtrans Sandbox, pelacakan, ulasan, retur              |
| **Admin Ops** | `demo-admin@shelfstack.local`    | `Password123!` | Dasbor KPI, kelola pesanan, review refund & retur, monitor BullMQ/DLQ, stok, live CS |

---

## Verifikasi & Quality Gate

Seluruh perintah pemeriksaan dijalankan memakai `pnpm` di root workspace dan pipeline [CI GitHub Actions](.github/workflows/ci.yml):

| Perintah                                            | Cakupan                                          | Status                                                       |
| :-------------------------------------------------- | :----------------------------------------------- | :----------------------------------------------------------- |
| `pnpm audit --audit-level=high`                     | Audit kerentanan dependensi workspace            | Lolos di CI (0 temuan high/critical)                         |
| `pnpm lint`                                         | ESLint seluruh app dan server Nitro              | `EXIT 0` (0 error, 1 warning `v-html` bawaan)                |
| `pnpm typecheck`                                    | Typecheck Nuxt + Vite via `nuxi typecheck`       | `EXIT 0`                                                     |
| `pnpm --filter @shelfstack/order-service typecheck` | Typecheck mikroservis Fastify                    | `EXIT 0`                                                     |
| `pnpm exec vitest run`                              | Suite unit dan handler test utama                | 163 file / 1.533 test lolos                                  |
| `pnpm --filter @shelfstack/order-service test`      | Unit test Fastify, BullMQ, dan DLQ               | 3 file / 30 test lolos                                       |
| `pnpm build`                                        | Build produksi Nuxt + Nitro                      | `EXIT 0`                                                     |
| `pnpm test:e2e`                                     | E2E Playwright Chromium + `@axe-core/playwright` | 10 spec di `tests/e2e/` (berjalan di CI)                     |
| `pnpm test:load`                                    | Uji konkurensi Grafana k6                        | Skrip aktif ([panduan k6](docs/engineering/load-testing.md)) |

---

## Dokumentasi Terkait

- **Progres & Scope**: [docs/PROGRESS.md](docs/PROGRESS.md) | [docs/BACKLOG.md](docs/BACKLOG.md) | [docs/PRD-ECOMMERCE.md](docs/PRD-ECOMMERCE.md)
- **Arsitektur & Desain**: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | [DESIGN.md](DESIGN.md) | [docs/UX-SPEC.md](docs/UX-SPEC.md)
- **State Machine & Inventori**: [order-state-machine.md](docs/architecture/order-state-machine.md) | [payment-state-machine.md](docs/architecture/payment-state-machine.md) | [inventory.md](docs/architecture/inventory.md)
- **Keamanan, Observabilitas & Uji Beban**: [security.md](docs/engineering/security.md) | [production-hardening.md](docs/engineering/production-hardening.md) | [observability.md](docs/engineering/observability.md) | [load-testing.md](docs/engineering/load-testing.md)
- **Kontribusi & Rilis**: [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md) | [CHANGELOG.md](CHANGELOG.md)
