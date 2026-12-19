"use client";

import { useState } from "react";
import { INITIAL_ADMIN_ORDERS, type AdminOrderItem } from "@/lib/preview/admin-demo-data";
import { formatPrice } from "@/lib/preview/demo-data";

const STATUS_CYCLE: AdminOrderItem["status"][] = ["Pagado", "En preparación", "Listo para retirar", "Entregado"];

export default function AdminPreviewOrdersPage() {
  const [tab, setTab] = useState<"pedidos" | "comandas" | "cierre">("pedidos");
  const [orders, setOrders] = useState<AdminOrderItem[]>(INITIAL_ADMIN_ORDERS);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderItem>(INITIAL_ADMIN_ORDERS[0]);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  }

  function advanceStatus(id: string) {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const idx = STATUS_CYCLE.indexOf(o.status);
        const next = STATUS_CYCLE[Math.min(STATUS_CYCLE.length - 1, idx + 1)];
        return { ...o, status: next };
      }),
    );
    notify("Estado del pedido actualizado.");
  }

  function printTicket(order: AdminOrderItem) {
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, printed: true } : o)));
    setSelectedOrder({ ...order, printed: true });
    notify(`Comanda ${order.orderNumber} enviada a impresora térmica 80mm (simulado).`);
  }

  // Totales para Cierre Diario
  const totalDia = orders.reduce((s, o) => s + o.total, 0);
  const totalMP = orders.filter((o) => o.paymentMethod === "Mercado Pago").reduce((s, o) => s + o.total, 0);
  const totalSucursal = orders.filter((o) => o.paymentMethod === "Sucursal").reduce((s, o) => s + o.total, 0);
  const netoDia = Math.round(totalDia / 1.19);
  const ivaDia = totalDia - netoDia;

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Operación diaria</p>
          <h1 className="mt-1 text-[1.75rem] font-semibold text-[#FFFFFF]">Pedidos, Comandas y Cierre Diario</h1>
        </div>

        <div className="inline-flex rounded-full border border-[#2E2820] bg-[#1C1915] p-1">
          {([
            ["pedidos", "Pedidos"],
            ["comandas", "Comandas 80mm"],
            ["cierre", "Cierre diario"],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium transition-colors ${
                tab === id ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "text-[#B2A996] hover:text-[#FFFFFF]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-[#D4AF37]/60 bg-[#1C1915] px-4 py-2.5 text-[13px] text-[#D4AF37] print:hidden">
          {toast}
        </div>
      )}

      {tab === "pedidos" && (
        <div className="overflow-x-auto rounded-2xl border border-[#2E2820] bg-[#1C1915]">
          <table className="w-full text-left text-[13.5px]">
            <thead className="border-b border-[#2E2820] text-[11.5px] uppercase tracking-wider text-[#B2A996]">
              <tr>
                <th className="p-3.5">Pedido</th>
                <th className="p-3.5">Cliente</th>
                <th className="p-3.5">Retiro</th>
                <th className="p-3.5">Medio de pago</th>
                <th className="p-3.5">Estado</th>
                <th className="p-3.5">Total</th>
                <th className="p-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2820]">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-[#0B0B0B]/50">
                  <td className="p-3.5">
                    <p className="pdr-num font-semibold text-[#FFFFFF]">{o.orderNumber}</p>
                    <p className="font-mono text-[11px] text-[#B2A996]">Cód: {o.pickupCode}</p>
                  </td>
                  <td className="p-3.5">
                    <p className="text-[#F5F1E6]">{o.customer}</p>
                    <p className="text-[11.5px] text-[#B2A996]">{o.phone}</p>
                  </td>
                  <td className="p-3.5 text-[#F5F1E6]">{o.pickupDate} · {o.pickupTime}</td>
                  <td className="p-3.5 text-[#B2A996]">{o.paymentMethod}</td>
                  <td className="p-3.5">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      o.status === "Listo para retirar" ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#0B0B0B] text-[#F5F1E6]"
                    }`}>
                      {o.status}
                    </span>
                  </td>
                  <td className="p-3.5 pdr-num font-semibold text-[#D4AF37]">{formatPrice(o.total)}</td>
                  <td className="p-3.5 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => { setSelectedOrder(o); setTab("comandas"); }}
                        className="rounded-full border border-[#2E2820] px-3 py-1 text-[12px] text-[#F5F1E6] hover:border-[#D4AF37]"
                      >
                        Comanda
                      </button>
                      {o.status !== "Entregado" && (
                        <button
                          type="button"
                          onClick={() => advanceStatus(o.id)}
                          className="rounded-full bg-[#D4AF37] px-3 py-1 text-[12px] font-semibold text-[#0B0B0B]"
                        >
                          Avanzar →
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "comandas" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 rounded-2xl border border-[#2E2820] bg-[#1C1915] p-5 lg:col-span-7 print:hidden">
            <h2 className="text-[16px] font-semibold text-[#FFFFFF]">Cola de impresión térmica</h2>
            <div className="divide-y divide-[#2E2820]">
              {orders.map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <button type="button" onClick={() => setSelectedOrder(o)} className="text-left">
                    <p className="pdr-num text-[14.5px] font-semibold text-[#FFFFFF]">{o.orderNumber} · {o.customer}</p>
                    <p className="text-[12px] text-[#B2A996]">{o.items.length} ítems · {o.pickupTime}</p>
                  </button>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] ${o.printed ? "bg-[#0B0B0B] text-[#B2A996]" : "bg-[#D4AF37]/20 text-[#D4AF37]"}`}>
                      {o.printed ? "Impresa" : "Pendiente"}
                    </span>
                    <button
                      type="button"
                      onClick={() => printTicket(o)}
                      className="rounded-full bg-[#D4AF37] px-3.5 py-1 text-[12px] font-semibold text-[#0B0B0B]"
                    >
                      {o.printed ? "Reimprimir" : "Imprimir 80mm"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Vista previa térmica 80mm realista */}
          <div className="flex flex-col items-center rounded-2xl border border-[#2E2820] bg-[#12100D] p-6 lg:col-span-5">
            <p className="mb-3 text-[11.5px] font-semibold uppercase tracking-wider text-[#D4AF37] print:hidden">Vista previa Comanda 80mm</p>
            <div className="w-full max-w-[300px] rounded-sm bg-[#FFFFFF] p-4 font-mono text-[12px] text-[#0B0B0B] shadow-xl">
              <div className="border-b border-dashed border-black/40 pb-2 text-center">
                <p className="text-[14px] font-bold">PAN DE REY · OBRADOR</p>
                <p className="text-[11px]">{selectedOrder.store}</p>
              </div>
              <div className="space-y-0.5 border-b border-dashed border-black/40 py-2">
                <p className="flex justify-between"><span>PEDIDO:</span><strong>{selectedOrder.orderNumber}</strong></p>
                <p className="flex justify-between"><span>RETIRO:</span><strong>{selectedOrder.pickupTime}</strong></p>
                <p className="flex justify-between"><span>CLIENTE:</span><span>{selectedOrder.customer}</span></p>
                <p className="flex justify-between"><span>CÓD. MESÓN:</span><strong>{selectedOrder.pickupCode}</strong></p>
              </div>
              <ul className="space-y-1.5 border-b border-dashed border-black/40 py-2">
                {selectedOrder.items.map((it) => (
                  <li key={it.name}>
                    <p className="font-bold">{it.qty}x {it.name}</p>
                    {it.variant && <p className="pl-3 text-[11px]">- {it.variant}</p>}
                  </li>
                ))}
              </ul>
              <p className="pt-2 text-center text-[11px]">PAGO: {selectedOrder.paymentMethod.toUpperCase()}</p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="mt-4 rounded-full border border-[#D4AF37] px-5 py-2 text-[12.5px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B0B0B] print:hidden"
            >
              Imprimir comanda ahora
            </button>
          </div>
        </div>
      )}

      {tab === "cierre" && (
        <div className="space-y-5 rounded-2xl border border-[#A3835B]/55 bg-[#1C1915] p-6 print:border-0 print:bg-white print:text-black">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2E2820] pb-4">
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#D4AF37] print:text-black">Arqueo y cierre de caja</p>
              <h2 className="mt-1 text-[1.375rem] font-semibold text-[#FFFFFF] print:text-black">Cierre Diario · San Diego 699</h2>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-full bg-[#D4AF37] px-5 py-2 text-[13px] font-semibold text-[#0B0B0B] hover:bg-[#F5F1E6] print:hidden"
            >
              Imprimir cierre diario
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4 print:border-gray-300 print:bg-white">
              <p className="text-[12px] text-[#B2A996] print:text-gray-600">Total recaudado</p>
              <p className="pdr-num mt-1 text-[1.5rem] font-semibold text-[#D4AF37] print:text-black">{formatPrice(totalDia)}</p>
            </div>
            <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4 print:border-gray-300 print:bg-white">
              <p className="text-[12px] text-[#B2A996] print:text-gray-600">Mercado Pago</p>
              <p className="pdr-num mt-1 text-[1.5rem] font-semibold text-[#FFFFFF] print:text-black">{formatPrice(totalMP)}</p>
            </div>
            <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4 print:border-gray-300 print:bg-white">
              <p className="text-[12px] text-[#B2A996] print:text-gray-600">Pago en sucursal</p>
              <p className="pdr-num mt-1 text-[1.5rem] font-semibold text-[#FFFFFF] print:text-black">{formatPrice(totalSucursal)}</p>
            </div>
            <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4 print:border-gray-300 print:bg-white">
              <p className="text-[12px] text-[#B2A996] print:text-gray-600">Neto / IVA (19%)</p>
              <p className="pdr-num mt-1 text-[1.125rem] font-semibold text-[#F5F1E6] print:text-black">{formatPrice(netoDia)} + {formatPrice(ivaDia)}</p>
            </div>
          </div>

          <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4 print:border-gray-300 print:bg-white">
            <p className="mb-2 text-[12.5px] font-semibold uppercase tracking-wider text-[#D4AF37] print:text-black">Resumen de pedidos del día ({orders.length})</p>
            <ul className="divide-y divide-[#2E2820] text-[13px] print:divide-gray-200">
              {orders.map((o) => (
                <li key={o.id} className="flex justify-between py-2">
                  <span>{o.orderNumber} · {o.customer} ({o.paymentMethod}) {o.receiptNumber ? `· ${o.receiptNumber}` : ""}</span>
                  <span className="pdr-num font-semibold">{formatPrice(o.total)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
