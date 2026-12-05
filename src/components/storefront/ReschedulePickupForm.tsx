"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { rescheduleOwnPickup, type RescheduleActionState } from "@/lib/orders/reschedule-actions";

type DayOption = { ymd: string; slots: { iso: string; label: string }[] };

const DAY_LABEL = new Intl.DateTimeFormat("es-CL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

export function ReschedulePickupForm({ orderId, days, intro }: { orderId: string; days: DayOption[]; intro: string }) {
  const router = useRouter();
  const [day, setDay] = useState(days[0]?.ymd ?? "");
  const [slot, setSlot] = useState("");
  const [result, setResult] = useState<RescheduleActionState>(null);
  const [pending, startTransition] = useTransition();
  const slots = days.find((d) => d.ymd === day)?.slots ?? [];

  function submit() {
    startTransition(async () => {
      const res = await rescheduleOwnPickup(orderId, slot);
      setResult(res);
      if (res?.success) router.refresh();
    });
  }

  if (result?.success) return <p className="mt-6 text-sm text-foreground">{result.success}</p>;

  return (
    <div className="mt-6 space-y-3 rounded-2xl border border-gold-dark/40 bg-background-elevated p-5 text-sm shadow-card">
      <p className="text-foreground">{intro}</p>
      {days.length === 0 ? (
        <p className="text-xs text-foreground-muted">No quedan horarios disponibles en el plazo. Comunícate con la tienda.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <select
              value={day}
              onChange={(e) => {
                setDay(e.target.value);
                setSlot("");
              }}
              aria-label="Día de retiro"
              className="rounded-md border border-charcoal-border bg-background px-2 py-1.5 text-sm outline-none focus:border-gold"
            >
              {days.map((d) => (
                <option key={d.ymd} value={d.ymd}>
                  {DAY_LABEL.format(new Date(`${d.ymd}T12:00:00Z`))}
                </option>
              ))}
            </select>
            <select
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
              aria-label="Hora de retiro"
              className="rounded-md border border-charcoal-border bg-background px-2 py-1.5 text-sm outline-none focus:border-gold"
            >
              <option value="">Hora</option>
              {slots.map((s) => (
                <option key={s.iso} value={s.iso}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={submit}
            disabled={pending || !slot}
            className="rounded-full bg-gold px-4 py-2 text-sm font-semibold text-ink hover:bg-gold-hover disabled:opacity-50"
          >
            {pending ? "Guardando..." : "Confirmar retiro"}
          </button>
        </>
      )}
      {result?.error && <p className="text-xs text-red-400">{result.error}</p>}
    </div>
  );
}
