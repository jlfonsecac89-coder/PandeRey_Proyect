import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { cancelAbandonedDrafts } from "@/lib/orders/drafts";
import { processPickupNoShows } from "@/lib/orders/no-show";

// Vercel Cron llama esta ruta con `Authorization: Bearer $CRON_SECRET` —
// cualquier otro caller se rechaza, para que no sea un endpoint público que
// dispare transiciones de pedidos.
//
// Debería correr cada minuto para que la transición a 'preparing' sea casi
// inmediata, pero el plan Hobby de Vercel solo permite crons de hasta una
// corrida diaria (bloquea el deploy si no) — vercel.json lo deja en
// "0 9 * * *" como paliativo hasta contratar el plan Pro o mover el disparo
// a un servicio externo (ej. cron-job.org) que le pegue a esta misma ruta
// cada minuto. Mientras tanto, un pedido puede tardar hasta 24h en
// transicionar automáticamente si nadie lo mueve manualmente desde admin.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const nowIso = new Date().toISOString();

  // Pedidos `paid` con scheduled_at ya dentro de la ventana de SLA
  // (sla_deadline == scheduled_at, seteado al confirmar el pago) pasan a
  // `preparing` automáticamente — sección 07 del blueprint.
  const { data: dueOrders, error } = await supabase
    .from("orders")
    .select("id")
    .eq("status", "paid")
    .lte("sla_deadline", nowIso);

  if (error) {
    return NextResponse.json({ error: "no se pudo consultar pedidos" }, { status: 500 });
  }

  for (const order of dueOrders ?? []) {
    await supabase.from("orders").update({ status: "preparing" }).eq("id", order.id).eq("status", "paid");
    await supabase.from("order_status_history").insert({
      order_id: order.id,
      status: "preparing",
      changed_by: null,
      note: "Transición automática por SLA (cron)",
    });
  }

  // Borradores de Mercado Pago que nunca se pagaron: se cancelan y se revierte
  // lo que el checkout ya había consumido (cupón, puntos, cupo).
  const cancelledDrafts = await cancelAbandonedDrafts();

  // Retiros no cumplidos (reagendar o abandonar) y recordatorio de agendar.
  const noShows = await processPickupNoShows();

  return NextResponse.json({ transitioned: dueOrders?.length ?? 0, cancelledDrafts, noShows });
}
