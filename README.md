<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/logo-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="public/logo.svg" />
  <img src="public/logo.svg" alt="ShelfStack logo" height="44" />
</picture>

<br />

<p>
  <strong>Toko online single-vendor yang dibangun dengan Nuxt 4, Supabase PostgreSQL, Redis, BullMQ, dan Midtrans Sandbox.</strong>
</p>

<p>
  <a href="https://shelfstack.atsiilaarya.me">Demo langsung</a> &middot;
  <a href="#alur-fitur-utama">Alur fitur</a> &middot;
  <a href="#masalah-yang-diselesaikan">Masalah dan solusi</a> &middot;
  <a href="#arsitektur-sistem">Arsitektur</a> &middot;
  <a href="#mulai-di-komputer-lokal">Mulai di lokal</a> &middot;
  <a href="#pengujian">Pengujian</a>
</p>

<p>
  <sub>Rilis <code>v1.1.1</code> &middot; Node.js 22+ &middot; pnpm 11.5 &middot; <a href="https://github.com/arzss-code/shelfstack/actions/workflows/ci.yml">Status CI</a></sub>
</p>

<picture>
  <source srcset="docs/assets/shelfstack-showcase.webp" type="image/webp" />
  <img src="docs/assets/shelfstack-showcase.poster.jpg" alt="Alur ShelfStack dari memilih produk, checkout Midtrans Sandbox, kendali admin, hingga pelacakan pesanan" width="100%" />
</picture>

<p>
  <sub>Preview animasi WebP di atas berjalan otomatis tanpa suara di halaman GitHub. Untuk versi video lengkap beserta efek suara klik interaktif, unduh <a href="docs/assets/shelfstack-showcase.mp4"><code>docs/assets/shelfstack-showcase.mp4</code></a>.</sub>
</p>

</div>

ShelfStack dibuat sebagai proyek portofolio rekayasa web dengan fokus pada keamanan transaksi, penguncian stok saat checkout bersamaan, pemisahan status pesanan dan pembayaran, serta antrean latar belakang memakai Redis dan BullMQ.

> [!NOTE]
> Proyek ini sengaja memakai batas lingkungan berikut pada rilis `v1.1.1`:
>
> - Seluruh barang dijual oleh satu toko resmi, bukan marketplace multi-penjual.
> - Pembayaran memakai Midtrans Sandbox secara nyata (tanpa lapisan mock), karena proyek tidak menggunakan akun merchant produksi berizin KYB.
> - Ketika Docker lokal sedang tidak menyala, suite unit test Vitest memakai simulasi di lapisan auth dan storage, sedangkan uji beban konkurensi nyata memakai skrip Grafana k6.

---

## Alur fitur utama

<table>
<tr>
<td width="50%" valign="middle">

### Etalase dan pencarian katalog

Pembeli menyaring 25 produk berdasarkan kategori, rentang harga rupiah, dan ketersediaan barang. Saat mengetik di kotak pencarian atas (`/api/products/search-instant`), saran barang beserta foto kecil dan harga langsung tampil tanpa memuat ulang halaman.

</td>
<td width="50%">
  <picture>
    <source srcset="docs/assets/feature-storefront.webp" type="image/webp" />
    <img src="docs/assets/feature-storefront.poster.jpg" alt="Klik kategori Tech dan Gadget pada katalog ShelfStack" width="100%" />
  </picture>
</td>
</tr>
<tr>
<td width="50%">
  <picture>
    <source srcset="docs/assets/feature-checkout.webp" type="image/webp" />
    <img src="docs/assets/feature-checkout.poster.jpg" alt="Pemilihan varian, keranjang belanja, dan potongan voucher SUPERDEAL saat checkout" width="100%" />
  </picture>
</td>
<td width="50%" valign="middle">

### Pilih varian dan bayar lewat Midtrans

Saat tombol Bayar Sekarang ditekan, fungsi RPC PostgreSQL `create_order` mengunci baris produk terkait (`FOR UPDATE`) supaya stok tidak minus. Subtotal barang, potongan voucher, penukaran koin, ongkos kirim, dan PPN 11% semuanya dihitung ulang di server sebelum token pembayaran Midtrans diterbitkan.

</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Kelola pesanan dan retur di panel admin

Status pengiriman dipisah dari status pembayaran dan dijaga oleh trigger PostgreSQL. Jika pembeli mengajukan pembatalan pada order yang sudah dibayar, tombol Kirim Pesanan otomatis terkunci sampai pengajuan refund diputuskan. Admin juga meninjau tiket komplain 7 hari beserta foto bukti dan resi unit pengganti di `/admin/returns`.

