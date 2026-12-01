<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/logo-dark.svg" />
    <img alt="ShelfStack" src="public/logo.svg" width="220" />
  </picture>

  <p><strong>Aplikasi e-commerce kurasi berbasis Nuxt 4, PostgreSQL RPC, Midtrans Sandbox, dan worker Fastify + BullMQ.</strong></p>

  <p>
    <a href="https://github.com/arzss-code/shelfstack/actions/workflows/ci.yml">
      <img src="https://github.com/arzss-code/shelfstack/actions/workflows/ci.yml/badge.svg" alt="CI/CD Pipeline" />
    </a>
    <img src="https://img.shields.io/badge/release-v1.1.0--rc.1-141414" alt="Release v1.1.0-rc.1" />
    <img src="https://img.shields.io/badge/runtime-Node%20%3E%3D22%20%7C%20pnpm%2011.5-0066ff" alt="Node >= 22 and pnpm 11.5" />
  </p>
</div>

ShelfStack adalah aplikasi toko online berarsitektur modular yang memisahkan etalase pelanggan, API Nitro, worker latar belakang `@shelfstack/order-service`, serta aturan transaksi di PostgreSQL. Proyek ini dibuat sebagai portofolio rekayasa perangkat lunak full-stack dengan fokus pada integritas stok, kejelasan state pesanan, antrean toleran kegagalan, dan keamanan sisi server.

Di balik antarmukanya, codebase ini mencakup 45 halaman Nuxt, 111 endpoint Nitro API, 53 berkas migrasi SQL Supabase, 15 modul worker Fastify/BullMQ, serta 166 berkas pengujian otomatis.

> [!NOTE]
> **Ruang Lingkup & Asumsi Sistem (`v1.1.0-rc.1`)**
>
> - **Toko Kurasi Tunggal**: Aplikasi dikelola oleh satu pihak (single-vendor), tanpa fitur multi-tenant seller atau komisi lapak.
> - **Midtrans Sandbox**: Integrasi pembayaran Snap (Virtual Account dan QRIS) beserta verifikasi webhook SHA-512 berjalan nyata ke endpoint Sandbox Midtrans karena proyek ini beroperasi untuk keperluan portofolio tanpa akun merchant Live KYB.
> - **Lingkungan Uji**: Suite Vitest memakai mock pada batas Auth, Storage, dan database ketika Docker tidak aktif, sedangkan pengujian konkurensi nyata terhadap instance berjalan dilakukan lewat skenario Grafana k6 (`pnpm test:load`).

---

## Arsitektur Sistem

Lalu lintas dibagi di level Nginx antara aplikasi SSR/Nitro dan layanan worker `@shelfstack/order-service` agar pemrosesan webhook dan antrean Redis berjalan terpisah dari siklus render halaman.

```mermaid
flowchart LR
  Browser["Browser (Nuxt 4 / Vue 3 SSR)"] --> Nginx["Nginx Reverse Proxy"]
  Nginx --> Nitro["Nuxt Nitro API (/api/**)"]
  Nginx --> Fastify["Order Service (/api/v1/orders/webhook)"]
  Nitro --> Supabase[("Supabase PostgreSQL + RLS + Realtime")]
  Nitro -. "Fail-Open Queue & Admin Telemetry" .-> Fastify
  Fastify --> BullMQ[("Redis 7: Cache + BullMQ + DLQ")]
  Fastify --> Supabase
  Midtrans["Midtrans Sandbox Gateway"] --> Nginx
```

---

## Fitur Aplikasi

### Etalase Pelanggan

- **Pencarian & Katalog Terkurasi**: Pencarian instan di bilah navigasi, halaman kategori `/c/[slug]` dengan filter harga, rating, ketersediaan stok, penyortiran, serta tag SEO dinamis.
- **Konfigurasi Produk & Flash Sale**: Pemilih varian warna/material yang sinkron dengan galeri foto dan stok per SKU, badge Flash Sale berhitung mundur, ulasan pembeli terverifikasi, serta estimator ongkos kirim langsung di halaman produk.
- **Keranjang, Kupon, & Koin Loyalitas**: Sinkronisasi keranjang persisten memakai Pinia, validasi voucher kode/klaim kupon, penukaran koin loyalitas (`1` koin bernilai `Rp 1`), dan 4 opsi pengiriman (`Reguler`, `Next Day`, `Instan`, `Kargo`) dengan bebas ongkir otomatis mulai subtotal `Rp 500.000`.
- **Checkout Midtrans & Pelacakan Realtime**: Pembayaran melalui Midtrans Snap Sandbox, penghitung batas bayar 2 jam, halaman lacak resi publik `/tracking` dengan sensor PII, serta pembaruan status pesanan otomatis melalui channel Supabase Realtime.
- **Pembatalan, Refund Order Lunas, & Retur RMA**: Pelanggan dapat membatalkan pesanan `pending`, mengajukan permohonan refund pada pesanan `paid` sebelum resi terbit, serta membuka tiket pengembalian/tukar unit dalam jendela garansi 7 hari lengkap dengan unggah foto bukti.
- **Live Chat CS & PWA**: Widget chat dua arah dengan lampiran gambar privat, pusat notifikasi in-app + desktop browser, dan Service Worker (`public/sw.js`) dengan banner kondisi offline.

