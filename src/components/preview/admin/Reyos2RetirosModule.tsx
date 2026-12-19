"use client";

import { useMemo, useState } from "react";
import { AdminStatusBadge, orderStatusTone, type SemanticTone } from "@/components/preview/admin/AdminStatusBadge";
import {
  type CampaignDayConfig,
  type PaymentState,
  type ReservationState,
  type Reyos2Reservation,
} from "@/lib/preview/reyos2-demo-data";
import { formatPrice } from "@/lib/preview/demo-data";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";
const CARD = "rounded-xl border border-[#2E2820] bg-[#161616]";

function resTone(r: ReservationState): SemanticTone {
  if (r === "Activa" || r === "Reprogramada") return "success";
  if (r === "Pendiente de pago") return "warning";
  return "error";
}

function payTone(p: PaymentState): SemanticTone {
  if (p === "Aprobado") return "success";
  if (p === "En verificación" || p === "Pendiente de pago") return "warning";
  if (p === "Reembolso solicitado") return "process";
  return "error";
}

function getPaymentMethod(r: Reyos2Reservation): "Mercado Pago" | "Pago en tienda" | "Transferencia" {
  if (r.paymentMethod) return r.paymentMethod;
  return r.paymentStatus === "Aprobado" ? "Mercado Pago" : "Pago en tienda";
}

function getReservationOrigin(r: Reyos2Reservation): "Campaña" | "Venta normal" {
  return r.origin ?? "Campaña";
}

