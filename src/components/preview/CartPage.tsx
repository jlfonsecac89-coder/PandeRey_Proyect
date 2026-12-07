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
      <section className="mx-auto grid max-w-[1312px] gap-10 px-5 py-14 md:grid-cols-12 md:gap-8 md:px-8 md:py-24">
        <div className="flex flex-col items-start gap-6 md:col-span-6">
          <PreviewSeal size={96} glow />
          <p className="flex items-center gap-2"><span className="pdr-eyebrow text-(--pdr-gold)">Pedido confirmado</span><span className="pdr-sim">simulación</span></p>
          <h1 className="pdr-serif text-[3.6rem] leading-[0.9] md:text-[5.5rem]">Te esperamos <i className="text-(--pdr-gold)">en {stores.find((s) => s.id === store)?.name}.</i></h1>
          <p className="max-w-md text-sm text-(--pdr-sand)">Mockup: no se creó ningún pedido ni se procesó ningún pago.</p>
          <Link href="/preview" className="pdr-ghost min-h-12">Volver al inicio</Link>
        </div>
        <div className="border border-(--pdr-line) bg-(--pdr-warm) p-6 md:col-span-5 md:col-start-8 md:p-8">
          <p className="pdr-eyebrow mb-4 text-(--pdr-sand)">Resumen</p>
          <ul className="divide-y divide-(--pdr-line) text-sm">
            {done.lines.map((l) => {
              const p = productBySlug(l.slug)!;
              return (
                <li key={l.key} className="flex justify-between gap-4 py-3">
                  <span>{l.qty} × {p.name}{l.variant ? ` · ${l.variant}` : ""}<span className="block text-xs text-(--pdr-sand)">Retiro {l.day ? campaignDayLabel(l.day) : `${done.slot} (simulado)`}</span></span>
                  <span className="pdr-num">{formatPrice(p.price * l.qty)}</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 flex items-baseline justify-between border-t border-(--pdr-line) pt-4"><span>Total</span><span className="pdr-num text-2xl">{formatPrice(done.total)}</span></p>
        </div>
      </section>
    );

  if (!lines.length)
    return (
      <section className="mx-auto flex max-w-[1312px] flex-col items-start gap-6 px-5 py-20 md:px-8 md:py-28">
        <h1 className="pdr-serif text-[4rem] leading-[0.9] md:text-[7rem]">Tu pedido está vacío.</h1>
        <p className="text-(--pdr-sand)">Empieza por la tienda o encarga tu Pan de Jamón para Navidad.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/preview/tienda" className="pdr-cta min-h-14">Ir a la tienda</Link>
          <Link href="/preview/producto/pan-de-jamon" className="pdr-ghost min-h-14">Pan de Jamón</Link>
        </div>
      </section>
    );

  return (
    <section className="mx-auto grid max-w-[1312px] gap-10 px-5 py-10 md:grid-cols-12 md:gap-8 md:px-8 md:py-16">
      <div className="md:col-span-7">
        <h1 className="pdr-serif mb-8 text-[3.6rem] leading-[0.9] md:text-[5.5rem]">Tu pedido</h1>
        <div className="border-t border-(--pdr-line)">
          <CartLines size="lg" />
        </div>
        <Link href="/preview/tienda" className="pdr-link mt-6 inline-block text-sm text-(--pdr-gold)">← Seguir comprando</Link>
      </div>
      <aside className="md:col-span-5 md:col-start-8">
        <div className="flex flex-col gap-8 border border-(--pdr-line) bg-(--pdr-warm) p-6 md:sticky md:top-24 md:p-8">
          <PickupChooser />
          <div className="flex flex-col gap-2 border-t border-(--pdr-line) pt-6 text-sm">
            <div className="flex justify-between"><span className="text-(--pdr-sand)">Productos ({count})</span><span className="pdr-num">{formatPrice(total)}</span></div>
            <div className="flex justify-between"><span className="text-(--pdr-sand)">Retiro en tienda</span><span>Sin costo</span></div>
            <div className="mt-3 flex items-baseline justify-between"><span>Total</span><span className="pdr-num text-3xl">{formatPrice(total)}</span></div>
          </div>
          <span id="pdr-pay" />
          {tried && missingSlot && <p role="alert" className="text-sm text-(--pdr-gold)">Elige un horario de retiro para continuar.</p>}
          <button type="button"
            onClick={() => {
              setTried(true);
              if (missingSlot) return;
              setDone({ count, total, lines, slot });
              clear();
              window.scrollTo({ top: 0 });
            }}
            className="pdr-cta min-h-14 w-full">
            Pagar {formatPrice(total)} · simulado
          </button>
          <button type="button" onClick={() => document.getElementById("pdr-pay")?.scrollIntoView({ behavior: "smooth", block: "center" })}
            className="pdr-cta fixed inset-x-3 bottom-3 z-30 min-h-13 justify-between md:hidden" aria-hidden tabIndex={-1}>
            <span>Total {formatPrice(total)}</span><span>Ir a pagar ↓</span>
          </button>
          <p className="text-[11px] leading-relaxed text-(--pdr-sand)">
            En la tienda real este paso abre el pago online. En el mockup solo muestra la confirmación; no se cobra ni se reserva nada.
          </p>
        </div>
      </aside>
    </section>
  );
}
