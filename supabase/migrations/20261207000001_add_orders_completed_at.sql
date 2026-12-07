-- =========================================================================
-- MIGRATION: 20261207000001_add_orders_completed_at.sql
-- DESCRIPTION: Menambahkan kolom completed_at pada public.orders yang
--              dirujuk oleh RPC transition_order_status dan modul RMA.
-- =========================================================================

alter table public.orders
  add column if not exists completed_at timestamptz;

update public.orders
set completed_at = coalesce(completed_at, updated_at, created_at)
where status = 'completed'
  and completed_at is null;
