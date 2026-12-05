import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatCLP, formatOrderNumber } from "@/lib/format";
import { STATUS_LABELS, type OrderStatus } from "@/lib/orders/status";
import { payResendShipping } from "@/lib/checkout/actions";
import { choosePickupFree } from "@/lib/orders/actions";
import { getRefundPolicy } from "@/lib/settings/system-settings";
import { refundPolicySentences } from "@/lib/orders/refund-policy";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSystemSettings } from "@/lib/settings/system-settings";
import { listPickupOptions, rescheduleDeadline, type PickupDayOption } from "@/lib/orders/pickup-slots";
import { addDaysToYmd, chileDateYmd, chileWallTimeToUtc } from "@/lib/stores/schedule";
import { ReschedulePickupForm } from "@/components/storefront/ReschedulePickupForm";
import { CancelOwnOrderButton } from "@/components/storefront/CancelOwnOrderButton";

export default async function SeguimientoPedidoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  // La RLS de `orders` (customer_select_own_orders) ya hace la "validación
  // de pertenencia" del blueprint: si el pedido no es del usuario logueado,
  // esta consulta devuelve null pese a que la fila exista.
  const { data: order } = await supabase
    .from("orders")
    .select(
      "id, order_number, status, delivery_method, total, delivery_confirmation_code, scheduled_at, created_at, refund_status, refund_amount, refund_requested_at, store_id, pickup_missed_at, pickup_reschedule_count",
    )
    .eq("id", id)
    .maybeSingle();

  if (!order) notFound();
  const orderId = order.id;

  const { data: history } = await supabase
    .from("order_status_history")
    .select("id, status, note, created_at")
    .eq("order_id", id)
    .order("created_at", { ascending: true });

  const status = order.status as OrderStatus;
  const refundSentences =
    status === "cancelled" && order.refund_status ? refundPolicySentences(await getRefundPolicy()) : [];
  const showCode = !["pending_payment", "delivered", "cancelled", "abandoned"].includes(status);
  const isPickup = order.delivery_method === "pickup";

  // Reagendar: retiro no cumplido (una vez, dentro del plazo) o pedido pagado
  // sin hora. Las mismas reglas se revalidan en rescheduleOwnPickup.
  let reschedule: { days: PickupDayOption[]; intro: string } | null = null;
  const canReschedule =
    order.delivery_method === "pickup" &&
    ((status === "ready_for_pickup" && order.pickup_missed_at && order.pickup_reschedule_count === 0) ||
      (status === "paid" && !order.scheduled_at));
  if (canReschedule) {
    const admin = createAdminClient();
    const [{ data: store }, { count: campaignLines }] = await Promise.all([
      admin.from("stores").select("id, business_hours, delivery_schedule, max_orders_per_slot").eq("id", order.store_id).maybeSingle(),
      admin.from("order_campaign_pickups").select("id", { count: "exact", head: true }).eq("order_id", orderId),
    ]);
    if (store && (campaignLines ?? 0) === 0) {
      let until: Date;
      let intro: string;
      if (order.pickup_missed_at && order.scheduled_at) {
        until = rescheduleDeadline(new Date(order.scheduled_at), (await getSystemSettings()).pickupRescheduleDays);
        const deadlineText = new Intl.DateTimeFormat("es-CL", {
          timeZone: "America/Santiago",
          weekday: "long",
          day: "numeric",
          month: "long",
        }).format(until);
        intro = `No retiraste tu pedido en la fecha agendada. Puedes reagendarlo una sola vez, hasta el ${deadlineText}.`;
      } else {
        const today = chileDateYmd(new Date());
        const last = addDaysToYmd(today.y, today.m, today.d, 3);
        until = chileWallTimeToUtc(last.y, last.m, last.d, 23, 59);
        intro = "Tu pedido está pagado. Elige el día y la hora en que lo retiras.";
      }
      // Vencido el plazo, listPickupOptions no devuelve horarios y el formulario lo indica.
      reschedule = { days: await listPickupOptions(store, until), intro };
    }
  }

  // Server Actions usadas directo como `action` de un <form> (sin
  // useActionState) deben devolver void — estos wrappers descartan el
  // {error}/{success} que sí necesitan sus otros usos (ej. useActionState).
  async function payResendShippingForm() {
    "use server";
    await payResendShipping(orderId);
  }
  async function choosePickupFreeForm() {
    "use server";
    await choosePickupFree(orderId);
  }

  return (
    <div className="mx-auto max-w-xl px-6 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-dark">Seguimiento de pedido</p>
      <div className="mt-3 flex items-baseline justify-between">
        <h1 className="font-display text-2xl font-medium text-foreground">{STATUS_LABELS[status] ?? status}</h1>
        <p className="font-mono text-xs text-foreground-muted">{formatOrderNumber(order.order_number, order.id)}</p>
      </div>
      <p className="mt-1 text-sm text-foreground-muted">Total: {formatCLP(order.total)}</p>

      {status === "cancelled" && order.refund_status === "requested" && (
        <div className="mt-6 space-y-1.5 rounded-2xl border border-charcoal-border bg-background-elevated p-5 text-sm shadow-card">
          <p className="text-foreground">
            Solicitamos el reembolso de {formatCLP(Number(order.refund_amount ?? order.total))} a tu medio de pago
            {order.refund_requested_at
              ? ` el ${new Date(order.refund_requested_at).toLocaleDateString("es-CL")}`
              : ""}
            .
          </p>
          {refundSentences.slice(1).map((sentence) => (
            <p key={sentence} className="text-xs text-foreground-muted">
              {sentence}
            </p>
          ))}
        </div>
      )}
      {status === "cancelled" && order.refund_status === "failed" && (
        <div className="mt-6 rounded-2xl border border-charcoal-border bg-background-elevated p-5 text-sm shadow-card">
          <p className="text-foreground">Estamos gestionando el reembolso de tu pedido.</p>
          <p className="mt-1 text-xs text-foreground-muted">
            Te avisaremos por correo apenas lo hayamos solicitado a Mercado Pago.
          </p>
        </div>
      )}

      {reschedule && <ReschedulePickupForm orderId={orderId} days={reschedule.days} intro={reschedule.intro} />}
      {status === "abandoned" && (
        <div className="mt-6 rounded-2xl border border-charcoal-border bg-background-elevated p-5 text-sm shadow-card">
          <p className="text-foreground">Este pedido no se retiró dentro del plazo y quedó como abandonado.</p>
          <p className="mt-1 text-xs text-foreground-muted">Si crees que es un error, comunícate con la tienda.</p>
        </div>
      )}
      {status === "paid" && <CancelOwnOrderButton orderId={orderId} />}

      {showCode && order.delivery_confirmation_code && (
        <div className="mt-6 rounded-2xl border border-charcoal-border bg-background-elevated p-5 text-center shadow-card">
          <p className="text-xs text-foreground-muted">
            {isPickup
              ? "Código de retiro — muéstralo en el mesón para retirar tu pedido"
              : "Código de confirmación — dáselo al repartidor al entregar tu pedido"}
          </p>
          <p className="mt-2 text-3xl font-bold tracking-[0.3em] text-gold">{order.delivery_confirmation_code}</p>
        </div>
      )}

      {status === "returned_to_store" && (
        <div className="mt-6 space-y-2 rounded-2xl border border-charcoal-border bg-background-elevated p-5 shadow-card">
          <p className="text-sm text-foreground">
            No pudimos entregar tu pedido y volvió a la tienda. ¿Cómo quieres seguir?
          </p>
          <form action={payResendShippingForm}>
            <button
              type="submit"
              className="w-full rounded-full bg-gold px-4 py-2 text-sm font-semibold text-ink hover:bg-gold-hover"
            >
              Pagar reenvío
            </button>
          </form>
          <form action={choosePickupFreeForm}>
            <button
              type="submit"
              className="w-full rounded-full border border-charcoal-border px-4 py-2 text-sm text-foreground transition hover:border-gold-dark"
            >
              Retirar gratis en tienda
            </button>
          </form>
        </div>
      )}

      <div className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-foreground-muted">Historial</h2>
        <ol className="mt-4 space-y-4 border-l border-charcoal-border pl-4">
          {(history ?? []).map((h) => (
            <li key={h.id}>
              <p className="text-sm font-medium text-foreground">
                {STATUS_LABELS[h.status as OrderStatus] ?? h.status}
              </p>
              {h.note && <p className="text-xs text-foreground-muted">{h.note}</p>}
              <p className="text-xs text-foreground-muted/70">
                {new Date(h.created_at).toLocaleString("es-CL")}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
