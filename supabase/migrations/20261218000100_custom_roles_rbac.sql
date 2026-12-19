-- Fase 2.1: Roles personalizables y matriz granular Ver/Editar por apartado.
-- Regla de seguridad: Gerente NUNCA puede otorgar acceso a Configuración,
-- Usuarios/Roles ni Auditoría; solo Admin tiene esa facultad en RLS y servidor.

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

-- Ampliar roles base en profiles e incorporar vínculo opcional a rol personalizado
alter table profiles drop constraint if exists profiles_role_check;
alter table profiles add constraint profiles_role_check
  check (role in ('customer', 'admin', 'gerente', 'marketing', 'operaciones', 'repartidor'));

alter table profiles add column if not exists custom_role_id uuid references custom_roles(id) on delete set null;

-- Helper central de permisos (SECURITY DEFINER para evitar recursión en RLS)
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

-- Actualizar política de profiles para permitir que Admin asigne 'gerente' y Gerente solo staff operativo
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
