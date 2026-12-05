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
