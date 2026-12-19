-- Fase 2.2: Sub-SKUs granulares por variante/relleno/cobertura y archivo de promociones.

create table if not exists product_skus (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  sku text not null unique,
  parent_sku text not null,
  variant_label text not null default 'Estándar',
  filling_label text,
  coating_label text,
  price_delta numeric(12,2) not null default 0,
  is_available boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists product_skus_product_idx on product_skus (product_id);

create trigger product_skus_set_updated_at
  before update on product_skus
  for each row execute function set_updated_at();

alter table product_skus enable row level security;

create policy "public_select_product_skus" on product_skus
  for select using (
    exists (select 1 from products p where p.id = product_id and p.is_active = true)
  );

create policy "staff_manage_product_skus" on product_skus
  for all
  using (current_app_role() in ('admin', 'operaciones') or has_module_permission('Productos', 'edit'))
  with check (current_app_role() in ('admin', 'operaciones') or has_module_permission('Productos', 'edit'));

-- Promociones: archivado sin eliminar histórico y alcance opcional por variante
alter table promotions add column if not exists is_archived boolean not null default false;
alter table promotions add column if not exists variant_scope text;
