-- Skema Database Cloud (Supabase PostgreSQL) — Aplikasi Kasir SUBUR MAKMUR
-- Jalankan SQL ini di Supabase SQL Editor untuk mengaktifkan sinkronisasi online multi-cabang.

create extension if not exists "uuid-ossp";

create table if not exists public.branches (
  id text primary key,
  name text not null,
  address text default '',
  phone text default '',
  created_at timestamptz default now()
);

create table if not exists public.products (
  id bigint primary key,
  barcode text unique not null,
  name text not null,
  category text not null,
  image text default '',
  description text default '',
  unit text default 'Pcs',
  price_modal numeric not null default 0,
  price_retail numeric not null default 0,
  price_wholesale numeric not null default 0,
  min_stock int not null default 5,
  updated_at timestamptz default now()
);

create table if not exists public.branch_stocks (
  id text primary key, -- format: "{branch_id}_{product_id}"
  branch_id text references public.branches(id) on delete cascade,
  product_id bigint references public.products(id) on delete cascade,
  stock int not null default 0,
  updated_at timestamptz default now()
);

create table if not exists public.transactions (
  id text primary key,
  invoice_number text not null,
  type text not null check (type in ('sale', 'purchase')), -- 'sale' = Pembelian Biasa, 'purchase' = Nota Kulaan
  branch_id text references public.branches(id) on delete set null,
  branch_name text not null,
  cashier_name text not null,
  counterparty_name text default '', -- Nama Pelanggan / Nama Supplier
  price_tier text default 'retail', -- 'retail' | 'wholesale' | 'modal'
  payment_method text not null default 'Tunai',
  subtotal numeric not null default 0,
  discount numeric not null default 0,
  total numeric not null default 0,
  total_modal numeric not null default 0,
  profit numeric not null default 0,
  paid_amount numeric not null default 0,
  change_amount numeric not null default 0,
  notes text default '',
  items jsonb not null default '[]'::jsonb,
  status text not null default 'completed' check (status in ('completed', 'voided')),
  void_reason text default '',
  voided_at timestamptz,
  voided_by text default '',
  created_at timestamptz not null default now()
);

-- Jika tabel products / transactions sudah terlanjur dibuat sebelumnya, jalankan alter berikut:
alter table public.products add column if not exists description text default '';
alter table public.transactions add column if not exists status text not null default 'completed';
alter table public.transactions add column if not exists void_reason text default '';
alter table public.transactions add column if not exists voided_at timestamptz;
alter table public.transactions add column if not exists voided_by text default '';

-- Aktifkan RLS terbuka untuk demo/internal atau sesuaikan dengan Supabase Auth di produksi
alter table public.branches enable row level security;
alter table public.products enable row level security;
alter table public.branch_stocks enable row level security;
alter table public.transactions enable row level security;

create policy "Allow all for anon" on public.branches for all using (true) with check (true);
create policy "Allow all for anon" on public.products for all using (true) with check (true);
create policy "Allow all for anon" on public.branch_stocks for all using (true) with check (true);
create policy "Allow all for anon" on public.transactions for all using (true) with check (true);

create table if not exists public.app_settings (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

alter table public.app_settings enable row level security;
create policy "Allow all for anon" on public.app_settings for all using (true) with check (true);
