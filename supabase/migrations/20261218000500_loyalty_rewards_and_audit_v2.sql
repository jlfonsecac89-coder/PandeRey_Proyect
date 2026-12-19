-- Fase 2.5: Catálogo de recompensas (productos + giftcards) y Auditoría enriquecida.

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

-- Auditoría: campos para filtrar por Módulo, Tipo y fecha efectiva
alter table audit_log
  add column if not exists module text,
  add column if not exists action_type text,
  add column if not exists effective_at timestamptz not null default now(),
  add column if not exists reason text;

create index if not exists audit_log_module_type_idx
  on audit_log (module, action_type, created_at desc);
