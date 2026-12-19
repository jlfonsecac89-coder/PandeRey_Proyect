-- Fase 2.3: Sobrecupos auditados en campañas, reservas manuales pre-app y pago en tienda.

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

-- Regla de integridad: un pedido en Mercado Pago no puede entrar a preparación sin pago confirmado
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
    raise exception 'No se puede pasar a % sin confirmación de pago.', new.status;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_orders_enforce_paid_before_preparing on orders;
create trigger trg_orders_enforce_paid_before_preparing
  before update of status on orders
  for each row execute function public.enforce_paid_before_preparing();
