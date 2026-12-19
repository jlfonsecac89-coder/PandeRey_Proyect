"use client";

import Link from "next/link";
import { useState } from "react";
import { campaignDayLabel, formatPrice, productBySlug, stores } from "@/lib/preview/demo-data";
import type { PreviewLine } from "./PreviewCart";
import { usePreviewCart } from "./PreviewCart";
import { CartLines, PickupChooser } from "./PreviewCartDrawer";
import { PreviewSeal } from "./PreviewSeal";

// Carrito del mockup. Termina en una confirmación SIMULADA: no crea pedidos,
// no llama a Mercado Pago ni a ninguna Server Action.
export function CartPage() {
  const { lines, total, count, store, slot, clear } = usePreviewCart();
  const [done, setDone] = useState<null | { count: number; total: number; lines: PreviewLine[]; slot: string }>(null);
  const [tried, setTried] = useState(false);
  const needsSlot = lines.some((l) => !l.day);
  const missingSlot = needsSlot && !slot;

  if (done)
    return (
      <section className="mx-auto grid max-w-[1280px] gap-10 px-5 py-14 md:grid-cols-12 md:gap-6 md:px-10 md:py-24">
        <div className="pdr-in flex flex-col items-start gap-6 md:col-span-6">
          <PreviewSeal size={72} />
          <p className="flex items-center gap-2 text-[14px] text-(--mute)">Pedido confirmado <span className="pdr-sim">simulación</span></p>
          <h1 className="pdr-serif pdr-display">Te esperamos <i className="text-(--accent)">en {stores.find((s) => s.id === store)?.name}.</i></h1>
          <p className="max-w-md text-[15px] text-(--mute)">Mockup: no se creó ningún pedido ni se procesó ningún pago.</p>
          <Link href="/preview" className="pdr-btn pdr-ghost min-h-12">Volver al inicio</Link>
        </div>
        <div className="rounded-2xl bg-(--paper-2) p-6 md:col-span-5 md:col-start-8 md:p-8">
          <h2 className="mb-4 text-[14px] text-(--mute)">Resumen</h2>
          <ul className="divide-y divide-(--line) text-[15px]">
            {done.lines.map((l) => {
              const p = productBySlug(l.slug)!;
              return (
                <li key={l.key} className="flex justify-between gap-4 py-3">
                  <span>{l.qty} × {p.name}{l.variant ? ` · ${l.variant}` : ""}<span className="block text-[13px] text-(--mute)">Retiro {l.day ? campaignDayLabel(l.day) : `${done.slot} (simulado)`}</span></span>
                  <span className="pdr-num">{formatPrice(p.price * l.qty)}</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 flex items-baseline justify-between border-t border-(--ink) pt-4"><span>Total</span><span className="pdr-num text-[1.5rem] font-medium">{formatPrice(done.total)}</span></p>
        </div>
      </section>
    );

  if (!lines.length)
    return (
      <section className="mx-auto flex max-w-[1280px] flex-col items-start gap-6 px-5 py-20 md:px-10 md:py-28">
        <h1 className="pdr-serif pdr-display">Tu pedido está vacío.</h1>
        <p className="text-[16px] text-(--mute)">Empieza por la carta o encarga tu Pan de Jamón para Navidad.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/preview/tienda" className="pdr-btn pdr-cta min-h-12">Ver la carta →</Link>
          <Link href="/preview/producto/pan-de-jamon" className="pdr-btn pdr-ghost min-h-12">Pan de Jamón</Link>
        </div>
      </section>
    );

  return (
    <section className="mx-auto grid max-w-[1280px] gap-10 px-5 py-10 md:grid-cols-12 md:gap-6 md:px-10 md:py-16">
      <div className="min-w-0 md:col-span-7">
        <h1 className="pdr-serif pdr-title mb-8">Tu pedido</h1>
        <div className="border-t border-(--ink)">
          <CartLines size="lg" />
        </div>
        <Link href="/preview/tienda" className="pdr-link mt-6 inline-block text-[15px] text-(--accent)">← Seguir comprando</Link>
      </div>
      <aside className="min-w-0 md:col-span-5 md:col-start-8">
        <div className="flex flex-col gap-8 rounded-2xl bg-(--paper-2) p-6 md:sticky md:top-24 md:p-8">
          <PickupChooser />
          <div className="flex flex-col gap-2 border-t border-(--line) pt-6 text-[15px]">
            <div className="flex justify-between"><span className="text-(--mute)">Productos ({count})</span><span className="pdr-num">{formatPrice(total)}</span></div>
            <div className="flex justify-between"><span className="text-(--mute)">Retiro en tienda</span><span>Sin costo</span></div>
            <div className="mt-3 flex items-baseline justify-between border-t border-(--ink) pt-3"><span>Total</span><span className="pdr-num text-[1.75rem] font-medium">{formatPrice(total)}</span></div>
          </div>
          <span id="pdr-pay" />
          {tried && missingSlot && <p role="alert" className="text-[14px] text-(--accent)">Elige un horario de retiro para continuar.</p>}
          <button type="button"
            onClick={() => {
              setTried(true);
              if (missingSlot) return;
              setDone({ count, total, lines, slot });
              clear();
              window.scrollTo({ top: 0 });
            }}
            className="pdr-btn pdr-cta min-h-14 w-full">
            Pagar {formatPrice(total)} · simulado
          </button>
          <div className="pdr-frost fixed inset-x-0 bottom-0 z-30 p-3 md:hidden" aria-hidden>
            <button type="button" tabIndex={-1} onClick={() => document.getElementById("pdr-pay")?.scrollIntoView({ behavior: "smooth", block: "center" })}
              className="pdr-btn pdr-cta min-h-12 w-full justify-between">
              <span>Total {formatPrice(total)}</span><span>Ir a pagar ↓</span>
            </button>
          </div>
          <p className="text-[13px] leading-relaxed text-(--mute)">
            En la tienda real este paso abre el pago online. En el mockup solo muestra la confirmación; no se cobra ni se reserva nada.
          </p>
        </div>
      </aside>
    </section>
  );
}
