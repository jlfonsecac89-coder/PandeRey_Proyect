-- Pedidos de retiro que el cliente no fue a buscar. Aditiva: columnas nulas o
-- con default y un estado nuevo; no cambia datos existentes.
--
-- Flujo (lib/orders/no-show.ts, corre en el cron diario):
--   ready_for_pickup y pasó el día agendado → pickup_missed_at + correo para
--   reagendar una vez dentro de N días (system_settings.pickup_reschedule_days).
--   Si vence el plazo sin reagendar, o vuelve a no retirar tras reagendar →
--   'abandoned'. El reembolso de un abandonado lo define el gerente según los
--   Términos vigentes; este estado no mueve dinero.

alter table orders drop constraint if exists orders_status_check;
alter table orders add constraint orders_status_check check (status in (
  'pending_payment', 'paid', 'preparing', 'ready',
  'ready_for_pickup',
  'driver_assigned', 'in_route', 'at_address', 'delivery_issue', 'returning_to_store', 'returned_to_store',
  'delivered', 'cancelled', 'abandoned'
));

alter table orders add column if not exists pickup_missed_at timestamptz;
alter table orders add column if not exists pickup_reschedule_count int not null default 0;
alter table orders add column if not exists abandoned_at timestamptz;
-- Recordatorio para pedidos pagados sin hora de retiro (respaldo: el checkout
-- ya exige la hora, pero un pedido creado por otra vía podría no tenerla).
alter table orders add column if not exists schedule_reminder_sent_at timestamptz;

create index if not exists orders_pickup_missed_idx on orders (pickup_missed_at) where pickup_missed_at is not null;

-- Un cliente no puede insertar estos campos con valores propios (misma regla
-- que 20261205000100_harden_customer_writes.sql, ampliada a las columnas nuevas).
create or replace function public.sanitize_customer_order_insert()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- service_role (Server Actions de sistema, webhook, canje de puntos) y el
  -- staff quedan fuera: solo se fuerza lo que inserta un cliente.
  if coalesce(auth.role(), '') <> 'authenticated' then
    return new;
  end if;
  if coalesce(current_app_role(), 'customer') <> 'customer' then
    return new;
  end if;

  new.status := 'pending_payment';
  new.order_number := null;
  new.receipt_number := null;
  new.mp_payment_id := null;
  new.mp_preference_id := null;
  new.sla_deadline := null;
  new.ready_at := null;
  new.ticket_printed_at := null;
  new.assigned_driver_id := null;
  new.delivered_at := null;
  new.delivered_by := null;
  new.delivery_issue_reason := null;
  new.delivery_issue_at := null;
  new.delivery_code_attempts := 0;
  new.delivery_code_locked := false;
  new.cancelled_at := null;
  new.cancelled_by := null;
  new.cancel_reason := null;
  new.refund_status := null;
  new.refund_amount := null;
  new.refund_requested_at := null;
  new.pickup_missed_at := null;
  new.pickup_reschedule_count := 0;
  new.abandoned_at := null;
  new.schedule_reminder_sent_at := null;
  return new;
end;
$$;