</td>
<td width="50%">
  <picture>
    <source srcset="docs/assets/feature-admin.webp" type="image/webp" />
    <img src="docs/assets/feature-admin.poster.jpg" alt="Modal peninjauan komplain dan retur admin pada ShelfStack" width="100%" />
  </picture>
</td>
</tr>
<tr>
<td width="50%">
  <picture>
    <source srcset="docs/assets/feature-tracking.webp" type="image/webp" />
    <img src="docs/assets/feature-tracking.poster.jpg" alt="Pelacakan status pesanan real-time dan tampilan ponsel 390px" width="100%" />
  </picture>
</td>
<td width="50%" valign="middle">

### Pantau pesanan real-time dari desktop sampai ponsel

Pembeli dapat melihat status pesanan bergerak otomatis dari Dipesan hingga Selesai melalui Supabase Realtime dan sinkronisasi berkala, mencetak invoice atau label resi, serta membuka halaman yang sama di layar ponsel 390px tanpa geser samping.

</td>
</tr>
</table>

---

## Fitur yang tersedia

<table>
<tr>
<td width="50%" valign="top">

### Sisi pembeli

Pembeli bisa menyimpan banyak alamat dengan satu alamat utama otomatis (`/account/addresses`), meninjau mutasi koin loyalitas (`/account/coins`), dan memakai voucher di dompet akun (`/account/vouchers`). Saat barang sudah dibayar, pembeli dapat mengajukan refund sebelum pengiriman atau membuat tiket retur 7 hari dengan unggah foto bukti yang dilindungi signed URL privat.

</td>
<td width="50%" valign="top">

### Sisi admin

Admin punya halaman ringkasan omzet harian, pelacak produk dengan stok di bawah 5 unit, dan filter segmen pelanggan (`VIP`, `Repeat`, `Pernah Order`, `Belum Order`). Seluruh daftar pesanan, produk, voucher, flash sale, retur, ulasan, dan log aktivitas memakai pagination sisi server (`useServerPagination`) plus live chat bantuan pelanggan di `/admin/support`.

</td>
</tr>
</table>

---

## Masalah yang diselesaikan

| Masalah                                                | Cara ShelfStack menanganinya                                                                                                                                 |
| :----------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stok minus saat dua pembeli checkout bersamaan         | Fungsi `create_order` di PostgreSQL mengunci baris produk secara terurut (`ORDER BY product_id ASC FOR UPDATE`) sebelum mengurangi stok.                     |
| Harga atau ongkos kirim diubah dari browser            | Server Nitro menghitung ulang total barang, tarif ongkir (`shared/schemas/shipping.ts`), diskon voucher, koin, dan pajak memakai bilangan bulat `*_cents`.   |
| Webhook pembayaran masuk ganda atau terlambat          | Handler notifikasi mengecek tanda tangan `SHA512` memakai `crypto.timingSafeEqual`, memvalidasi nominal tagihan, dan menolak penimpaan status akhir pesanan. |
| Order dibiarkan menggantung tanpa dibayar              | Pesanan baru menjadwalkan delayed job 120 menit di antrean BullMQ `order-expiry`, disertai sweep tiap 5 menit dan antrean gagal `order-expiry-dlq`.          |
| Hapus foto profil atau kirim email mengganggu checkout | Email dicatat non-blocking lewat `email_outbox`, sedangkan hapus avatar lama yang gagal akan dijadwalkan ulang lewat queue `avatar-cleanup`.                 |
| Validasi Zod v4 memblokir Content Security Policy      | Zod v4 dijalankan pada mode `jitless` (`app/plugins/00.zod-jitless.ts`) sehingga CSP `script-src` tetap memakai `'nonce-{{nonce}}'` tanpa `'unsafe-eval'`.   |

---

## Arsitektur sistem

Aplikasi web berjalan di Nuxt 4 dan Nitro sebagai server API utama, sementara pekerjaan asinkron dan webhook internal ditangani oleh layanan `@shelfstack/order-service` (Fastify, Redis 7, dan BullMQ) di belakang Nginx.

```mermaid
flowchart LR
  Browser["Browser (Nuxt 4 / Vue 3 SSR)"] --> Nginx["Nginx Reverse Proxy"]
  Nginx --> Nitro["Nuxt Nitro API (/api/**)"]
  Nginx --> Fastify["Order Service (/api/v1/**)"]
  Nitro --> Supabase[("Supabase PostgreSQL + RLS + Realtime")]
  Nitro -. "Antrean & Telemetri (Fail-Open)" .-> Fastify
  Fastify --> BullMQ[("Redis 7: Cache + BullMQ + DLQ")]
  Fastify --> Supabase
  Midtrans["Midtrans Sandbox"] --> Nginx
```

