-- Consolidado atómico ReyOS 2.1 (Fase 2)
begin;

-- === supabase\migrations\20261218000100_custom_roles_rbac.sql ===
-- Fase 2.1: Roles personalizables y matriz granular Ver/Editar por apartado.
-- Regla de seguridad: Gerente NUNCA puede otorgar acceso a ConfiguraciÃ³n,
-- Usuarios/Roles ni AuditorÃ­a; solo Admin tiene esa facultad en RLS y servidor.

create table if not exists custom_roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null default '',
  is_active boolean not null default true,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger custom_roles_set_updated_at
  before update on custom_roles
  for each row execute function set_updated_at();

create table if not exists custom_role_permissions (
  id uuid primary key default gen_random_uuid(),
  role_id uuid not null references custom_roles(id) on delete cascade,
  module_key text not null,
  can_view boolean not null default false,
  can_edit boolean not null default false,
  unique (role_id, module_key),
  constraint custom_role_edit_implies_view check (not can_edit or can_view)
);

-- Ampliar roles base en profiles e incorporar vÃ­nculo opcional a rol personalizado
alter table profiles drop constraint if exists profiles_role_check;
alter table profiles add constraint profiles_role_check
  check (role in ('customer', 'admin', 'gerente', 'marketing', 'operaciones', 'repartidor'));

alter table profiles add column if not exists custom_role_id uuid references custom_roles(id) on delete set null;

-- Helper central de permisos (SECURITY DEFINER para evitar recursiÃ³n en RLS)
create or replace function public.has_module_permission(p_module text, p_mode text default 'view')
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from profiles p
    left join custom_role_permissions crp
      on crp.role_id = p.custom_role_id
      and crp.module_key = p_module
    where p.id = auth.uid()
      and p.is_active = true
      and (
        p.role = 'admin'
        or (
          p.role = 'gerente'
          and p_module not in ('sistema_auditoria', 'auditoria')
        )
        or (
          crp.id is not null
          and (
            (p_mode = 'view' and crp.can_view = true)
            or (p_mode = 'edit' and crp.can_edit = true)
          )
        )
      )
  );
$$;

alter table custom_roles enable row level security;
alter table custom_role_permissions enable row level security;

-- Lectura de roles: Admin y Gerente
create policy "admin_gerente_select_custom_roles" on custom_roles
  for select using (current_app_role() in ('admin', 'gerente'));

create policy "admin_gerente_select_custom_role_permissions" on custom_role_permissions
  for select using (current_app_role() in ('admin', 'gerente'));

-- Escritura de roles: Admin total; Gerente puede crear/editar roles operativos
create policy "admin_manage_custom_roles" on custom_roles
  for all using (current_app_role() = 'admin')
  with check (current_app_role() = 'admin');

create policy "gerente_manage_custom_roles" on custom_roles
  for all using (current_app_role() = 'gerente')
  with check (current_app_role() = 'gerente');

-- Escritura de permisos por apartado:
-- Admin tiene control total. Gerente tiene BLOQUEADO otorgar view/edit en apartados protegidos.
create policy "admin_manage_custom_role_permissions" on custom_role_permissions
  for all using (current_app_role() = 'admin')
  with check (current_app_role() = 'admin');

create policy "gerente_manage_non_config_permissions" on custom_role_permissions
  for all
  using (
    current_app_role() = 'gerente'
    and module_key not in ('sistema_auditoria', 'usuarios_roles', 'auditoria')
  )
  with check (
    current_app_role() = 'gerente'
    and (
      module_key not in ('sistema_auditoria', 'usuarios_roles', 'auditoria')
      or (can_view = false and can_edit = false)
    )
  );

-- Actualizar polÃ­tica de profiles para permitir que Admin asigne 'gerente' y Gerente solo staff operativo
drop policy if exists "admin_update_non_admin_profiles" on profiles;
create policy "admin_update_non_admin_profiles" on profiles
  for update using (current_app_role() = 'admin' and role <> 'admin')
  with check (role in ('customer', 'gerente', 'marketing', 'operaciones', 'repartidor'));

create policy "gerente_select_staff_and_customers" on profiles
  for select using (current_app_role() = 'gerente' and role <> 'admin');

create policy "gerente_update_operational_profiles" on profiles
  for update
  using (current_app_role() = 'gerente' and role in ('customer', 'marketing', 'operaciones', 'repartidor'))
  with check (role in ('customer', 'marketing', 'operaciones', 'repartidor'));

