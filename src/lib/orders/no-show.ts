import "server-only";
import * as Sentry from "@sentry/nextjs";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSystemSettings } from "@/lib/settings/system-settings";
import { chileDateYmd, chileWallTimeToUtc } from "@/lib/stores/schedule";
import { getSiteUrl } from "@/lib/site-url";
import { getOrderLabel } from "./order-number";
import { rescheduleDeadline } from "./pickup-slots";
import { sendNotification, getUserEmail } from "@/lib/notifications/send";
import { orderAbandonedTemplate, pickupMissedTemplate, scheduleReminderTemplate } from "@/lib/notifications/templates";

const DEADLINE_FORMAT = new Intl.DateTimeFormat("es-CL", {
  timeZone: "America/Santiago",
  weekday: "long",
  day: "numeric",
  month: "long",
});

// Los pedidos de campaña se retiran por día desde "Retiros por día" y tienen
// sus propias reglas: quedan fuera de este flujo.
async function campaignOrderIds(orderIds: string[]): Promise<Set<string>> {
  if (orderIds.length === 0) return new Set();
  const { data } = await createAdminClient()
    .from("order_campaign_pickups")
    .select("order_id")
    .in("order_id", orderIds);
  return new Set((data ?? []).map((r) => r.order_id as string));
}

async function abandonOrder(orderId: string, userId: string, note: string) {
  const admin = createAdminClient();
  const { data: updated } = await admin
    .from("orders")
    .update({ status: "abandoned", abandoned_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("status", "ready_for_pickup")
    .select("id")
    .maybeSingle();
  if (!updated) return false;
  await admin.from("order_status_history").insert({ order_id: orderId, status: "abandoned", changed_by: null, note });
  const email = await getUserEmail(userId);
  if (email) {
    const { subject, html } = orderAbandonedTemplate(await getOrderLabel(orderId));
    await sendNotification({ userId, orderId, to: email, template: "order_abandoned", subject, html });
  }
  return true;
}

export async function processPickupNoShows(): Promise<{ missed: number; abandoned: number; reminders: number }> {
  const admin = createAdminClient();
  const { pickupRescheduleDays } = await getSystemSettings();
  const siteUrl = await getSiteUrl();
  const today = chileDateYmd(new Date());
  const startOfToday = chileWallTimeToUtc(today.y, today.m, today.d, 0, 0).toISOString();
  let missed = 0;
  let abandoned = 0;
  let reminders = 0;

  // Solo cuenta como no retirado si la tienda lo tenía listo: si nunca se
  // preparó, no es culpa del cliente.
  const { data: overdue } = await admin
    .from("orders")
    .select("id, user_id, scheduled_at, pickup_reschedule_count")
    .eq("delivery_method", "pickup")
    .eq("status", "ready_for_pickup")
    .is("pickup_missed_at", null)
    .not("order_number", "is", null)
    .lt("scheduled_at", startOfToday)
    .limit(200);
  const overdueCampaign = await campaignOrderIds((overdue ?? []).map((o) => o.id));

  for (const order of overdue ?? []) {
    if (overdueCampaign.has(order.id)) continue;
    try {
      if (order.pickup_reschedule_count !== 0) {
        if (await abandonOrder(order.id, order.user_id, "No retirado tras reagendar (cron)")) abandoned++;
        continue;
      }
      const { data: marked } = await admin
        .from("orders")
        .update({ pickup_missed_at: new Date().toISOString() })
        .eq("id", order.id)
        .is("pickup_missed_at", null)
        .select("id")
        .maybeSingle();
      if (!marked) continue;
      missed++;
      const deadline = rescheduleDeadline(new Date(order.scheduled_at), pickupRescheduleDays);
      await admin.from("order_status_history").insert({
        order_id: order.id,
        status: "ready_for_pickup",
        changed_by: null,
        note: `No retirado en la fecha agendada. Puede reagendar hasta el ${DEADLINE_FORMAT.format(deadline)}.`,
      });
      const email = await getUserEmail(order.user_id);
      if (email) {
        const { subject, html } = pickupMissedTemplate(
          await getOrderLabel(order.id),
          DEADLINE_FORMAT.format(deadline),
          `${siteUrl}/pedido/${order.id}`,
        );
        await sendNotification({ userId: order.user_id, orderId: order.id, to: email, template: "pickup_missed", subject, html });
      }
    } catch (err) {
      Sentry.captureException(err, { extra: { context: "no-show-mark", orderId: order.id } });
    }
  }

  const { data: pending } = await admin
    .from("orders")
    .select("id, user_id, scheduled_at")
    .eq("status", "ready_for_pickup")
    .eq("pickup_reschedule_count", 0)
    .not("pickup_missed_at", "is", null)
    .limit(200);
  for (const order of pending ?? []) {
    if (rescheduleDeadline(new Date(order.scheduled_at), pickupRescheduleDays).getTime() >= Date.now()) continue;
    try {
      if (await abandonOrder(order.id, order.user_id, "Venció el plazo para reagendar el retiro (cron)")) abandoned++;
    } catch (err) {
      Sentry.captureException(err, { extra: { context: "no-show-abandon", orderId: order.id } });
    }
  }

  const { data: unscheduled } = await admin
    .from("orders")
    .select("id, user_id")
    .eq("delivery_method", "pickup")
    .eq("status", "paid")
    .is("scheduled_at", null)
    .is("schedule_reminder_sent_at", null)
    .not("order_number", "is", null)
    .limit(200);
  for (const order of unscheduled ?? []) {
    const { data: claimed } = await admin
      .from("orders")
      .update({ schedule_reminder_sent_at: new Date().toISOString() })
      .eq("id", order.id)
      .is("schedule_reminder_sent_at", null)
      .select("id")
      .maybeSingle();
    if (!claimed) continue;
    const email = await getUserEmail(order.user_id);
    if (!email) continue;
    const { subject, html } = scheduleReminderTemplate(await getOrderLabel(order.id), `${siteUrl}/pedido/${order.id}`);
    await sendNotification({ userId: order.user_id, orderId: order.id, to: email, template: "schedule_reminder", subject, html });
    reminders++;
  }

  return { missed, abandoned, reminders };
}
