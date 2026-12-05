"use server";

import * as Sentry from "@sentry/nextjs";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/rbac";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rate-limit/limiter";
import { getSystemSettings } from "@/lib/settings/system-settings";
import { logAction } from "@/lib/audit/log-action";
import { addDaysToYmd, chileDateYmd, chileWallTimeToUtc } from "@/lib/stores/schedule";
import { rescheduleDeadline, validatePickupSlot } from "./pickup-slots";

export type RescheduleActionState = { error?: string; success?: string } | null;

// Dos casos, ambos del propio cliente y solo retiro (no campaña):
// - no retiró en su fecha: reagenda UNA vez, dentro del plazo del admin;
// - pedido pagado sin hora (respaldo): elige su primera hora, hasta 3 días.
export async function rescheduleOwnPickup(orderId: string, scheduledAtIso: string): Promise<RescheduleActionState> {
  const profile = await requireRole(["customer"]);

  const { allowed } = await checkRateLimit("reagendar-retiro", profile.id, 10, 60);
  if (!allowed) return { error: "Demasiados intentos. Espera un minuto e intenta de nuevo." };

  try {
    const admin = createAdminClient();
    const { data: order } = await admin
      .from("orders")
      .select(
        "id, user_id, status, delivery_method, scheduled_at, pickup_missed_at, pickup_reschedule_count, order_number, store:stores(id, business_hours, delivery_schedule, max_orders_per_slot)",
      )
      .eq("id", orderId)
      .maybeSingle();
    if (!order || order.user_id !== profile.id || order.order_number == null || order.delivery_method !== "pickup") {
      return { error: "Pedido no encontrado." };
    }
    const store = Array.isArray(order.store) ? order.store[0] : order.store;
    if (!store) return { error: "Pedido no encontrado." };

    const { count: campaignLines } = await admin
      .from("order_campaign_pickups")
      .select("id", { count: "exact", head: true })
      .eq("order_id", orderId);
    if ((campaignLines ?? 0) > 0) return { error: "Los pedidos de campaña se reagendan con la tienda." };

    const isMissed =
      order.status === "ready_for_pickup" &&
      order.pickup_missed_at != null &&
      order.pickup_reschedule_count === 0 &&
      order.scheduled_at != null &&
      new Date(order.scheduled_at).getTime() < Date.now();
    const isUnscheduled = order.status === "paid" && order.scheduled_at == null;
    if (!isMissed && !isUnscheduled) return { error: "Este pedido no se puede reagendar." };

    let until: Date;
    if (isMissed) {
      const { pickupRescheduleDays } = await getSystemSettings();
      until = rescheduleDeadline(new Date(order.scheduled_at!), pickupRescheduleDays);
      if (until.getTime() < Date.now()) return { error: "Venció el plazo para reagendar este pedido." };
    } else {
      const today = chileDateYmd(new Date());
      const last = addDaysToYmd(today.y, today.m, today.d, 3);
      until = chileWallTimeToUtc(last.y, last.m, last.d, 23, 59);
    }

    const scheduledAt = new Date(scheduledAtIso);
    const slotError = await validatePickupSlot(store, scheduledAt, until);
    if (slotError) return { error: slotError };

    const update = isMissed
      ? { scheduled_at: scheduledAt.toISOString(), pickup_reschedule_count: 1, pickup_missed_at: null }
      : { scheduled_at: scheduledAt.toISOString(), sla_deadline: scheduledAt.toISOString() };
    let query = admin.from("orders").update(update).eq("id", orderId).eq("status", order.status);
    query = isMissed ? query.eq("pickup_reschedule_count", 0) : query.is("scheduled_at", null);
    const { data: updated } = await query.select("id").maybeSingle();
    if (!updated) return { error: "No se pudo reagendar. Revisa el estado del pedido e intenta de nuevo." };

    const label = new Intl.DateTimeFormat("es-CL", {
      timeZone: "America/Santiago",
      dateStyle: "full",
      timeStyle: "short",
    }).format(scheduledAt);
    await admin.from("order_status_history").insert({
      order_id: orderId,
      status: order.status,
      changed_by: profile.id,
      note: isMissed ? `Retiro reagendado por el cliente para el ${label}` : `Hora de retiro elegida: ${label}`,
    });
    await logAction({
      actor: profile,
      action: isMissed ? "pickup_rescheduled" : "pickup_scheduled",
      entityType: "order",
      entityId: orderId,
      after: { scheduled_at: scheduledAt.toISOString() },
    });
    revalidatePath(`/pedido/${orderId}`);
    revalidatePath("/admin/pedidos");
    return { success: `Listo: te esperamos el ${label}.` };
  } catch (err) {
    Sentry.captureException(err, { extra: { context: "reschedule-pickup", orderId } });
    return { error: "No se pudo reagendar. Intenta de nuevo." };
  }
}
