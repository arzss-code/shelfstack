# ShelfStack

[![CI/CD Pipeline](https://github.com/arzss-code/shelfstack/actions/workflows/ci.yml/badge.svg)](https://github.com/arzss-code/shelfstack/actions/workflows/ci.yml)
![Status: v1.1.0-rc.1](https://img.shields.io/badge/release-v1.1.0--rc.1-141414)
![Node >= 22 | pnpm 11](https://img.shields.io/badge/runtime-Node%20%3E%3D22%20%7C%20pnpm%2011.5-3178C6)

Platform e-commerce kurasi single-vendor berbasis **Nuxt 4**, **Nitro**, **Supabase (PostgreSQL, Auth, Storage, Realtime)**, **Midtrans Sandbox**, dan worker mikroservis **Fastify + Redis 7 + BullMQ** (`@shelfstack/order-service`).

ShelfStack dibangun untuk mendemonstrasikan praktik rekayasa backend-frontend terukur: mutasi stok dan transaksi atomik di PostgreSQL, pemisahan state machine pesanan dan pembayaran, antrean keterlambatan pembayaran beserta Dead Letter Queue (`order-expiry-dlq`), retry penghapusan aset avatar (`avatar-cleanup`), serta hardening CSP dan validasi input sisi server.

> [!NOTE]
> **Status Rilis & Batasan Ruang Lingkup (`v1.1.0-rc.1`)**
>
> - **Single-Vendor Storefront**: Dirancang untuk toko kurasi resmi, bukan marketplace multi-penjual.
> - **Midtrans Sandbox**: Integrasi Snap API dan verifikasi webhook SHA-512 berjalan nyata pada mode Sandbox tanpa akun merchant produksi Live KYB.
> - **Lingkungan Pengujian**: Suite Vitest memakai mock di batas Auth/Storage/PostgreSQL saat Docker lokal tidak aktif; skenario konkurensi nyata tersedia pada suite Grafana k6 (`pnpm test:load`).

---

## Arsitektur Sistem

Topologi memisahkan aplikasi Nuxt SSR/Nitro dari worker asinkron `@shelfstack/order-service` di belakang Nginx reverse proxy:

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

## Jaminan Rekayasa Utama

1. **Integritas Transaksional PostgreSQL**:
   Mutasi stok parent dan varian, kuota kupon, serta saldo koin loyalitas dijalankan atomik di dalam RPC `create_order` memakai integer `*_cents` dan penguncian baris deterministik (`ORDER BY product_id ASC FOR UPDATE`). Harga, ongkos kirim, dan diskon dihitung penuh di server (`shared/schemas/`, `supabase/migrations/`).
2. **Pemisahan State Machine Pesanan & Pembayaran**:
   Transisi status pesanan (`pending`, `paid`, `shipped`, `completed`, `cancelled`, `refunded`) dijaga trigger PostgreSQL `enforce_order_status_state_machine` dan guard `REFUND_PENDING_CONFLICT`. Kegagalan gateway refund (`[GATEWAY_ERROR]`) dipisahkan secara eksplisit dari penolakan refund oleh Admin (`shared/schemas/refund-request.ts`).
3. **Antrean BullMQ & Dead Letter Queue (`services/order-service`)**:
   Setiap pesanan baru menjadwalkan delayed job 120 menit pada antrean `order-expiry` dengan rekonsiliasi berkala setiap 5 menit, exponential backoff 3 kali, dan eskalasi ke `order-expiry-dlq`. Pembersihan foto profil lama menggunakan antrean retry `avatar-cleanup` dengan validasi kepemilikan folder.
4. **Hardening Keamanan & CSP (`nuxt.config.ts`, `server/`)**:
   - CSP `script-src` memakai `'nonce-{{nonce}}'` per-request disertai mode `jitless` Zod v4 tanpa `'unsafe-eval'`.
   - Verifikasi signature webhook Midtrans dan header rahasia internal (`x-internal-secret`) memakai `crypto.timingSafeEqual` dengan perilaku fail-closed (`HTTP 503`) di non-test bila key belum terpasang.
   - Sanitasi filter PostgREST `.or()` via `sanitizePostgrestSearchTerm()`, inspeksi magic bytes (`detectImageMagicBytes`) untuk unggahan gambar, bucket privat (`return-proofs`, `chat-attachments`) dengan signed URL, dan pembatasan proxy IP header pada `03.rate-limit.ts` serta route rule Nitro.
5. **SEO Teknis & Standar Komponen**:
   - Canonical URL dinamis (`app/composables/useSiteSeo.ts`), directive `noindex, nofollow` pada rute akun/checkout/admin/autentikasi, status HTTP `404` pada slug tidak ditemukan, SSR `301` redirect ID numerik produk ke slug kanonik, `/sitemap.xml` dinamis, serta JSON-LD `WebSite` dan `Product`.
   - Pengetikan TypeScript ketat (`0` casting `: any` di kode aplikasi dan server yang diperiksa `audit-stage3-tokens-ux-and-typing.spec.ts`) serta batas ukuran berkas komponen `<= 300` baris.

---

## Quickstart Lokal

> [!IMPORTANT]
> Repositori ini menggunakan **pnpm** secara eksklusif (`pnpm@11.5.3`). Jangan menjalankan `npm`, `npx`, `yarn`, atau `bun` pada script maupun instalasi dependensi.

### Prasyarat

- **Node.js** `>= 22.0.0`
- **pnpm** `>= 11.5.0`
- **Docker & Docker Compose** (opsional, untuk menjalankan Redis dan/atau stack Supabase lokal)

### Langkah Instalasi

1. Salin berkas environment dari [`.env.example`](.env.example):

   ```bash
   cp .env.example .env
   ```

   Isi `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, kredensial Midtrans Sandbox (`MIDTRANS_SERVER_KEY`, `NUXT_PUBLIC_MIDTRANS_CLIENT_KEY`), dan `INTERNAL_SERVICE_KEY`.

2. Pasang seluruh dependensi workspace:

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

Tersedia pengisian kredensial 1-klik langsung di `/auth/login` untuk data hasil seed lokal:

| Peran         | Email                            | Kata Sandi     | Cakupan Akses                                                         |
| :------------ | :------------------------------- | :------------- | :-------------------------------------------------------------------- |
| **Pelanggan** | `demo-customer@shelfstack.local` | `Password123!` | Katalog, keranjang, checkout Midtrans Sandbox, pelacakan, ulasan, RMA |
| **Admin Ops** | `demo-admin@shelfstack.local`    | `Password123!` | Dasbor KPI, pesanan, review refund, monitor BullMQ/DLQ, stok, live CS |

---

## Verifikasi & Quality Gate

| Perintah                                            | Ruang Lingkup                                         | Hasil Terverifikasi Terakhir (`v1.1.0-rc.1`)                                   |
| :-------------------------------------------------- | :---------------------------------------------------- | :----------------------------------------------------------------------------- |
| `pnpm audit --audit-level=high`                     | Audit kerentanan dependensi workspace                 | Lolos di CI (0 temuan high/critical)                                           |
| `pnpm lint`                                         | ESLint pada app dan server Nitro                      | `EXIT 0` (0 error, 1 warning bawaan `v-html`)                                  |
| `pnpm typecheck`                                    | Typecheck penuh Nuxt + Vite via `nuxi typecheck`      | `EXIT 0`                                                                       |
| `pnpm --filter @shelfstack/order-service typecheck` | Typecheck mikroservis Fastify                         | `EXIT 0`                                                                       |
| `pnpm exec vitest run`                              | Unit & integration test suite utama                   | 163 file / 1.533 test lolos                                                    |
| `pnpm --filter @shelfstack/order-service test`      | Unit test Fastify, BullMQ, dan DLQ                    | 3 file / 30 test lolos                                                         |
| `pnpm test:e2e`                                     | Playwright Chromium + audit aksesibilitas WCAG 2.1 AA | 38 skenario lolos pada server produksi `.output/`                              |
| `pnpm build`                                        | Kompilasi bundel produksi Nuxt + Nitro                | `EXIT 0`                                                                       |
| `pnpm test:load`                                    | Uji beban konkurensi Grafana k6                       | Tersedia untuk instance aktif ([panduan k6](docs/engineering/load-testing.md)) |

---

## Peta Dokumentasi

Alih-alih menduplikasi spesifikasi teknis di halaman utama, dokumentasi terperinci dipelihara terpisah:

- **Status & Perencanaan**: [docs/PROGRESS.md](docs/PROGRESS.md) | [docs/BACKLOG.md](docs/BACKLOG.md) | [docs/README.md](docs/README.md)
- **Arsitektur & Desain**: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | [DESIGN.md](DESIGN.md) | [ADR-001](docs/ADR/001-nuxt-supabase.md) .. [ADR-005](docs/ADR/005-order-state-payment-state-separation.md)
- **Runbook Rekayasa**: [security.md](docs/engineering/security.md) | [production-hardening.md](docs/engineering/production-hardening.md) | [observability.md](docs/engineering/observability.md) | [load-testing.md](docs/engineering/load-testing.md)
- **Kontribusi & Riwayat Rilis**: [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md) | [CHANGELOG.md](CHANGELOG.md)

Status repositori: **private / source-available portfolio** (`"private": true` di [package.json](package.json); belum menyertakan berkas `LICENSE` terpisah).
