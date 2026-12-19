-- Fase 2.4: Finanzas y Cierre Diario inmutable (Web + POS manual independiente).

create table if not exists daily_closures (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id),
  business_date date not null,
  closure_type text not null check (closure_type in ('partial', 'total')),
  web_sales_total numeric(12,2) not null default 0,
  mp_settled_total numeric(12,2) not null default 0,
  store_cash_reported numeric(12,2) not null default 0,
  pos_manual_total numeric(12,2) not null default 0,
  refunds_total numeric(12,2) not null default 0,
  discounts_total numeric(12,2) not null default 0,
  points_redeemed_clp numeric(12,2) not null default 0,
  difference_amount numeric(12,2) not null default 0,
  notes text,
  status text not null check (status in ('confirmed', 'reopened')) default 'confirmed',
  closed_by uuid not null references profiles(id),
  closed_at timestamptz not null default now(),
  reopen_reason text,
  reopened_by uuid references profiles(id) on delete set null,
  reopened_at timestamptz,
  created_at timestamptz not null default now()
);

-- Solo un cierre total confirmado activo por sucursal y fecha comercial
create unique index if not exists daily_closures_one_confirmed_total_per_day
  on daily_closures (store_id, business_date)
  where closure_type = 'total' and status = 'confirmed';

alter table daily_closures enable row level security;

create policy "finanzas_select_daily_closures" on daily_closures
  for select using (
    current_app_role() = 'admin'
    or has_module_permission('Venta diaria y Cierre', 'view')
  );

create policy "finanzas_insert_daily_closures" on daily_closures
  for insert with check (
    current_app_role() = 'admin'
    or has_module_permission('Venta diaria y Cierre', 'edit')
  );

-- Reapertura excepcional exclusiva de Admin (nunca borrar cierres)
create policy "admin_reopen_daily_closures" on daily_closures
  for update using (current_app_role() = 'admin')
  with check (current_app_role() = 'admin' and (status <> 'reopened' or reopen_reason is not null));
