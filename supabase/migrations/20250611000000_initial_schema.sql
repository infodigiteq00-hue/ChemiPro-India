-- ChemiPro India — minimal schema (frontend-driven)
-- Run in Supabase SQL Editor or via: supabase db push
--
-- NOT included (unused by current frontend):
--   - Storage buckets (no file uploads)
--   - Edge Functions (auth is client-side via Supabase Auth)
--   - alerts table (alerts are derived from orders; only dismissals are stored)

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.order_status as enum ('open', 'partial', 'closed');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.alert_type as enum (
    'price_mismatch',
    'overdue',
    'new_po_request',
    'partial_pending'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.alert_severity as enum ('warning', 'critical');
exception
  when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- profiles — one row per signed-up user (display name for audit + header)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-create profile on signup (full_name from signUp metadata)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- clients — used by orders + Client Reorder Forecast ("Add New Client")
-- ---------------------------------------------------------------------------
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  product_name text,
  avg_quantity numeric(12, 2),
  avg_price numeric(12, 2),
  avg_interval_days integer,
  last_order_date date,
  predicted_reorder_date date,
  total_orders integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint clients_name_unique unique (name)
);

create index if not exists clients_predicted_reorder_date_idx
  on public.clients (predicted_reorder_date);

-- ---------------------------------------------------------------------------
-- orders — PO management (Index page, Add/Edit/Delete order)
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  po_number text not null,
  client_id uuid not null references public.clients (id) on delete restrict,
  product_name text,
  total_quantity numeric(12, 2) not null check (total_quantity > 0),
  order_date date not null,
  po_rate_per_kg numeric(12, 2) not null check (po_rate_per_kg >= 0),
  status public.order_status not null default 'open',
  notes text,
  expected_next_order_date date,
  next_scheduled_date date,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

create index if not exists orders_client_id_idx on public.orders (client_id);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_po_number_idx on public.orders (po_number);
create index if not exists orders_order_date_idx on public.orders (order_date desc);

-- ---------------------------------------------------------------------------
-- dispatches — actual + planned (is_planned = scheduledDispatches in frontend)
-- ---------------------------------------------------------------------------
create table if not exists public.dispatches (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  batch_no text not null,
  quantity_dispatched numeric(12, 2) not null check (quantity_dispatched > 0),
  dispatch_date date not null,
  transport_details text,
  invoice_raised boolean not null default false,
  pricing_as_per_po boolean not null default true,
  actual_price numeric(12, 2),
  is_planned boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

create index if not exists dispatches_order_id_idx on public.dispatches (order_id);
create index if not exists dispatches_dispatch_date_idx on public.dispatches (dispatch_date);

-- ---------------------------------------------------------------------------
-- alert_dismissals — persist bell dismissals per user (alerts stay computed in app)
-- ---------------------------------------------------------------------------
create table if not exists public.alert_dismissals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  alert_key text not null,
  dismissed_at timestamptz not null default now(),
  constraint alert_dismissals_user_alert_unique unique (user_id, alert_key)
);

create index if not exists alert_dismissals_user_id_idx
  on public.alert_dismissals (user_id);

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists clients_set_updated_at on public.clients;
create trigger clients_set_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists dispatches_set_updated_at on public.dispatches;
create trigger dispatches_set_updated_at
  before update on public.dispatches
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security — internal app: any logged-in user can access all data
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.orders enable row level security;
alter table public.dispatches enable row level security;
alter table public.alert_dismissals enable row level security;

-- profiles
create policy "profiles_select_authenticated"
  on public.profiles for select to authenticated
  using (true);

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- clients
create policy "clients_select_authenticated"
  on public.clients for select to authenticated using (true);
create policy "clients_insert_authenticated"
  on public.clients for insert to authenticated with check (true);
create policy "clients_update_authenticated"
  on public.clients for update to authenticated using (true) with check (true);
create policy "clients_delete_authenticated"
  on public.clients for delete to authenticated using (true);

-- orders
create policy "orders_select_authenticated"
  on public.orders for select to authenticated using (true);
create policy "orders_insert_authenticated"
  on public.orders for insert to authenticated with check (true);
create policy "orders_update_authenticated"
  on public.orders for update to authenticated using (true) with check (true);
create policy "orders_delete_authenticated"
  on public.orders for delete to authenticated using (true);

-- dispatches
create policy "dispatches_select_authenticated"
  on public.dispatches for select to authenticated using (true);
create policy "dispatches_insert_authenticated"
  on public.dispatches for insert to authenticated with check (true);
create policy "dispatches_update_authenticated"
  on public.dispatches for update to authenticated using (true) with check (true);
create policy "dispatches_delete_authenticated"
  on public.dispatches for delete to authenticated using (true);

-- alert_dismissals — users only touch their own dismissals
create policy "alert_dismissals_select_own"
  on public.alert_dismissals for select to authenticated
  using (user_id = auth.uid());
create policy "alert_dismissals_insert_own"
  on public.alert_dismissals for insert to authenticated
  with check (user_id = auth.uid());
create policy "alert_dismissals_delete_own"
  on public.alert_dismissals for delete to authenticated
  using (user_id = auth.uid());