### Panel Back-Office Admin (`/admin`)

- **Ringkasan KPI & Tren Penjualan**: Metrik omzet bulanan/total, grafik penjualan berkala, dan peringatan produk dengan stok menipis (`< 5`).
- **Manajemen Pesanan, Fulfillment, & Refund**: Pengelolaan pesanan dengan tab `Pengajuan Refund` dan `Direfund`, review setujui/tolak pembatalan berdasar state machine, input resi atau simulator kurir, cetak label termal A6, invoice cetak, ekspor CSV, serta pratinjau email keluar.
- **Pemantauan Antrean BullMQ & DLQ**: Kartu status antrean `order-expiry` di `/admin/orders` beserta tombol muat ulang atau retry job gagal pada Dead Letter Queue (`order-expiry-dlq`).
- **Inventaris, Varian, & Audit Log**: Manajemen produk (tampilan grid dan tabel dengan `deleted_at` soft delete), pengeditan matriks varian, mutasi restok atomik (`stock_movements`), serta log aktivitas admin secara real-time.
- **CRM Pelanggan, Promo, & Layanan Bantuan**: Daftar segmen pelanggan (`VIP`, `Repeat`, `Pernah Order`, `Belum Order`) dengan tampilan detail Customer 360, pengelolaan kupon/flash sale, moderasi ulasan, penanganan komplain retur (`/admin/returns`), serta inbox Live Chat terpadu.

---

## Masalah Teknis yang Dipecahkan

Beberapa mekanisme berikut dibuat langsung di lapisan basis data dan backend agar alur bisnis tidak bergantung pada validasi browser:

1. **Pencegahan Overselling di PostgreSQL (`create_order`)**: Mutasi stok produk utama, stok varian, kuota kupon, dan saldo koin dieksekusi di dalam satu transaksi RPC memakai nilai integer `*_cents` (bigint) dan penguncian baris terurut (`ORDER BY product_id ASC FOR UPDATE`). Total harga, diskon, dan ongkir selalu dihitung ulang di server.
2. **Pemisahan Status Pesanan, Pembayaran, & Refund**: Trigger PostgreSQL `enforce_order_status_state_machine` dan guard `REFUND_PENDING_CONFLICT` menjaga transisi status (`pending`, `paid`, `shipped`, `completed`, `cancelled`, `refunded`) tetap konsisten. Kegagalan dari gateway (`[GATEWAY_ERROR]`) ditandai terpisah dari penolakan manual Admin agar pelanggan tidak salah mendapat status ditolak.
3. **Antrean Penundaan & Pemulihan Kegagalan (`@shelfstack/order-service`)**: Pembuatan pesanan mendaftarkan delayed job 120 menit pada antrean `order-expiry` (dengan rekonsiliasi periodik tiap 5 menit dan 3 kali retry exponential backoff sebelum masuk ke `order-expiry-dlq`). Penghapusan foto profil lama juga dilindungi antrean retry `avatar-cleanup`.
4. **Hardening Keamanan Server & CSP**: Header `script-src` menggunakan per-request `'nonce-{{nonce}}'` dan mode Zod v4 `jitless` tanpa melonggarkan `'unsafe-eval'`. Webhook Midtrans dan auth antarlayanan memakai `crypto.timingSafeEqual` (fail-closed HTTP `503` saat secret kosong di non-test), filter PostgREST `.or()` disaring lewat `sanitizePostgrestSearchTerm()`, dan berkas unggahan diperiksa binary magic bytes-nya (`detectImageMagicBytes`) sebelum masuk bucket privat berakses signed URL.
5. **SEO Teknis & Disiplin Kode**: Rute publik memancarkan canonical URL reaktif (`app/composables/useSiteSeo.ts`), `/sitemap.xml` dinamis, `Schema.org/Product` (memperhitungkan harga promo Flash Sale) serta `WebSite` JSON-LD, redirect `301` SSR dari ID numerik produk ke slug, HTTP `404` nyata saat slug tidak ada, dan tag `noindex, nofollow` untuk area akun/checkout/admin. Seluruh komponen `.vue` dijaga di bawah batas 300 baris dengan pengetikan TypeScript ketat.