export function Reyos2RetirosModule({
  days,
  reservations,
  setReservations,
  initialDate,
  initialOriginFilter,
  onOpenOrder,
}: {
  days: CampaignDayConfig[];
  reservations: Reyos2Reservation[];
  setReservations: React.Dispatch<React.SetStateAction<Reyos2Reservation[]>>;
  initialDate?: CampaignDayConfig["date"];
  initialOriginFilter?: "Todos" | "Campaña" | "Venta normal";
  onOpenOrder: (orderId: string) => void;
}) {
  const [selectedDate, setSelectedDate] = useState<CampaignDayConfig["date"]>(initialDate ?? "2026-12-22");
  const [originFilter, setOriginFilter] = useState<"Todos" | "Campaña" | "Venta normal">(initialOriginFilter ?? "Todos");
  const [methodFilter, setMethodFilter] = useState("Todos");
  const [payFilter, setPayFilter] = useState("Todos");
  const [orderFilter, setOrderFilter] = useState("Todos");
  const [slotFilter, setSlotFilter] = useState("Todos");
  const [searchClient, setSearchClient] = useState("");

  // Modal Entregar inteligente
  const [deliverRow, setDeliverRow] = useState<Reyos2Reservation | null>(null);
  const [deliverCode, setDeliverCode] = useState("");
  const [deliverReceipt, setDeliverReceipt] = useState("");
  const [deliverPaidConfirmed, setDeliverPaidConfirmed] = useState(false);

  const dayCfg = days.find((d) => d.date === selectedDate) ?? days[0];
  const dayRows = useMemo(() => reservations.filter((r) => r.pickupDate === selectedDate), [reservations, selectedDate]);

  const metrics = useMemo(() => {
    const activeRows = dayRows.filter((r) => r.reservationStatus !== "Cancelada");
    const campaignUnits = activeRows.filter((r) => getReservationOrigin(r) === "Campaña").reduce((s, r) => s + r.units, 0);
    const normalUnits = activeRows.filter((r) => getReservationOrigin(r) === "Venta normal").reduce((s, r) => s + r.units, 0);
    const totalUnits = campaignUnits + normalUnits;

    return {
      totalOrders: activeRows.length,
      campaignUnits,
      normalUnits,
      totalUnits,
      paidWebOrders: dayRows.filter((r) => getPaymentMethod(r) === "Mercado Pago" && r.paymentStatus === "Aprobado").length,
      pendingStoreOrders: dayRows.filter((r) => r.paymentStatus === "Pendiente de pago" || r.paymentStatus === "En verificación" || (getPaymentMethod(r) !== "Mercado Pago" && r.paymentStatus !== "Aprobado" && r.orderStatus !== "Cancelado")).length,
      cancelledReservations: dayRows.filter((r) => r.reservationStatus === "Cancelada").length,
      readyOrders: dayRows.filter((r) => r.orderStatus === "Listo para retirar").length,
      deliveredOrders: dayRows.filter((r) => r.orderStatus === "Entregado").length,
      pendingDeliveryOrders: dayRows.filter((r) => r.orderStatus !== "Entregado" && r.orderStatus !== "Cancelado").length,
    };
  }, [dayRows]);

  const filteredRows = dayRows.filter((r) => {
    const pm = getPaymentMethod(r);
    const orig = getReservationOrigin(r);
    if (originFilter !== "Todos" && orig !== originFilter) return false;
    if (methodFilter !== "Todos" && pm !== methodFilter) return false;
    if (payFilter !== "Todos" && r.paymentStatus !== payFilter) return false;
    if (orderFilter !== "Todos" && r.orderStatus !== orderFilter) return false;
    if (slotFilter !== "Todos" && r.pickupSlot !== slotFilter) return false;
    if (searchClient.trim()) {
      const q = searchClient.toLowerCase();
      return (
        r.customer.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.orderNumber.toLowerCase().includes(q) ||
        r.reservationNumber.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const deliverMethod = deliverRow ? getPaymentMethod(deliverRow) : "Mercado Pago";
  const deliverRequiresDefontana = deliverMethod !== "Mercado Pago" || deliverRow?.paymentStatus !== "Aprobado";

  return (
    <div className="space-y-5">
      {/* Header + Filtro de origen */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">02 · Operación · Mesón y Entregas</p>
          <h1 className="font-[family-name:var(--font-instrument-serif)] text-3xl text-[#F5F1E6]">Retiros por día</h1>
        </div>
        <div className="flex flex-wrap gap-1.5 rounded-full border border-[#2E2820] bg-[#161616] p-1 text-xs">
          {(
            [
              { id: "Todos", label: "Todos" },
              { id: "Campaña", label: "Solo Campañas" },
              { id: "Venta normal", label: "Venta normal (Carta)" },
            ] as const
          ).map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setOriginFilter(o.id)}
              className={`rounded-full px-3 py-1 font-medium transition ${FOCUS} ${
                originFilter === o.id ? "bg-[#D4AF37] text-[#0B0B0B]" : "text-[#F5F1E6] hover:text-[#D4AF37]"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {/* Selector de fecha */}
      <div className="flex flex-wrap gap-2">
        {days.map((d) => (
          <button
            key={d.date}
            type="button"
            onClick={() => {
              setSelectedDate(d.date);
              setSlotFilter("Todos");
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${FOCUS} ${
              selectedDate === d.date ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#161616] text-[#F5F1E6]"
            }`}
          >
            {d.label}
          </button>
        ))}
      </div>

      {/* 3 BLOQUES COMPACTOS DE MESÓN */}
      <div className="grid gap-3 lg:grid-cols-3 text-xs">
        {/* Bloque 1: Carga de Mesón (Día) */}
        <div className={`${CARD} p-4 space-y-2.5`}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">1. Carga de Mesón (Día)</span>
            <span className="font-semibold text-[#F5F1E6] tabular-nums">{metrics.totalUnits} unid. totales</span>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2 text-center">
            <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2"><p className="text-base font-semibold text-[#FFFFFF] tabular-nums">{metrics.totalOrders}</p><p className="text-[10px] text-[#A8A29E]">Retiros activos</p></div>
            <div className="rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/10 p-2"><p className="text-base font-semibold text-[#D4AF37] tabular-nums">{metrics.campaignUnits}</p><p className="text-[10px] text-[#F5F1E6]">Unid. Campaña</p></div>
            <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2"><p className="text-base font-semibold text-[#F5F1E6] tabular-nums">{metrics.normalUnits}</p><p className="text-[10px] text-[#A8A29E]">Unid. Carta</p></div>
          </div>
        </div>

        {/* Bloque 2: Cobros y Boleta (Pedidos) */}
        <div className={`${CARD} p-4 space-y-2.5`}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">2. Cobros y Boleta (Pedidos)</span>
            <span className="text-[10px] text-[#A8A29E]">Sin pago no se entrega al retirar</span>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2 text-center">
            <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2"><p className="text-base font-semibold text-[#4ADE80] tabular-nums">{metrics.paidWebOrders}</p><p className="text-[10px] text-[#A8A29E]">Pagados Web</p></div>
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2"><p className="text-base font-semibold text-amber-300 tabular-nums">{metrics.pendingStoreOrders}</p><p className="text-[10px] text-amber-200/80">Por cobrar / Def.</p></div>
            <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2"><p className="text-base font-semibold text-rose-300 tabular-nums">{metrics.cancelledReservations}</p><p className="text-[10px] text-[#A8A29E]">Canceladas</p></div>
          </div>
        </div>

        {/* Bloque 3: Mesón y entregas (Pedidos) */}
        <div className={`${CARD} p-4 space-y-2.5`}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">3. Mesón y entregas (Pedidos)</span>
            <button type="button" onClick={() => setOrderFilter(orderFilter === "Listo para retirar" ? "Todos" : "Listo para retirar")} className="text-[11px] text-[#D4AF37] hover:underline">
              {orderFilter === "Listo para retirar" ? "Ver todos" : "Filtrar listos →"}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2 text-center">
            <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-2"><p className="text-base font-semibold text-[#4ADE80] tabular-nums">{metrics.readyOrders}</p><p className="text-[10px] text-emerald-200/80">Listos retirar</p></div>
            <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2"><p className="text-base font-semibold text-[#F5F1E6] tabular-nums">{metrics.pendingDeliveryOrders}</p><p className="text-[10px] text-[#A8A29E]">Pend. entrega</p></div>
            <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2"><p className="text-base font-semibold text-[#4ADE80] tabular-nums">{metrics.deliveredOrders}</p><p className="text-[10px] text-[#A8A29E]">Entregados</p></div>
          </div>
        </div>
      </div>

      {/* Filtros operativos */}
      <div className={`${CARD} flex flex-wrap gap-2 p-3 text-xs`}>
        <input aria-label="Buscar cliente o reserva" placeholder="Buscar cliente, email, reserva o pedido..." value={searchClient} onChange={(e) => setSearchClient(e.target.value)} className={`min-w-[210px] flex-1 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
        <select aria-label="Filtrar medio de pago" value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
          <option value="Todos">Medio: Todos</option>
          <option value="Mercado Pago">Mercado Pago</option>
          <option value="Pago en tienda">Pago en tienda</option>
          <option value="Transferencia">Transferencia</option>
        </select>
        <select aria-label="Filtrar pago" value={payFilter} onChange={(e) => setPayFilter(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
          <option value="Todos">Estado pago: Todos</option>
          <option value="Aprobado">Aprobado</option>
          <option value="En verificación">En verificación</option>
          <option value="Pendiente de pago">Pendiente de pago</option>
        </select>
        <select aria-label="Filtrar pedido" value={orderFilter} onChange={(e) => setOrderFilter(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
          <option value="Todos">Entrega: Todos</option>
          <option value="Pendiente de preparación">Pendiente de prep.</option>
          <option value="En preparación">En preparación</option>
          <option value="Listo para retirar">Listo para retirar</option>
          <option value="Entregado">Entregado</option>
        </select>
        <select aria-label="Filtrar horario" value={slotFilter} onChange={(e) => setSlotFilter(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
          <option value="Todos">Horario: Todos</option>
          {dayCfg.slots.map((s) => <option key={s} value={s}>{s} hrs</option>)}
        </select>
      </div>

      {/* Tabla completa y directa sin ocultar datos en + */}
      <div className={`${CARD} overflow-x-auto`}>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#2E2820] text-[10px] uppercase tracking-wider text-[#B2A996]">
            <tr>
              <th className="px-3 py-2.5">Reserva / Pedido</th>
              <th className="px-3 py-2.5">Cliente y Contacto</th>
              <th className="px-3 py-2.5">Retiro</th>
              <th className="px-3 py-2.5">Productos (Unid.)</th>
              <th className="px-3 py-2.5">Medio, Pago y Total</th>
              <th className="px-3 py-2.5">Estado y Entrega / Boleta</th>
              <th className="px-3 py-2.5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2E2820]">
            {filteredRows.map((r) => {
              const pm = getPaymentMethod(r);
              return (
                <tr key={r.id} className="hover:bg-[#1C1915]">
                  <td className="px-3 py-2.5">
                    <p className="font-semibold text-[#FFFFFF]">{r.reservationNumber}</p>
                    <p className="text-[11px] text-[#D4AF37]">{r.orderNumber}</p>
                    <p className="text-[10px] text-[#78716C]">{r.reservedAt}</p>
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      <span className={`rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${getReservationOrigin(r) === "Campaña" ? "bg-[#D4AF37]/20 text-[#D4AF37]" : "bg-[#2E2820] text-[#E5DFD3]"}`}>
                        {getReservationOrigin(r) === "Campaña" ? (r.campaignName ?? "Campaña Navidad") : "Venta normal"}
                      </span>
                      {r.isPreApp && <span className="rounded bg-[#D4AF37]/20 px-1.5 py-0.5 text-[9.5px] font-semibold text-[#D4AF37]">Pre-App</span>}
                      {r.isOverQuota && <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9.5px] text-amber-300">Sobrecupo</span>}
                      {(r.rescheduleCount ?? 0) > 0 && <span className="rounded bg-[#2E2820] px-1.5 py-0.5 text-[9.5px] text-[#F5F1E6]">Reprog. {r.rescheduleCount}x</span>}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="font-medium text-[#F5F1E6]">{r.customer}</p>
                    {r.phone && <p className="text-[11px] text-[#D4AF37]">{r.phone}</p>}
                    <p className="text-[11px] text-[#A8A29E]">{r.email}</p>
                  </td>
                  <td className="px-3 py-2.5 text-[#F5F1E6]">
                    {r.pickupDate}
                    <span className="block text-[11px] text-[#A8A29E]">{r.pickupSlot} hrs</span>
                  </td>
                  <td className="px-3 py-2.5 text-[#F5F1E6]">
                    {r.productsLabel} <strong className="text-[#D4AF37]">({r.units})</strong>
                  </td>
                  <td className="px-3 py-2.5 space-y-1">
                    <p className="text-[11px] font-medium text-[#F5F1E6]">{pm}</p>
                    <AdminStatusBadge label={r.paymentStatus} tone={payTone(r.paymentStatus)} />
                    <p className="text-[11px] text-[#A8A29E] tabular-nums">
                      Pagado <strong className="text-[#4ADE80]">{formatPrice(r.paidAmount)}</strong> / {formatPrice(r.orderTotal)}
                    </p>
                  </td>
                  <td className="px-3 py-2.5 space-y-1">
                    <AdminStatusBadge label={r.orderStatus} tone={orderStatusTone(r.orderStatus)} />
                    <AdminStatusBadge label={r.reservationStatus} tone={resTone(r.reservationStatus)} />
                    <p className="text-[10.5px] text-[#A8A29E]">
                      {r.deliveredAt && r.deliveredAt !== "—" ? `${r.deliveredAt} (${r.deliveredBy})` : "Pendiente en mesón"}
                      {r.receiptNumber ? ` · Bol. ${r.receiptNumber}` : ""}
                    </p>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="flex justify-end gap-1.5">
                      {r.orderStatus !== "Entregado" && r.orderStatus !== "Cancelado" && (
                        <button
                          type="button"
                          onClick={() => {
                            setDeliverRow(r);
                            setDeliverCode("");
                            setDeliverReceipt("");
                            setDeliverPaidConfirmed(r.paymentStatus === "Aprobado");
                          }}
                          className={`rounded-full bg-[#D4AF37] px-2.5 py-1 text-[11px] font-semibold text-[#0B0B0B] ${FOCUS}`}
                        >
                          Entregar
                        </button>
                      )}
                      <button type="button" onClick={() => onOpenOrder(r.orderId)} className={`rounded-full border border-[#D4AF37]/50 px-2.5 py-1 text-[11px] text-[#D4AF37] ${FOCUS}`}>
                        Detalle
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* MODAL ENTREGAR INTELIGENTE (Mercado Pago vs Pago en tienda / Defontana) */}
      {deliverRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Confirmar entrega en mesón">
          <div className={`${CARD} w-full max-w-md space-y-3 p-5`}>
            <h2 className="text-[16px] font-semibold text-[#FFFFFF]">Entregar {deliverRow.orderNumber}</h2>
            <p className="text-xs text-[#B2A996]">
              Cliente: <strong className="text-[#F5F1E6]">{deliverRow.customer}</strong> · Medio: <strong className="text-[#D4AF37]">{deliverMethod}</strong> ({deliverRow.paymentStatus})
            </p>
            {deliverRequiresDefontana ? (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11.5px] text-amber-200">
                Requiere confirmar pago en tienda e ingresar <strong>N° boleta Defontana obligatorio</strong>.
              </div>
            ) : (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-[11.5px] text-emerald-200">
                Pagado por Mercado Pago. Solo valida el <strong>Código de retiro</strong> (boleta opcional).
              </div>
            )}
            <input aria-label="Código de retiro" placeholder="Código de retiro (ej. 739204)" value={deliverCode} onChange={(e) => setDeliverCode(e.target.value)} className={`w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-xs text-[#FFFFFF] ${FOCUS}`} />
            {deliverRequiresDefontana && (
              <>
                <label className="flex items-center gap-2 text-xs text-[#F5F1E6]">
                  <input type="checkbox" checked={deliverPaidConfirmed} onChange={(e) => setDeliverPaidConfirmed(e.target.checked)} className="accent-[#D4AF37]" />
                  <span>Confirmo cobro recibido en tienda ({formatPrice(deliverRow.orderTotal)})</span>
                </label>
                <input aria-label="N° boleta Defontana" placeholder="N° boleta Defontana (obligatorio)" value={deliverReceipt} onChange={(e) => setDeliverReceipt(e.target.value)} className={`w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-xs text-[#FFFFFF] ${FOCUS}`} />
              </>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setDeliverRow(null)} className={`rounded-full border border-[#2E2820] px-4 py-1 text-xs text-[#F5F1E6] ${FOCUS}`}>Cancelar</button>
              <button
                type="button"
                disabled={!deliverCode.trim() || (deliverRequiresDefontana && (!deliverPaidConfirmed || !deliverReceipt.trim()))}
                onClick={() => {
                  setReservations((prev) =>
                    prev.map((x) =>
                      x.id === deliverRow.id
                        ? {
                            ...x,
                            orderStatus: "Entregado",
                            paymentStatus: "Aprobado",
                            paidAmount: x.orderTotal,
                            receiptNumber: deliverReceipt.trim() || "Mercado Pago",
                            deliveredAt: deliverReceipt.trim() ? `Hoy · Boleta ${deliverReceipt.trim()}` : "Hoy · Retiro MP",
                            deliveredBy: "Mesón San Diego",
                          }
                        : x
                    )
                  );
                  setDeliverRow(null);
                }}
                className={`rounded-full bg-[#D4AF37] px-4 py-1 text-xs font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
              >
                Confirmar entregado
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
