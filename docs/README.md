# Documentation Index : ShelfStack

Semua dokumen arsitektur, desain, spesifikasi produk, dan engineering aktif berada di dalam direktori `docs/`, sementara Design System utama berada di root proyek ([`DESIGN.md`](../DESIGN.md)).

---

## Desain & UI/UX

- [`DESIGN.md`](../DESIGN.md): Design system utama aplikasi (palet `#ffffff`/`#12131a`, aksen `#0066ff`, tipografi `DM Sans`, radius, dan komponen).
- [`SHOP-DESIGN.md`](./SHOP-DESIGN.md): Referensi spesifikasi desain antarmuka etalase toko dan katalog produk.
- [`UX-SPEC.md`](./UX-SPEC.md): Spesifikasi user experience, layout, serta 5 status interaksi UI (Idle, Loading, Success, Empty, Error).

---

## Produk & Engineering

- [`PRD-ECOMMERCE.md`](./PRD-ECOMMERCE.md): Product Requirements Document lengkap platform E-Commerce ShelfStack.
- [`ARCHITECTURE.md`](./ARCHITECTURE.md): Arsitektur sistem, pola repositori FSD-Lite, integrasi Midtrans, Redis, BullMQ, dan keamanan aplikasi.
- [`PROGRESS.md`](./PROGRESS.md): Pelacak kemajuan pengembangan dan status sprint terkini (wajib dibaca agen AI sebelum bekerja).
- [`BACKLOG.md`](./BACKLOG.md): Scope backlog, acceptance criteria, dan milestone pengerjaan fitur.

### State Machines & Core Architecture ([`architecture/`](./architecture/))

- [`inventory.md`](./architecture/inventory.md): Mekanisme mutasi stok atomik, reservasi stok (`on_hand`, `reserved`, `available`), dan pemulihan stok.
- [`order-state-machine.md`](./architecture/order-state-machine.md): Diagram dan aturan transisi state order yang sah beserta actor dan side effects.
- [`payment-state-machine.md`](./architecture/payment-state-machine.md): Siklus status pembayaran Midtrans, verifikasi signature, dan jaminan idempotensi webhook.

### Engineering & Production Hardening ([`engineering/`](./engineering/))

- [`load-testing.md`](./engineering/load-testing.md): Konfigurasi dan skenario uji beban k6 serta target latensi endpoints kritikal.
- [`observability.md`](./engineering/observability.md): Desain logging terstruktur Pino, korelasi `X-Request-Id`, dan pemantauan health check.
- [`production-hardening.md`](./engineering/production-hardening.md): Daftar periksa kesiapan deployment Docker + Nginx dan konfigurasi environment.
- [`security.md`](./engineering/security.md): Model ancaman, kontrol OWASP Top 10, CSP (`nuxt-security`), dan proteksi endpoint internal/webhook.

---

## Architecture Decision Records ([`ADR/`](./ADR/))

- [`001-nuxt-supabase.md`](./ADR/001-nuxt-supabase.md): Pemilihan Nuxt 4 dan Supabase PostgreSQL sebagai fondasi aplikasi.
- [`002-fsd-lite.md`](./ADR/002-fsd-lite.md): Penerapan arsitektur fitur terisolasi FSD-Lite pada sisi frontend.
- [`003-price-cents-rpc.md`](./ADR/003-price-cents-rpc.md): Kalkulasi harga berbasis integer smallest unit dan RPC PostgreSQL.
- [`004-single-supabase-project.md`](./ADR/004-single-supabase-project.md): Strategi penggunaan proyek Supabase tunggal terhubung ke layanan order microservice.
- [`005-order-state-payment-state-separation.md`](./ADR/005-order-state-payment-state-separation.md): Pemisahan eksplisit antara state order dan state pembayaran.