---

## Tech Stack

| Lapisan                  | Teknologi & Versi (sesuai manifes)                                                                | Peran Utama                                                                       |
| :----------------------- | :------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------- |
| **Frontend**             | Nuxt `4.6.4`, Vue `3.5.45`, Pinia `4.0.2`, Tailwind CSS (`@nuxtjs/tailwindcss`)                   | Storefront SSR, halaman interaktif, state klien persisten, mode Terang & Gelap    |
| **Backend Web API**      | Nitro (Nuxt server engine), Zod `4.6.7`, `nuxt-security 2.6.0`                                    | Endpoint `/api/**`, validasi input batas server, CSP nonce, rate limiting         |
| **Basis Data & Storage** | Supabase (`@supabase/supabase-js 2.112.2`), PostgreSQL RPC + RLS                                  | Data transaksional, Supabase Auth/OIDC, Realtime channels, bucket privat & publik |
| **Worker & Cache**       | Fastify `5.12.6`, BullMQ `6.7.0`, ioredis `6.0.0`, Pino `9.6.0`                                   | Pembatalan order otomatis 120 menit, DLQ replay, cleanup avatar, cache Redis      |
| **Pembayaran & Email**   | Midtrans Snap & Core API (Sandbox), Resend (opsional)                                             | Checkout popup/redirect, rekonsiliasi status, notifikasi email transaksional      |
| **Kualitas & Uji**       | TypeScript `6.0.3`, ESLint `10.8.1`, Vitest `4.1.12`, Playwright `1.62.1`, `@axe-core/playwright` | Audit tipe statis, unit/integration test, uji browser E2E, WCAG 2.1 AA, dan k6    |

---

## Struktur Proyek

```text
shelfstack/
├── app/
│   ├── components/         # Primitif Ui* (UiButton, UiCard, dll.) dan UI domain storefront/admin
│   ├── composables/        # Logika reaktif reusable (pagination, SEO, filter, checkout, refund)
│   ├── features/           # Modul terisolasi per domain (auth, cart, orders, products, wishlist, activities)
│   ├── layouts/            # Layout storefront publik dan back-office admin
│   └── pages/              # 45 rute Nuxt (katalog, /c/[slug], /product/[id], /orders/**, /admin/**)
├── server/
│   ├── api/                # 111 handler API Nitro tervalidasi Zod + auth/ownership guard
│   ├── middleware/         # Request ID tracing, trusted IP proxy resolution, & Redis rate limiter
│   ├── plugins/            # Startup env guard & observabilitas server
│   ├── routes/             # Dynamic XML /sitemap.xml
│   └── utils/              # Helper Midtrans, private signed storage, sanitasi query, logger Pino
├── services/order-service/ # Worker & webhook service mandiri (Fastify + Redis + BullMQ + DLQ)
├── shared/                 # Skema Zod, konstanta expiry, utilitas UUID & state shared client-server
├── supabase/
│   ├── migrations/         # 53 berkas SQL migrasi skema, trigger FSM, RLS, & fungsi RPC atomik
│   └── seed.sql            # Data demo awal (5 kategori, produk kurasi, kupon, order multi-status)
├── deploy/                 # Konfigurasi produksi Docker Compose & Nginx reverse proxy
├── scripts/                # Utilitas seeding lokal dan skenario pengujian beban Grafana k6
├── docs/                   # Backlog, progres rilis, arsitektur, serta runbook keamanan/observabilitas
└── tests/
    ├── unit/               # 163 berkas pengujian unit & kontrak handler API
    └── e2e/                # 10 skenario Playwright Chromium + audit aksesibilitas Axe
```

---

## Menjalankan Secara Lokal

> [!IMPORTANT]
> Proyek ini hanya memakai **pnpm** (`pnpm@11.5.3`). Gunakan `pnpm`, `pnpm exec`, atau `pnpm dlx` pada seluruh perintah lokal.

### Prasyarat

- **Node.js** `>= 22.0.0`
- **pnpm** `>= 11.5.0`
- **Docker & Docker Compose** (diperlukan bila menjalankan stack Supabase lokal atau Redis worker secara lokal)

