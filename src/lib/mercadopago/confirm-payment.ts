import "server-only";
import * as Sentry from "@sentry/nextjs";
import { Payment } from "mercadopago";
import { getMercadoPagoClient } from "./client";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendNotification, getUserEmail } from "@/lib/notifications/send";
import { purchaseConfirmedTemplate } from "@/lib/notifications/templates";
import { orderPrepSlaMinutes } from "@/lib/orders/status-server";
import { computeEarnedPoints } from "@/lib/loyalty/points";
import { assignOrderNumber, getOrderLabel } from "@/lib/orders/order-number";
import { buildPickupSummary } from "@/lib/orders/pickup-summary";

export type ConfirmPaymentResult =
  | { ok: true; alreadyProcessed: boolean; status?: string }
  | { ok: false; reason: string };

const RESEND_SUFFIX = ":resend";

// Punto único que aplica los side-effects de un pago aprobado: usado tanto
// por el webhook (POST /api/webhooks/mercadopago) como por la página de
// retorno del checkout (fallback si el webhook todavía no llegó). La
// idempotencia la da el UNIQUE de `payments.mp_payment_id` — un pago ya
// registrado nunca se vuelve a procesar (sección 07, Fase 4).
export async function confirmPayment(mpPaymentId: string): Promise<ConfirmPaymentResult> {
  const client = getMercadoPagoClient();
  const paymentClient = new Payment(client);

  let data;
  try {
    data = await paymentClient.get({ id: mpPaymentId });
  } catch {
    return { ok: false, reason: "no se pudo consultar el pago en Mercado Pago" };
  }

  const rawReference = data.external_reference;
  if (!rawReference) return { ok: false, reason: "el pago no trae external_reference" };

  const supabase = createAdminClient();

  const { data: existing } = await supabase
    .from("payments")
    .select("id")
    .eq("mp_payment_id", String(data.id))
    .maybeSingle();
  if (existing) return { ok: true, alreadyProcessed: true, status: data.status };

  if (data.status !== "approved") {
    return { ok: true, alreadyProcessed: false, status: data.status };
  }

  // El pago del reenvío tras `returned_to_store` (sección 07) reusa este
  // mismo webhook con external_reference = "<order_id>:resend" para no
  // duplicar toda la lógica de validación de firma/idempotencia.
  const isResend = rawReference.endsWith(RESEND_SUFFIX);
  const orderId = isResend ? rawReference.slice(0, -RESEND_SUFFIX.length) : rawReference;

  // Un pago solo confirma su pedido si cubre exactamente el total y en CLP: si
  // no, cualquiera con acceso a crear cobros en la cuenta podría marcar un
  // pedido como pagado con $1 apuntando su external_reference al pedido.
  // El reenvío (`:resend`) cobra un costo propio y no se compara con el total.
  if (!isResend) {
    const { data: target } = await supabase
      .from("orders")
      .select("total, currency")
      .eq("id", orderId)
      .maybeSingle();
    const paidAmount = Math.round(Number(data.transaction_amount ?? 0));
    const expectedAmount = Math.round(Number(target?.total ?? NaN));
    const currencyOk = (data.currency_id ?? "CLP") === (target?.currency ?? "CLP");
    if (!target || paidAmount !== expectedAmount || !currencyOk) {
      Sentry.captureMessage("Pago de Mercado Pago no coincide con el pedido", {
        level: "error",
        extra: { orderId, mpPaymentId: String(data.id), paidAmount, expectedAmount, currency: data.currency_id },
      });
      // ok: true para que Mercado Pago no reintente sin fin: el pago queda sin
      // aplicar y el gerente lo revisa (o lo reembolsa) desde Sentry.
      return { ok: true, alreadyProcessed: false, status: "amount_mismatch" };
    }
  }

  const { error: paymentError } = await supabase.from("payments").insert({
    order_id: orderId,
    mp_payment_id: String(data.id),
    status: data.status,
    amount: data.transaction_amount ?? 0,
    raw_webhook_redacted: {
      status: data.status,
      status_detail: data.status_detail,
      payment_method_id: data.payment_method_id,
      payment_type_id: data.payment_type_id,
    },
  });
  if (paymentError) return { ok: false, reason: "no se pudo registrar el pago" };

  if (isResend) {
    await supabase
      .from("orders")
      .update({ status: "driver_assigned" })
      .eq("id", orderId)
      .eq("status", "returned_to_store");
    await supabase.from("order_status_history").insert({
      order_id: orderId,
      status: "driver_assigned",
      note: "Reenvío pagado por el cliente tras devolución a tienda",
    });
    return { ok: true, alreadyProcessed: false, status: data.status };
  }

  const { data: order } = await supabase
    .from("orders")
    .select("id, user_id, scheduled_at, total, delivery_confirmation_code, delivery_method")
    .eq("id", orderId)
    .eq("status", "pending_payment")
    .maybeSingle();

  if (!order) {
    // Ya procesado por otra vía, o el pedido no existe — no hay nada más que hacer.
    return { ok: true, alreadyProcessed: false, status: data.status };
  }

  // Sin scheduled_at pasa a 'preparing' de inmediato; con scheduled_at se
  // queda en 'paid' hasta que el cron de SLA lo transicione (sección 07).
  const nextStatus = order.scheduled_at ? "paid" : "preparing";
  const slaDeadline = order.scheduled_at
    ? order.scheduled_at
    : new Date(Date.now() + (await orderPrepSlaMinutes()) * 60000).toISOString();

  await supabase
    .from("orders")
    .update({
      status: nextStatus,
      mp_payment_id: String(data.id),
      sla_deadline: slaDeadline,
    })
    .eq("id", orderId)
    .eq("status", "pending_payment");

  await supabase.from("order_status_history").insert({
    order_id: orderId,
    status: nextStatus,
    note: "Confirmado por Mercado Pago",
  });

  await flagCampaignOverbooking(orderId);

  // Aceptación 2 de la Fase 7: acreditación automática al confirmarse el
  // pago (mismo evento que el resto de este bloque) — profiles.points_balance
  // se mantiene consistente solo, vía el trigger sync_points_balance
  // (sección 05) que recalcula la suma del ledger en cada insert.
  // El N° de pedido nace acá, con el pago confirmado: los borradores sin pagar
  // nunca lo tienen. assign_order_number es idempotente (webhook y vuelta del
  // cliente pueden confirmar el mismo pago).
  await assignOrderNumber(order.id);
  const orderLabel = await getOrderLabel(order.id);
  const pickup = await buildPickupSummary(order.id);

  const earnedPoints = await computeEarnedPoints(order.total);
  if (earnedPoints > 0) {
    await supabase.from("points_ledger").insert({
      user_id: order.user_id,
      order_id: order.id,
      type: "earn_purchase",
      points: earnedPoints,
      description: `Compra pedido ${orderLabel}`,
    });
  }

  const email = await getUserEmail(order.user_id);
  if (email) {
    const { subject, html } = purchaseConfirmedTemplate({
      orderLabel,
      total: order.total,
      deliveryConfirmationCode: order.delivery_confirmation_code ?? "",
      deliveryMethod: order.delivery_method as "pickup" | "shipping",
      storeName: pickup.storeName,
      pickupLines: pickup.pickupLines,
    });
    await sendNotification({
      userId: order.user_id,
      orderId: order.id,
      to: email,
      template: "purchase_confirmed",
      subject,
      html,
    });
  }

  return { ok: true, alreadyProcessed: false, status: data.status };
}

