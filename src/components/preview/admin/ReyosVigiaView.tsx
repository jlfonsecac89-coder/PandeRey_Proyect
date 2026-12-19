"use client";

import { useState } from "react";
import { AdminStatusBadge, orderStatusTone } from "@/components/preview/admin/AdminStatusBadge";
import type { Reyos2Order } from "@/lib/preview/reyos2-demo-data";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";
const CARD = "rounded-xl border border-[#2E2820] bg-[#161616] p-5";

export function ReyosVigiaView({
  orders,
  onSelectOrder,
  onGoComandas,
  onBackPedidos,
}: {
  orders: Reyos2Order[];
  onSelectOrder: (o: Reyos2Order) => void;
  onGoComandas: () => void;
  onBackPedidos: () => void;
}) {
  const [autoWatch, setAutoWatch] = useState(true);
  const [lastCheck, setLastCheck] = useState("22:02:30");

  const pendingPrint = orders.filter(
    (o) =>
      o.orderStatus !== "Cancelado" &&
      o.orderStatus !== "Entregado" &&
      (o.printStatus === "Pendiente" || o.printStatus === "Error" || o.printCopiesDone === 0)
  );

  return (
    <div className="space-y-6">
      {/* Cabecera estilo publicado COCINA / Vigía de impresión */}
      <div className="rounded-2xl border border-[#2E2820] bg-[#0E0D0B] px-6 py-10 text-center space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">Cocina</p>
        <h1 className="font-[family-name:var(--font-instrument-serif)] text-4xl text-[#F5F1E6]">Vigía de impresión</h1>
        <p className="mx-auto max-w-md text-xs leading-relaxed text-[#A8A29E]">
          Deja esta pestaña abierta. Cuando falten 30 minutos para la hora comprometida de un pedido sin comanda impresa, se abre sola la comanda y se manda a imprimir.
        </p>
        <p className="text-xs text-[#78716C]">
          {pendingPrint.length === 0
            ? `Sin pedidos pendientes de imprimir. Última revisión: ${lastCheck}`
            : `${pendingPrint.length} pedido(s) en cola listos para comanda · Última revisión: ${lastCheck}`}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setAutoWatch((v) => !v)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${FOCUS} ${
              autoWatch ? "bg-[#22C55E]/20 text-[#4ADE80] border border-[#22C55E]/40" : "border border-[#2E2820] text-[#A8A29E]"
            }`}
          >
            {autoWatch ? "● Vigía automático activo" : "○ Vigía pausado"}
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setLastCheck(now.toTimeString().slice(0, 8));
              if (pendingPrint[0]) onSelectOrder(pendingPrint[0]);
            }}
            className={`rounded-full border border-[#D4AF37]/50 px-4 py-1.5 text-xs text-[#D4AF37] ${FOCUS}`}
          >
            Revisar ahora / Simular disparo (-30 min)
          </button>
          <button type="button" onClick={onBackPedidos} className={`text-xs text-[#D4AF37] hover:underline ${FOCUS}`}>
            ← Volver a Pedidos
          </button>
        </div>
      </div>

      <div className={CARD}>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold text-[#FFFFFF]">Cola pendiente de comanda ({pendingPrint.length})</p>
          <button type="button" onClick={onGoComandas} className="text-xs text-[#D4AF37] hover:underline">
            Configurar textos y vista previa 80mm →
          </button>
        </div>
        {pendingPrint.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#2E2820] bg-[#0B0B0B] p-6 text-center text-xs text-[#A8A29E]">
            Sin pedidos pendientes de imprimir en este momento.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {pendingPrint.map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#FFFFFF]">{o.orderNumber}</span>
                    <AdminStatusBadge label={o.orderStatus} tone={orderStatusTone(o.orderStatus)} />
                    <AdminStatusBadge label={o.printStatus} tone={o.printStatus === "Error" ? "error" : "warning"} />
                  </div>
                  <p className="text-xs text-[#A8A29E]">
                    {o.customer} · Retiro {o.pickupDate} {o.pickupTime} · Copias: {o.printCopiesDone}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectOrder(o)}
                  className={`rounded-full bg-[#D4AF37] px-3.5 py-1.5 text-xs font-semibold text-[#0B0B0B] ${FOCUS}`}
                >
                  Abrir / Imprimir
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
