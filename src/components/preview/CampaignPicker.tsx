"use client";

import { useState } from "react";
import { SIMULATED_DAILY_QUOTA, campaignDays, campaignDayLabel, formatPrice, productBySlug } from "@/lib/preview/demo-data";
import { usePreviewCart } from "./PreviewCart";

// Selector de día de retiro del Pan de Jamón. Las fechas son las reales de la
// campaña; el cupo por día y lo que queda son SIMULADOS (rotulado en pantalla).
export function CampaignPicker({ withVariants = false, tone = "dark" }: { withVariants?: boolean; tone?: "dark" | "season" }) {
  const p = productBySlug("pan-de-jamon")!;
  const { add } = usePreviewCart();
  const [day, setDay] = useState(campaignDays.find((d) => d.left > 0)!.id);
  const [variant, setVariant] = useState(p.variants?.[0]);
  const [qty, setQty] = useState(1);
  const chosen = campaignDays.find((d) => d.id === day)!;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {withVariants && p.variants && (
        <fieldset>
          <legend className="pdr-eyebrow mb-3 text-(--pdr-sand)">Variante</legend>
          <div className="flex flex-wrap gap-2">
            {p.variants.map((v) => (
              <button key={v} type="button" aria-pressed={variant === v} onClick={() => setVariant(v)}
                className={`min-h-12 border px-5 text-sm transition-colors ${variant === v ? "border-(--pdr-ivory) bg-(--pdr-ivory) text-(--pdr-black)" : "border-(--pdr-line) hover:border-(--pdr-sand)"}`}>
                {v}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset className="min-w-0">
        <legend className="mb-3 flex w-full flex-wrap items-center gap-2">
          <span className="pdr-eyebrow text-(--pdr-sand)">Día de retiro · diciembre</span>
          <span className="pdr-sim">cupos simulados</span>
        </legend>
        <div className="pdr-rail -mx-5 flex gap-1.5 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-9 md:overflow-visible md:px-0">
          {campaignDays.map((d, i) => {
            const on = d.id === day;
            const full = d.left === 0;
            const gap = i > 0 && d.day - campaignDays[i - 1].day > 1;
            return (
              <button key={d.id} type="button" disabled={full} aria-pressed={on}
                aria-label={`${d.dow} ${d.day} de diciembre, ${full ? "sin cupo" : `quedan ${d.left} (simulado)`}`}
                onClick={() => {
                  setDay(d.id);
                  setQty((q) => Math.min(q, d.left));
                }}
                className={`flex min-h-[124px] w-[68px] shrink-0 flex-col items-center gap-2 border px-1 pb-2 pt-2.5 transition-colors md:w-auto ${gap ? "ml-3 md:ml-0" : ""} ${
                  on ? "border-(--pdr-gold) bg-(--pdr-gold) text-(--pdr-black)" : full ? "cursor-not-allowed border-(--pdr-line) text-(--pdr-sand)/70" : `border-(--pdr-line) hover:border-(--pdr-sand) ${tone === "season" ? "bg-(--pdr-black)/50" : ""}`
                }`}>
                <span className="text-[10px] uppercase tracking-wider">{d.dow}</span>
                <span className="pdr-serif text-2xl leading-none">{d.day}</span>
                <span className={`flex w-1.5 flex-1 items-end ${on ? "bg-(--pdr-black)/15" : "bg-white/8"}`}>
                  <span className={`w-full ${on ? "bg-(--pdr-black)" : "bg-(--pdr-aged)"}`} style={{ height: `${(d.left / SIMULATED_DAILY_QUOTA) * 100}%` }} />
                </span>
                <span className="text-[10px] leading-none">{full ? "Lleno" : d.left < 20 ? "Pocos" : " "}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-(--pdr-sand)/85">Encargos hasta el 15 de diciembre. Barra = cupo restante del día (dato simulado).</p>
      </fieldset>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="inline-flex items-center self-start border border-(--pdr-line)">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Uno menos" className="h-14 w-12 text-lg hover:text-(--pdr-gold)">−</button>
          <span className="pdr-num w-8 text-center" aria-live="polite">{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(chosen.left, q + 1))} aria-label="Uno más" className="h-14 w-12 text-lg hover:text-(--pdr-gold)">+</button>
        </div>
        <button type="button" onClick={() => add(p.slug, qty, { day, variant: withVariants ? variant : p.variants?.[0], openDrawer: true })}
          className="pdr-cta min-h-14 flex-1">
          <span>Encargar para el {campaignDayLabel(day).toLowerCase()}</span>
          <span className="pdr-num opacity-80">{formatPrice(p.price * qty)}</span>
        </button>
      </div>
    </div>
  );
}