// Un pago aprobado después de que venció la retención de 30 min del cupo de
// campaña (p. ej. una tarjeta "en revisión") puede dejar un día sobre su cupo.
// No se rechaza el pago ya cobrado: se avisa al gerente para que decida.
async function flagCampaignOverbooking(orderId: string) {
  const supabase = createAdminClient();
  const { data: pickups } = await supabase
    .from("order_campaign_pickups")
    .select("pickup_date_id, date:campaign_pickup_dates(pickup_date, daily_capacity_units)")
    .eq("order_id", orderId);
  for (const pickup of pickups ?? []) {
    const date = Array.isArray(pickup.date) ? pickup.date[0] : pickup.date;
    if (!date) continue;
    const { data: reserved } = await supabase.rpc("campaign_date_reserved", { p_date_id: pickup.pickup_date_id });
    if (Number(reserved ?? 0) <= Number(date.daily_capacity_units)) continue;
    Sentry.captureMessage("Cupo de campaña sobrepasado por un pago tardío", {
      level: "warning",
      extra: { orderId, pickupDate: date.pickup_date, reserved, capacity: date.daily_capacity_units },
    });
    await supabase.from("order_status_history").insert({
      order_id: orderId,
      status: "paid",
      note: `Atención: el día ${date.pickup_date} quedó sobre su cupo (${reserved}/${date.daily_capacity_units}) por un pago aprobado tarde.`,
    });
  }
}
