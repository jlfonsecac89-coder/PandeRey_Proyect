"use client";

import { useState } from "react";
import { formatPrice, type PreviewProduct } from "@/lib/preview/demo-data";
import { usePreviewCart } from "./PreviewCart";

// Compra en la ficha: cantidad + agregar. En móvil queda una barra fija con
// precio y CTA al alcance del pulgar.
export function ProductBuy({ p }: { p: PreviewProduct }) {
  const { add } = usePreviewCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  function onAdd() {
    add(p.slug, qty, { openDrawer: true });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  }

  if (!p.available)
    return (
      <div className="flex flex-col gap-2 border border-dashed border-(--pdr-line) p-5">
        <p className="text-sm">No disponible por ahora.</p>
        <p className="text-xs text-(--pdr-sand)">Estado de ejemplo para mostrar cómo se ve un producto agotado.</p>
      </div>
    );

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="inline-flex items-center self-start border border-(--pdr-line)">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Uno menos" className="h-14 w-12 text-lg hover:text-(--pdr-gold)">−</button>
          <span className="pdr-num w-8 text-center" aria-live="polite">{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="Uno más" className="h-14 w-12 text-lg hover:text-(--pdr-gold)">+</button>
        </div>
        <button type="button" onClick={onAdd} className="pdr-cta min-h-14 flex-1">
          <span>{added ? "Agregado ✓" : "Agregar al pedido"}</span>
          <span className="pdr-num opacity-80">{formatPrice(p.price * qty)}</span>
        </button>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-(--pdr-line) bg-(--pdr-black)/95 p-3 backdrop-blur md:hidden">
        <div className="flex flex-col pl-1">
          <span className="pdr-num text-lg leading-none">{formatPrice(p.price * qty)}</span>
          <span className="text-[10px] text-(--pdr-sand)">{qty} × {p.demoPrice ? "precio demo" : formatPrice(p.price)}</span>
        </div>
        <button type="button" onClick={onAdd} className="pdr-cta min-h-13 flex-1">{added ? "Agregado ✓" : "Agregar al pedido"}</button>
      </div>
    </>
  );
}