Kode frontend dibagi ke dalam 8 folder domain di `app/features/` dan 11 komponen dasar di `app/components/ui/`, dengan batas maksimal 300 baris per komponen serta TypeScript ketat tanpa `: any`. Di sisi server, terdapat 111 endpoint Nitro di `server/api/`, 53 migrasi SQL di `supabase/migrations/`, serta 15 modul layanan antrean dan webhook di `services/order-service/src/`.

Dari sisi SEO dan aksesibilitas, halaman publik memiliki canonical URL dinamis (`useSiteSeo.ts`), `/sitemap.xml`, markup JSON-LD (`WebSite` dan `Product`), redirect 301 dari ID numerik produk ke slug kanonik, status HTTP 404 saat produk tidak ditemukan, serta tag `noindex, nofollow` pada halaman akun dan admin.

---

## Teknologi utama

| Lapisan           | Paket dan versi                                                            | Peran                                                        |
| :---------------- | :------------------------------------------------------------------------- | :----------------------------------------------------------- |
| Web dan UI        | Nuxt `~4.6.4`, Vue `^3.5.45`, Pinia `^4.0.2`                               | Storefront SSR, panel admin, state keranjang                 |
| Bahasa dan skema  | TypeScript `^6.0.3`, Zod `^4.6.7` (`jitless`)                              | Pengetikan ketat dan validasi skema tunggal                  |
| Database dan Auth | Supabase (`@nuxtjs/supabase ^2.0.9`)                                       | PostgreSQL RPC, Row Level Security, Storage privat, Realtime |
| Worker dan Cache  | Fastify `^5.12.6`, BullMQ `^6.7.0`, ioredis `^6.0.0`, Pino `^9.6.0`        | Kedaluwarsa pesanan 120 menit, DLQ, retry cleanup avatar     |
| Keamanan          | `nuxt-security ^2.6.0`                                                     | Nonce CSP per-request dan header keamanan HTTP               |
| Pembayaran        | Midtrans Sandbox (Snap API + SHA-512)                                      | Pembayaran transaksi dan verifikasi webhook                  |
| Pengujian         | Vitest `^4.1.12`, Playwright `^1.62.1`, `@axe-core/playwright`, Grafana k6 | Unit test, E2E browser, audit aksesibilitas, uji beban       |

---

## Struktur direktori

```text
shelfstack/
├── app/
│   ├── components/         # Primitif UI (ui/), bagian beranda, navbar, footer
│   ├── composables/        # useSiteSeo, useServerPagination, useOrderTracking, dll.
│   ├── features/           # 8 modul fitur terisolasi (cart, orders, products, admin, dll.)
│   └── pages/              # 45 halaman Nuxt App Router
├── server/
│   ├── api/                # 111 endpoint Nitro API dalam 21 kelompok rute
│   ├── middleware/         # Rate limiter dan penjaga sesi/peran admin
│   └── utils/              # Verifikasi Midtrans, private storage, sanitizer kueri
├── services/order-service/ # Layanan Fastify + BullMQ + Redis 7
├── shared/schemas/         # Skema validasi Zod yang dipakai bersama client dan server
├── supabase/migrations/    # 53 berkas migrasi SQL, RPC atomik, trigger, dan RLS
├── scripts/load-test/      # Skenario Grafana k6 untuk katalog, checkout, webhook, health
├── deploy/                 # Konfigurasi Docker Compose produksi dan Nginx
└── tests/                  # Suite unit Vitest serta E2E + a11y Playwright
```

---

## Mulai di komputer lokal

Proyek ini hanya memakai `pnpm` (`pnpm@11.5.3`). Hindari memakai `npm`, `npx`, `yarn`, atau `bun` saat memasang paket maupun menjalankan skrip.

### Kebutuhan sistem

- Node.js `>= 22.0.0`
- pnpm `>= 11.5.0`
- Docker dan Docker Compose (jika ingin menjalankan Supabase atau Redis lokal)

### Langkah menjalankan

1. Salin [`.env.example`](.env.example) menjadi `.env` lalu isi kunci Supabase (`NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`), Midtrans Sandbox (`MIDTRANS_SERVER_KEY`, `NUXT_PUBLIC_MIDTRANS_CLIENT_KEY`), dan `INTERNAL_SERVICE_KEY`:

   ```bash
   cp .env.example .env
   ```