### Langkah Pemasangan

1. Salin berkas template environment dari [`.env.example`](.env.example):

   ```bash
   cp .env.example .env
   ```

   Isi variabel `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, kredensial Midtrans Sandbox (`MIDTRANS_SERVER_KEY`, `NUXT_PUBLIC_MIDTRANS_CLIENT_KEY`), serta `INTERNAL_SERVICE_KEY`.

2. Pasang dependensi workspace:

   ```bash
   pnpm install --frozen-lockfile
   ```

3. Terapkan 53 migrasi SQL (`supabase/migrations/`) dan isi data demo awal (`supabase/seed.sql`):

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

4. Jalankan server Nuxt pada `http://localhost:3000`:

   ```bash
   pnpm dev
   ```

5. _(Opsional)_ Jalankan Redis 7 dan worker `@shelfstack/order-service`:

   ```bash
   docker compose -f docker-compose.dev.yml up -d
   pnpm --filter @shelfstack/order-service dev
   ```

### Akun Demo (`/auth/login`)

Halaman login menyediakan tombol isi cepat 1-klik sesuai data seed standar di `supabase/seed.sql`:

| Peran         | Email                            | Kata Sandi     | Cakupan Pengujian                                                                                   |
| :------------ | :------------------------------- | :------------- | :-------------------------------------------------------------------------------------------------- |
| **Pelanggan** | `demo-customer@shelfstack.local` | `Password123!` | Jelajah katalog, keranjang, checkout Midtrans Sandbox, pelacakan resi, ulasan, komplain/retur       |
| **Admin Ops** | `demo-admin@shelfstack.local`    | `Password123!` | Dasbor KPI, fulfillment pesanan, review pembatalan & refund, monitor BullMQ/DLQ, stok, live chat CS |

---

## Verifikasi & Quality Gate

Hasil pemeriksaan terakhir yang dijalankan pada rilis `v1.1.0-rc.1`:

| Perintah                                            | Ruang Lingkup                                      | Hasil Terakhir                                                                                                            |
| :-------------------------------------------------- | :------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------ |
| `pnpm audit --audit-level=high`                     | Audit kerentanan dependensi workspace              | Lolos di GitHub Actions CI (0 kerentanan high/critical)                                                                   |
| `pnpm lint`                                         | ESLint pada aplikasi Nuxt dan server Nitro         | `EXIT 0` (0 error, 1 warning bawaan `v-html` pada modal invoice)                                                          |
| `pnpm typecheck`                                    | Typecheck statis penuh via `nuxi typecheck`        | `EXIT 0`                                                                                                                  |
| `pnpm --filter @shelfstack/order-service typecheck` | Typecheck mikroservis `@shelfstack/order-service`  | `EXIT 0`                                                                                                                  |
| `pnpm exec vitest run`                              | Unit & integration test (termasuk kontrak handler) | **163 file / 1.533 test lolos**                                                                                           |
| `pnpm --filter @shelfstack/order-service test`      | Unit test Fastify, auth internal, BullMQ, & DLQ    | **3 file / 30 test lolos**                                                                                                |
| `pnpm test:e2e`                                     | E2E Playwright Chromium + Axe WCAG 2.1 AA          | **38 skenario lolos** terhadap build produksi `.output/`                                                                  |
| `pnpm build`                                        | Build bundel produksi Nuxt + Nitro                 | `EXIT 0`                                                                                                                  |
| `pnpm test:load`                                    | Uji beban konkurensi Grafana k6                    | Skrip siap jalan di [`scripts/load-test/`](scripts/load-test/runner.mjs) ([catatan k6](docs/engineering/load-testing.md)) |

---

## Dokumentasi Lanjutan

Rincian perencanaan, desain sistem, dan catatan perubahan disimpan pada berkas terpisah:

- **Progres, Backlog, & Arsitektur**: [docs/PROGRESS.md](docs/PROGRESS.md) · [docs/BACKLOG.md](docs/BACKLOG.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [DESIGN.md](DESIGN.md)
- **Runbook Rekayasa**: [security.md](docs/engineering/security.md) · [production-hardening.md](docs/engineering/production-hardening.md) · [observability.md](docs/engineering/observability.md) · [load-testing.md](docs/engineering/load-testing.md)
- **Kontribusi & Riwayat Rilis**: [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md) · [CHANGELOG.md](CHANGELOG.md)

Status repositori: **private / source-available portfolio** (`"private": true` di [package.json](package.json); belum menyertakan berkas `LICENSE` terpisah).
