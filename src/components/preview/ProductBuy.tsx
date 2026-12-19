"use client";

import { useState } from "react";
import { formatPrice, type PreviewProduct } from "@/lib/preview/demo-data";
import { usePreviewCart } from "./PreviewCart";

// Compra en la ficha: soporta grupos de variantes (ej. Relleno y Cobertura), cantidad y agregar.
export function ProductBuy({ p }: { p: PreviewProduct }) {
  const { add } = usePreviewCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [selected, setSelected] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const g of p.optionGroups ?? []) {
      if (g.choices[0]) init[g.name] = g.choices[0].label;
    }
    return init;
  });

  const extraUnit = (p.optionGroups ?? []).reduce((sum, g) => {
    const choice = g.choices.find((c) => c.label === selected[g.name]);
    return sum + (choice?.extraPrice ?? 0);
  }, 0);
  const unitPrice = p.price + extraUnit;
  const variantLabel = (p.optionGroups ?? []).map((g) => `${g.name}: ${selected[g.name]}`).join(" · ") || undefined;

  function onAdd() {
    add(p.slug, qty, { variant: variantLabel, extraPrice: extraUnit || undefined, openDrawer: true });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  }

  if (!p.available)
    return (
      <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-(--line) p-5">
        <p className="text-[15px]">No disponible por ahora.</p>
        <p className="text-[13px] text-(--mute)">Estado de ejemplo para mostrar cómo se ve un producto agotado.</p>
      </div>
    );

  return (
    <div className="space-y-5">
      {p.optionGroups && p.optionGroups.length > 0 && (
        <div className="space-y-4">
          {p.optionGroups.map((g) => (
            <fieldset key={g.name}>
              <legend className="mb-2 text-[13px] font-medium text-(--mute)">{g.name}</legend>
              <div className="flex flex-wrap gap-2">
                {g.choices.map((c) => {
                  const active = selected[g.name] === c.label;
                  return (
                    <button
                      key={c.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelected((prev) => ({ ...prev, [g.name]: c.label }))}
                      className={`min-h-10 rounded-full border px-4 text-[13px] font-medium transition-colors ${
                        active
                          ? "border-(--accent) bg-(--accent) text-(--on-accent)"
                          : "border-(--line) bg-(--paper) text-(--ivory) hover:border-(--accent)/60"
                      }`}
                    >
                      {c.label}
                      {c.extraPrice ? ` (+${formatPrice(c.extraPrice)})` : ""}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="pdr-stepper self-start bg-(--paper) lg:self-auto">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Uno menos">−</button>
          <span className="pdr-num w-8 text-center" aria-live="polite">{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="Uno más">+</button>
        </div>
        <button type="button" onClick={onAdd} data-done={added || undefined} className="pdr-btn pdr-cta min-h-12 flex-1 justify-between">
          <span>{added ? "Agregado al pedido" : "Agregar al pedido"}</span>
          <span className="pdr-num font-semibold">{formatPrice(unitPrice * qty)}</span>
        </button>
      </div>

      <div className="pdr-frost fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 p-3 md:hidden">
        <div className="flex flex-col pl-2">
          <span className="pdr-num text-[1.1rem] font-medium leading-none">{formatPrice(unitPrice * qty)}</span>
          <span className="text-[11px] text-(--mute)">{qty} × {formatPrice(unitPrice)}</span>
        </div>
        <button type="button" onClick={onAdd} className="pdr-btn pdr-cta min-h-12 flex-1">{added ? "Agregado" : "Agregar al pedido"}</button>
      </div>
    </div>
  );
}
