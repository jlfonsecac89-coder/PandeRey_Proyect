"use client";

import { useState } from "react";
import { SIMULATED_DAILY_QUOTA, campaignDays, campaignDayLabel, formatPrice, productBySlug } from "@/lib/preview/demo-data";
import { usePreviewCart } from "./PreviewCart";

// Selector de fecha de retiro para campaña Pan de Jamón.
// Agrupado por semanas en tarjetas compactas de calendario con barra horizontal de cupo.
export function CampaignPicker({ withVariants = false }: { withVariants?: boolean }) {
  const p = productBySlug("pan-de-jamon")!;
  const { add } = usePreviewCart();
  const [day, setDay] = useState(campaignDays.find((d) => d.left > 0)!.id);
  const [variant, setVariant] = useState(p.variants?.[0]);
  const [qty, setQty] = useState(1);
  const chosen = campaignDays.find((d) => d.id === day)!;

  const week1 = campaignDays.filter((d) => d.day <= 24);
  const week2 = campaignDays.filter((d) => d.day >= 28);

  const renderWeek = (label: string, days: typeof campaignDays) => (
    <div className="space-y-2">
      <p className="text-[11.5px] font-medium uppercase tracking-wider text-(--mute)">{label}</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {days.map((d) => {
          const on = d.id === day;
          const full = d.left === 0;
          const low = !full && d.left < 20;
          const pct = Math.round((d.left / SIMULATED_DAILY_QUOTA) * 100);
          return (
            <button
              key={d.id}
              type="button"
              disabled={full}
              aria-pressed={on}
              aria-label={`${d.dow} ${d.day} de diciembre, ${full ? "sin cupo" : `quedan ${d.left} (simulado)`}`}
              onClick={() => {
                setDay(d.id);
                setQty((q) => Math.min(q, d.left));
              }}
              className={`group flex flex-col items-start justify-between rounded-xl border p-2.5 text-left transition-all duration-200 active:scale-[0.98] ${
                on
                  ? "border-(--accent) bg-(--accent) text-(--on-accent) shadow-[0_10px_24px_-12px_rgb(212_175_55/0.55)]"
                  : full
                    ? "cursor-not-allowed border-(--line) bg-(--paper)/50 text-(--mute)/55"
                    : "border-(--line) bg-(--paper) text-(--ink) hover:border-(--accent)/65"
              }`}
            >
              <div className="flex w-full items-baseline justify-between gap-1">
                <span className={`text-[11px] font-semibold uppercase tracking-wide ${on ? "text-(--on-accent)/80" : "text-(--mute)"}`}>
                  {d.dow}
                </span>
                <span className={`pdr-num text-[1.25rem] font-semibold leading-none ${full ? "line-through" : ""}`}>
                  {d.day}
                </span>
              </div>

              <span className={`mt-2 block text-[10.5px] font-medium ${on ? "text-(--on-accent)" : full ? "text-(--mute)/65" : low ? "text-(--accent)" : "text-(--mute)"}`}>
                {full ? "Agotado" : low ? `Últimos ${d.left}` : `${d.left} disp.`}
              </span>

              <span className={`mt-1.5 block h-1 w-full overflow-hidden rounded-full ${on ? "bg-(--on-accent)/25" : "bg-(--line)"}`}>
                <span
                  className={`block h-full rounded-full transition-all ${on ? "bg-(--on-accent)" : "bg-(--accent)"}`}
                  style={{ width: `${pct}%` }}
                />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {withVariants && p.variants && (
        <fieldset>
          <legend className="mb-2.5 text-[13px] font-medium text-(--mute)">Variante</legend>
          <div className="flex flex-wrap gap-2">
            {p.variants.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={variant === v}
                onClick={() => setVariant(v)}
                className={`min-h-10 rounded-full border px-4 text-[13.5px] font-medium transition-colors ${
                  variant === v
                    ? "border-(--accent) bg-(--accent) text-(--on-accent)"
                    : "border-(--line) bg-(--paper) text-(--ivory) hover:border-(--accent)/60"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="min-w-0 space-y-3.5">
        <legend className="flex w-full flex-wrap items-center justify-between gap-2 text-[13px] font-medium text-(--mute)">
          <span>Fecha de retiro · Diciembre 2026</span>
          <span className="pdr-sim">cupos simulados</span>
        </legend>

        {renderWeek("Semana 1 · Previa Navidad (20–24 dic)", week1)}
        {renderWeek("Semana 2 · Año Nuevo (28–31 dic)", week2)}

        <p className="text-[12.5px] text-(--mute)">
          {chosen.left < 20 ? `Quedan pocos cupos para el ${campaignDayLabel(day).toLowerCase()} (simulado). ` : ""}
          Encargos abiertos hasta el 15 de diciembre.
        </p>
      </fieldset>

      <div className="flex flex-col gap-3 border-t border-(--line) pt-4 sm:flex-row sm:items-center">
        <div className="pdr-stepper self-start bg-(--paper)">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Uno menos">−</button>
          <span className="pdr-num w-8 text-center" aria-live="polite">{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(chosen.left, q + 1))} aria-label="Uno más">+</button>
        </div>
        <button
          type="button"
          onClick={() => add(p.slug, qty, { day, variant: withVariants ? variant : p.variants?.[0], openDrawer: true })}
          className="pdr-btn pdr-cta min-h-12 flex-1 justify-between"
        >
          <span>Encargar · {campaignDayLabel(day).toLowerCase()}</span>
          <span className="pdr-num font-semibold">{formatPrice(p.price * qty)}</span>
        </button>
      </div>
    </div>
  );
}