-- === supabase\migrations\20261218000200_product_skus_granular.sql ===
-- Fase 2.2: Sub-SKUs granulares por variante/relleno/cobertura y archivo de promociones.

create table if not exists product_skus (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  sku text not null unique,
  parent_sku text not null,
  variant_label text not null default 'EstÃ¡ndar',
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

-- Promociones: archivado sin eliminar histÃ³rico y alcance opcional por variante
alter table promotions add column if not exists is_archived boolean not null default false;
alter table promotions add column if not exists variant_scope text;

-- === supabase\migrations\20261218000300_campaigns_overbook_manual_orders.sql ===
-- Fase 2.3: Sobrecupos auditados en campaÃ±as, reservas manuales pre-app y pago en tienda.

alter table campaign_pickup_dates
  add column if not exists authorized_extra_units int not null default 0 check (authorized_extra_units >= 0),
  add column if not exists overbook_reason text,
  add column if not exists overbooked_by uuid references profiles(id) on delete set null,
  add column if not exists overbooked_at timestamptz;

-- Permitir reservas manuales de clientes sin cuenta previa y pago presencial ('store_cash')
alter table orders alter column user_id drop not null;
alter table orders add column if not exists is_manual_reservation boolean not null default false;
alter table orders add column if not exists guest_name text;
alter table orders add column if not exists guest_email text;
alter table orders add column if not exists guest_phone text;
alter table orders add column if not exists manual_created_by uuid references profiles(id) on delete set null;

alter table orders drop constraint if exists orders_payment_method_check;
alter table orders add constraint orders_payment_method_check
  check (payment_method in ('mercadopago', 'bank_transfer', 'points', 'store_cash'));

-- Regla de integridad: un pedido en Mercado Pago no puede entrar a preparaciÃ³n sin pago confirmado
create or replace function public.enforce_paid_before_preparing()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status in ('preparing', 'ready', 'ready_for_pickup', 'delivered')
     and old.status = 'pending_payment'
     and new.payment_method = 'mercadopago'
     and new.mp_payment_id is null then
    raise exception 'No se puede pasar a % sin confirmaciÃ³n de pago.', new.status;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_orders_enforce_paid_before_preparing on orders;
create trigger trg_orders_enforce_paid_before_preparing
  before update of status on orders
  for each row execute function public.enforce_paid_before_preparing();

-- === supabase\migrations\20261218000400_daily_closures_finanzas.sql ===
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

-- === supabase\migrations\20261218000500_loyalty_rewards_and_audit_v2.sql ===
-- Fase 2.5: CatÃ¡logo de recompensas (productos + giftcards) y AuditorÃ­a enriquecida.

create table if not exists loyalty_rewards (
  id uuid primary key default gen_random_uuid(),
  reward_type text not null check (reward_type in ('product', 'giftcard')),
  name text not null,
  description text,
  product_id uuid references products(id) on delete set null,
  giftcard_amount_clp numeric(12,2) check (giftcard_amount_clp is null or giftcard_amount_clp > 0),
  points_cost int not null check (points_cost > 0),
  expires_days int check (expires_days is null or expires_days > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint loyalty_reward_target_check check (
    (reward_type = 'product' and product_id is not null)
    or (reward_type = 'giftcard' and giftcard_amount_clp is not null)
  )
);

create trigger loyalty_rewards_set_updated_at
  before update on loyalty_rewards
  for each row execute function set_updated_at();

alter table loyalty_rewards enable row level security;

create policy "public_select_active_loyalty_rewards" on loyalty_rewards
  for select using (is_active = true);

create policy "staff_manage_loyalty_rewards" on loyalty_rewards
  for all
  using (current_app_role() in ('admin', 'marketing') or has_module_permission('Canje de puntos', 'edit'))
  with check (current_app_role() in ('admin', 'marketing') or has_module_permission('Canje de puntos', 'edit'));

-- AuditorÃ­a: campos para filtrar por MÃ³dulo, Tipo y fecha efectiva
alter table audit_log
  add column if not exists module text,
  add column if not exists action_type text,
  add column if not exists effective_at timestamptz not null default now(),
  add column if not exists reason text;

create index if not exists audit_log_module_type_idx
  on audit_log (module, action_type, created_at desc);

commit;
