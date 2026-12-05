import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  addDaysToYmd,
  chileDateYmd,
  chileWallTimeToUtc,
  resolveSchedule,
  slotsForDay,
  weekdayFromYmd,
  type BusinessHours,
  type DaySchedule,
} from "@/lib/stores/schedule";

export type PickupDayOption = { ymd: string; slots: { iso: string; label: string }[] };

type StoreSlots = { id: string; business_hours: unknown; delivery_schedule: unknown; max_orders_per_slot: number };

// Fin del plazo para reagendar: último minuto (hora de Chile) del día
// `days` después del día de retiro no cumplido.
export function rescheduleDeadline(missedScheduledAt: Date, days: number): Date {
  const ymd = chileDateYmd(missedScheduledAt);
  const last = addDaysToYmd(ymd.y, ymd.m, ymd.d, days);
  return chileWallTimeToUtc(last.y, last.m, last.d, 23, 59);
}

// Mismas reglas que el checkout para retiro: horario de la sucursal, slots de
// 15 min, futuro y sin superar el cupo por horario.
export async function listPickupOptions(store: StoreSlots, until: Date): Promise<PickupDayOption[]> {
  const schedule = resolveSchedule(
    store.business_hours as BusinessHours,
    store.delivery_schedule as BusinessHours,
    "pickup",
  );
  const now = new Date();
  const today = chileDateYmd(now);
  const options: PickupDayOption[] = [];
  for (let offset = 0; offset <= 14; offset++) {
    const day = addDaysToYmd(today.y, today.m, today.d, offset);
    const startOfDay = chileWallTimeToUtc(day.y, day.m, day.d, 0, 0);
    if (startOfDay.getTime() > until.getTime()) break;
    const entry = schedule?.find((h) => h.day === weekdayFromYmd(day.y, day.m, day.d)) ?? null;
    const slots = slotsForDay(entry as DaySchedule | null)
      .map((hhmm) => {
        const [hh, mm] = hhmm.split(":").map(Number);
        return { iso: chileWallTimeToUtc(day.y, day.m, day.d, hh, mm).toISOString(), label: hhmm };
      })
      .filter((s) => new Date(s.iso).getTime() > now.getTime() && new Date(s.iso).getTime() <= until.getTime());
    if (slots.length > 0) {
      const ymd = `${day.y}-${String(day.m).padStart(2, "0")}-${String(day.d).padStart(2, "0")}`;
      options.push({ ymd, slots });
    }
  }
  return options;
}

export async function validatePickupSlot(store: StoreSlots, scheduledAt: Date, until: Date): Promise<string | null> {
  if (Number.isNaN(scheduledAt.getTime())) return "Fecha y hora inválidas.";
  const options = await listPickupOptions(store, until);
  const iso = scheduledAt.toISOString();
  if (!options.some((d) => d.slots.some((s) => s.iso === iso))) {
    return "Ese horario no está disponible. Elige otro dentro del plazo.";
  }
  const { count } = await createAdminClient()
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("store_id", store.id)
    .eq("scheduled_at", iso)
    .not("status", "in", "(cancelled,abandoned)");
  if ((count ?? 0) >= store.max_orders_per_slot) return "Ese horario ya está completo. Elige otro.";
  return null;
}
