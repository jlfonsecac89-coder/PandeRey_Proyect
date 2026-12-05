-- Endurece lo que un cliente autenticado puede escribir directo por la API
-- (PostgREST con su JWT), sin pasar por las Server Actions. Aditiva: no
-- cambia datos existentes.
--
-- 1. orders: la política customer_insert_own_orders solo valida user_id, así
--    que un cliente podía crear un pedido con status 'paid', order_number o
--    receipt_number a su gusto y aparecer en la cola de retiro sin pagar.
-- 2. order_items / order_item_options: la política "for all" dejaba al dueño
--    editar o borrar ítems de un pedido ya pagado. El checkout ahora inserta
--    con service_role; el cliente queda solo con lectura.
-- 3. Funciones de stock y de ventas: eran security definer con grant a
--    authenticated y sin validar quién llama (inflar/agotar stock, ver ventas).

-- 1 ─────────────────────────────────────────────────────────────────────────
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
  return new;
end;
$$;

drop trigger if exists orders_sanitize_customer_insert on orders;
create trigger orders_sanitize_customer_insert
  before insert on orders
  for each row execute function sanitize_customer_order_insert();

-- 2 ─────────────────────────────────────────────────────────────────────────
drop policy if exists "access_order_items_if_can_access_order" on order_items;

create policy "select_order_items_if_can_access_order" on order_items
  for select using (
    exists (
      select 1 from orders o
      where o.id = order_items.order_id
        and (
          o.user_id = auth.uid()
          or current_app_role() = 'admin'
          or current_app_role() = 'marketing'
          or (current_app_role() = 'operaciones' and o.store_id = current_store_id())
          or (current_app_role() = 'repartidor' and o.assigned_driver_id = auth.uid())
        )
    )
  );

create policy "staff_write_order_items" on order_items for all
  using (
    exists (
      select 1 from orders o
      where o.id = order_items.order_id
        and (
          current_app_role() = 'admin'
          or (current_app_role() = 'operaciones' and o.store_id = current_store_id())
        )
    )
  )
  with check (
    exists (
      select 1 from orders o
      where o.id = order_items.order_id
        and (
          current_app_role() = 'admin'
          or (current_app_role() = 'operaciones' and o.store_id = current_store_id())
        )
    )
  );

drop policy if exists "access_order_item_options_if_can_access_item" on order_item_options;

-- La lectura hereda la RLS de order_items a través del subselect.
create policy "select_order_item_options_if_can_access_item" on order_item_options
  for select using (
    exists (select 1 from order_items oi where oi.id = order_item_options.order_item_id)
  );

create policy "staff_write_order_item_options" on order_item_options for all
  using (current_app_role() in ('admin', 'operaciones'))
  with check (
    exists (
      select 1 from order_items oi
      join orders o on o.id = oi.order_id
      where oi.id = order_item_options.order_item_id
        and (
          current_app_role() = 'admin'
          or (current_app_role() = 'operaciones' and o.store_id = current_store_id())
        )
    )
  );

-- 3 ─────────────────────────────────────────────────────────────────────────
revoke execute on function public.reserve_special_event_stock(uuid, int) from authenticated;
revoke execute on function public.release_special_event_stock(uuid, int) from authenticated;
revoke execute on function public.consume_batch_stock_fifo(uuid, uuid, int) from authenticated;
revoke execute on function public.has_tracked_batches(uuid, uuid) from authenticated;
revoke execute on function public.restore_batch_stock(jsonb) from authenticated;
grant execute on function public.reserve_special_event_stock(uuid, int) to service_role;
grant execute on function public.release_special_event_stock(uuid, int) to service_role;
grant execute on function public.consume_batch_stock_fifo(uuid, uuid, int) to service_role;
grant execute on function public.has_tracked_batches(uuid, uuid) to service_role;
grant execute on function public.restore_batch_stock(jsonb) to service_role;

revoke execute on function public.get_product_sales_summary(int, int) from public, anon, authenticated;
revoke execute on function public.get_category_sales_summary(int, int) from public, anon, authenticated;
grant execute on function public.get_product_sales_summary(int, int) to service_role;
grant execute on function public.get_category_sales_summary(int, int) to service_role;