2. Pasang dependensi workspace:

   ```bash
   pnpm install --frozen-lockfile
   ```

3. Terapkan migrasi SQL dan isi data awal dari `supabase/seed.sql`:

   ```bash
   # Memakai Supabase lokal lewat Docker
   pnpm dlx supabase start
   pnpm dlx supabase db reset
   pnpm db:seed:local

   # Memakai proyek Supabase Cloud yang sudah ada
   pnpm dlx supabase link --project-ref <project-ref>
   pnpm dlx supabase db push
   pnpm db:seed
   ```

4. Jalankan server pengembangan Nuxt di `http://localhost:3000`:

   ```bash
   pnpm dev
   ```

5. Jalankan Redis dan worker `@shelfstack/order-service` di terminal terpisah bila ingin menguji antrean BullMQ dan cache:

   ```bash
   docker compose -f docker-compose.dev.yml up -d
   pnpm --filter @shelfstack/order-service dev
   ```

### Akun demo (`/auth/login`)

Halaman login menyediakan tombol isi cepat 1-klik sesuai data `supabase/seed.sql`:

| Peran     | Email                            | Kata sandi     | Cakupan                                                                           |
| :-------- | :------------------------------- | :------------- | :-------------------------------------------------------------------------------- |
| Pembeli   | `demo-customer@shelfstack.local` | `Password123!` | Katalog, keranjang, checkout Midtrans Sandbox, lacak pesanan, ulasan, retur       |
| Admin Ops | `demo-admin@shelfstack.local`    | `Password123!` | Ringkasan toko, kelola pesanan, ulas refund dan retur, monitor antrean, live chat |

---

## Pengujian

Seluruh perintah dijalankan menggunakan `pnpm` dan terhubung ke alur [CI GitHub Actions](.github/workflows/ci.yml):

| Perintah                                            | Ruang lingkup                                      | Hasil terverifikasi                                       |
| :-------------------------------------------------- | :------------------------------------------------- | :-------------------------------------------------------- |
| `pnpm audit --audit-level=high`                     | Audit kerentanan dependensi                        | `EXIT 0` (0 temuan high/critical)                         |
| `pnpm lint`                                         | ESLint seluruh app dan Nitro server                | `EXIT 0` (0 error, 1 warning bawaan `v-html`)             |
| `pnpm typecheck`                                    | Typecheck penuh Nuxt via `nuxi typecheck`          | `EXIT 0`                                                  |
| `pnpm --filter @shelfstack/order-service typecheck` | Typecheck layanan Fastify                          | `EXIT 0`                                                  |
| `pnpm exec vitest run`                              | Unit dan handler test aplikasi utama               | 163 file, 1.533 test lolos                                |
| `pnpm --filter @shelfstack/order-service test`      | Unit test Fastify, BullMQ, dan DLQ                 | 3 file, 30 test lolos                                     |
| `pnpm build`                                        | Build produksi Nuxt dan Nitro                      | `EXIT 0`                                                  |
| `pnpm test:e2e`                                     | E2E Playwright Chromium dan `@axe-core/playwright` | 10 berkas spec di `tests/e2e/` (berjalan di CI)           |
| `pnpm test:load`                                    | Uji beban Grafana k6                               | Tersedia ([panduan k6](docs/engineering/load-testing.md)) |

---

## Dokumen rujukan

- Progres sprint dan batas teknis: [docs/PROGRESS.md](docs/PROGRESS.md) dan [docs/BACKLOG.md](docs/BACKLOG.md)
- Arsitektur fitur, spesifikasi produk, dan design system: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/PRD-ECOMMERCE.md](docs/PRD-ECOMMERCE.md), [DESIGN.md](DESIGN.md), [docs/UX-SPEC.md](docs/UX-SPEC.md)
- Aturan state pesanan, pembayaran, dan stok: [order-state-machine.md](docs/architecture/order-state-machine.md), [payment-state-machine.md](docs/architecture/payment-state-machine.md), [inventory.md](docs/architecture/inventory.md)
- Keamanan, kesiapan server, logging, dan uji beban: [security.md](docs/engineering/security.md), [production-hardening.md](docs/engineering/production-hardening.md), [observability.md](docs/engineering/observability.md), [load-testing.md](docs/engineering/load-testing.md)
- Panduan kontribusi dan riwayat rilis: [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md) dan [CHANGELOG.md](CHANGELOG.md)
