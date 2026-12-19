"use client";

import Link from "next/link";
import { useState } from "react";
import { M } from "@/components/preview/variants/paths";
import { CheckIcon } from "@/components/preview/variants/VariantKit";
import { formatPrice } from "@/lib/preview/demo-data";

const STAGES = [
  { key: "paid", label: "Pagado", detail: "Mercado Pago aprobado" },
  { key: "preparing", label: "En obrador", detail: "Horneado y empaquetado" },
  { key: "ready", label: "Listo para retirar", detail: "San Diego 699 · Jue 24 dic · 10:00 hrs" },
  { key: "delivered", label: "Entregado", detail: "Retirado en mesón con boleta" },
] as const;

const TRACKED_ORDER = {
  number: "PDR-000123",
  store: "San Diego 699",
  pickupCode: "482910",
  items: [
    { name: "Pan de Jamón", variant: "Tradicional", qty: 1, unitPrice: 4500 },
    { name: "Marraqueta", variant: null, qty: 2, unitPrice: 2990 },
  ],
};

export default function ModernTrackingPage() {
  const [orderCode, setOrderCode] = useState("PDR-000123");
  const [email, setEmail] = useState("camila@ejemplo.cl");
  const [found, setFound] = useState(true);
  // Índice de etapa actual (0..3); por defecto 2 = "Listo para retirar"
  const [currentStageIdx, setCurrentStageIdx] = useState<number>(2);

  const subtotal = TRACKED_ORDER.items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
  const neto = Math.round(subtotal / 1.19);
  const iva = subtotal - neto;

  return (
    <div className="pv-wrap py-10 md:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-(--accent)">Seguimiento en línea</p>
        <h1 className="pvm-display mt-1 text-(--ink)">Sigue tu pedido</h1>
        <p className="mt-2 text-[14.5px] text-(--mute)">
          Ingresa el N° de pedido que te enviamos por correo junto con el email de la compra. <span className="pdr-sim ml-1">simulado</span>
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setFound(true);
          }}
          className="mt-6 grid gap-3 rounded-2xl border border-(--line) bg-(--paper-2) p-5 sm:grid-cols-[1fr_1fr_auto]"
        >
          <input
            type="text"
            value={orderCode}
            onChange={(e) => setOrderCode(e.target.value)}
            placeholder="Ej. PDR-000123"
            aria-label="Número de pedido"
            className="min-h-11 rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) focus:border-(--accent) focus:outline-none"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Correo de compra"
            aria-label="Correo de compra"
            className="min-h-11 rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) focus:border-(--accent) focus:outline-none"
          />
          <button type="submit" className="pdr-btn pdr-cta min-h-11 px-6">Consultar</button>
        </form>

        {found && (
          <div className="mt-6 space-y-6 rounded-2xl border border-(--accent-aged)/50 bg-(--paper-2) p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--line) pb-4">
              <div>
                <p className="text-[12px] text-(--mute)">Pedido</p>
                <p className="pdr-num text-[1.25rem] font-semibold text-(--ink)">{orderCode || TRACKED_ORDER.number}</p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-(--accent) px-3.5 py-1 text-[12px] font-semibold text-(--on-accent)">
                <span className="h-2 w-2 rounded-full bg-(--on-accent)" />
                {STAGES[currentStageIdx].label}
              </span>
            </div>

            {/* Stepper visual por etapa: check completado, punto titilando actual, círculo vacío pendiente */}
            <div className="space-y-3">
              <ol className="grid gap-3 sm:grid-cols-4" aria-label="Etapas del pedido">
                {STAGES.map((stage, idx) => {
                  const isDone = idx < currentStageIdx || (currentStageIdx === STAGES.length - 1 && idx === currentStageIdx);
                  const isCurrent = idx === currentStageIdx && currentStageIdx < STAGES.length - 1;
                  const isPending = idx > currentStageIdx;

                  return (
                    <li
                      key={stage.key}
                      aria-current={isCurrent ? "step" : undefined}
                      className={`relative flex flex-col justify-between rounded-xl border p-3.5 transition-colors ${
                        isCurrent
                          ? "border-(--accent) bg-(--paper) shadow-[0_0_0_1px_rgb(212_175_55/0.35)]"
                          : isDone
                            ? "border-(--accent-aged)/55 bg-(--paper)/75"
                            : "border-(--line) bg-(--paper)/35 opacity-65"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        {isDone ? (
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-(--accent) text-(--on-accent)" aria-label="Etapa completada">
                            <CheckIcon className="h-4 w-4" />
                          </span>
                        ) : isCurrent ? (
                          <span className="relative inline-flex h-7 w-7 items-center justify-center" aria-label="Etapa actual">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-(--accent)/50 motion-reduce:animate-none" />
                            <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-(--accent) ring-4 ring-(--accent)/25" />
                          </span>
                        ) : (
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-(--line) bg-transparent" aria-label="Etapa pendiente" />
                        )}

                        <span className={`text-[11px] font-semibold uppercase tracking-wide ${
                          isCurrent ? "text-(--accent)" : isDone ? "text-(--ivory)/80" : "text-(--mute)"
                        }`}>
                          {isDone ? "Listo" : isCurrent ? "Actual" : "Falta"}
                        </span>
                      </div>

                      <div className="mt-3">
                        <p className={`text-[13.5px] font-semibold ${
                          isPending ? "text-(--mute)" : isCurrent ? "text-(--accent)" : "text-(--ink)"
                        }`}>
                          {idx + 1}. {stage.label}
                        </p>
                        <p className="mt-0.5 text-[11.5px] leading-snug text-(--mute)">{stage.detail}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              {/* Selector interactivo para probar en el mockup cómo luce cada etapa */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[12px] text-(--mute)">
                <span>Probar etapa (mockup):</span>
                {STAGES.map((s, idx) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setCurrentStageIdx(idx)}
                    className={`rounded-full border px-2.5 py-0.5 text-[11.5px] transition-colors ${
                      currentStageIdx === idx
                        ? "border-(--accent) bg-(--accent)/15 font-medium text-(--accent)"
                        : "border-(--line) text-(--mute) hover:text-(--ink)"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Detalle de productos del pedido */}
            <div className="rounded-xl border border-(--line) bg-(--paper) p-4">
              <p className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-(--accent)">Detalle del pedido</p>
              <ul className="divide-y divide-(--line) text-[13.5px]">
                {TRACKED_ORDER.items.map((item) => (
                  <li key={item.name} className="flex items-baseline justify-between gap-3 py-2">
                    <span className="text-(--ivory)">
                      <strong className="pdr-num">{item.qty}×</strong> {item.name}
                      {item.variant ? <span className="text-(--mute)"> ({item.variant})</span> : null}
                    </span>
                    <span className="pdr-num text-(--ink)">{formatPrice(item.unitPrice * item.qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 space-y-1 border-t border-(--line) pt-2.5 text-[12.5px]">
                <div className="flex justify-between text-(--mute)"><span>Neto</span><span className="pdr-num">{formatPrice(neto)}</span></div>
                <div className="flex justify-between text-(--mute)"><span>IVA (19%)</span><span className="pdr-num">{formatPrice(iva)}</span></div>
                <div className="flex justify-between pt-1 text-[14px] font-semibold">
                  <span className="text-(--ink)">Total</span>
                  <span className="pdr-num text-(--accent)">{formatPrice(subtotal)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--line) pt-4 text-[13.5px]">
              <span className="text-(--mute)">Código de retiro en mesón: <strong className="pdr-num rounded-full bg-(--accent) px-2.5 py-0.5 text-[12px] text-(--on-accent)">{TRACKED_ORDER.pickupCode}</strong></span>
              <Link href={`${M}/tienda`} className="text-(--accent) hover:underline">Volver a la tienda →</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
