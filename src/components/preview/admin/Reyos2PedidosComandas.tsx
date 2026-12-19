"use client";

import Image from "next/image";
import { useState } from "react";
import { AdminStatusBadge, orderStatusTone, type SemanticTone } from "@/components/preview/admin/AdminStatusBadge";
import {
  type OrderPipelineState,
  type PaymentState,
  type PrintCycleState,
  type Reyos2Order,
} from "@/lib/preview/reyos2-demo-data";
import { formatPrice } from "@/lib/preview/demo-data";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";
const CARD = "rounded-lg border border-[#2E2820] bg-[#161616]";

function payTone(p: PaymentState): SemanticTone {
  if (p === "Aprobado") return "success";
  if (p === "En verificación" || p === "Pendiente de pago") return "warning";
  if (p === "Reembolso solicitado") return "process";
  return "error";
}

function printTone(p: PrintCycleState): SemanticTone {
  if (p === "Confirmado técnicamente") return "success";
  if (p === "Enviado") return "process";
  if (p === "Pendiente" || p === "Estado desconocido") return "warning";
  return "error";
}

function StageMiniTimeline({ steps }: { steps: Reyos2Order["stageSteps"] }) {
  return (
    <div className="flex items-center gap-1" aria-label="Progreso de etapas">
      {steps.map((s, idx) => (
        <div key={s.stage} className="flex items-center gap-1" title={`${s.stage}: ${s.status}`}>
          <span
            className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${
              s.status === "done"
                ? "bg-[#22C55E]/25 text-[#4ADE80] border border-[#22C55E]"
                : s.status === "current"
                  ? "bg-[#D4AF37]/25 text-[#D4AF37] border border-[#D4AF37] animate-pulse"
                  : s.status === "cancelled"
                    ? "bg-[#EF4444]/25 text-[#F87171] border border-[#EF4444]"
                    : "border border-[#4B4337] text-transparent"
            }`}
          >
            {s.status === "done" ? "✓" : s.status === "cancelled" ? "✕" : "•"}
          </span>
          {idx < steps.length - 1 && <span className="h-[1px] w-2.5 bg-[#2E2820]" />}
        </div>
      ))}
    </div>
  );
}

export function Reyos2PedidosView({
  orders,
  setOrders,
  onSelectOrder,
  onOpenVigia,
  rolePreview,
}: {
  orders: Reyos2Order[];
  setOrders: React.Dispatch<React.SetStateAction<Reyos2Order[]>>;
  onSelectOrder: (o: Reyos2Order) => void;
  onOpenVigia?: () => void;
  rolePreview: string;
}) {
  const [filter, setFilter] = useState("Todos");
  const [mode, setMode] = useState<"tabla" | "kanban">("tabla");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [dragOrderId, setDragOrderId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<OrderPipelineState | null>(null);
  const [kanbanNotice, setKanbanNotice] = useState<{ tone: "error" | "ok"; text: string } | null>(null);

  const KANBAN_STAGE_ORDER: Record<OrderPipelineState, number> = {
    "Pendiente de preparación": 0,
    "En preparación": 1,
    "Listo para retirar": 2,
    Entregado: 3,
    Cancelado: 4,
  };

  const handleKanbanDrop = (targetCol: OrderPipelineState, droppedId?: string) => {
    const activeId = droppedId || dragOrderId;
    if (!activeId) return;
    const order = orders.find((o) => o.id === activeId);
    setDragOrderId(null);
    setDragOverCol(null);
    if (!order || order.orderStatus === targetCol) return;

    if (targetCol !== "Cancelado" && order.paymentStatus !== "Aprobado") {
      setKanbanNotice({
        tone: "error",
        text: `No se puede mover ${order.orderNumber} a "${targetCol}": primero confirma el pago.`,
      });
      return;
    }

    if (targetCol === "Entregado") {
      setKanbanNotice({
        tone: "ok",
        text: `Para entregar ${order.orderNumber}, valida el código de retiro (${order.pickupCode}) en el detalle.`,
      });
      onSelectOrder(order);
      return;
    }

    if (KANBAN_STAGE_ORDER[targetCol] < KANBAN_STAGE_ORDER[order.orderStatus] && targetCol !== "Cancelado") {
      setKanbanNotice({
        tone: "error",
        text: `Para retroceder ${order.orderNumber} a una etapa anterior, abre su detalle e ingresa un motivo.`,
      });
      return;
    }

    setOrders((prev) =>
      prev.map((x) =>
        x.id === order.id
          ? {
              ...x,
              orderStatus: targetCol,
              nextAction:
                targetCol === "Listo para retirar"
                  ? `Validar código ${x.pickupCode}`
                  : targetCol === "En preparación"
                    ? "Marcar Listo para retirar"
                    : "Revisar pedido",
              timeline: [...x.timeline, { at: "Ahora", label: `Kanban (arrastrar) → ${targetCol}`, actor: rolePreview }],
            }
          : x,
      ),
    );
    setKanbanNotice({ tone: "ok", text: `${order.orderNumber} movido a "${targetCol}".` });
  };

  const filters = [
    "Todos",
    "Por confirmar pago",
    "En verificación",
    "Pagados pendientes de preparación",
    "En preparación",
    "Listos para retirar",
    "Entregados",
    "Cancelados",
    "Reembolsados",
  ];

  const filtered = orders.filter((o) => {
    if (filter === "Todos") return true;
    if (filter === "Por confirmar pago") return o.paymentStatus === "Pendiente de pago";
    if (filter === "En verificación") return o.paymentStatus === "En verificación";
    if (filter === "Pagados pendientes de preparación") return o.paymentStatus === "Aprobado" && o.orderStatus === "Pendiente de preparación";
    if (filter === "En preparación") return o.orderStatus === "En preparación";
    if (filter === "Listos para retirar") return o.orderStatus === "Listo para retirar";
    if (filter === "Entregados") return o.orderStatus === "Entregado";
    if (filter === "Cancelados") return o.orderStatus === "Cancelado";
    if (filter === "Reembolsados") return o.paymentStatus === "Reembolsado" || o.paymentStatus === "Reembolso solicitado";
    return true;
  });

  const advanceBatch = () => {
    const nextMap: Partial<Record<OrderPipelineState, OrderPipelineState>> = {
      "Pendiente de preparación": "En preparación",
      "En preparación": "Listo para retirar",
    };
    setOrders((prev) =>
      prev.map((o) => {
        if (!selectedIds.includes(o.id) || o.paymentStatus !== "Aprobado") return o;
        const nxt = nextMap[o.orderStatus];
        if (!nxt) return o;
        return {
          ...o,
          orderStatus: nxt,
          nextAction: nxt === "Listo para retirar" ? `Validar código ${o.pickupCode}` : "Marcar Listo para retirar",
          timeline: [...o.timeline, { at: "Ahora", label: `Avance en lote → ${nxt}`, actor: rolePreview }],
        };
      }),
    );
    setSelectedIds([]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">02 · Operación · Prioridad 2</p>
          <h1 className="text-[1.5rem] font-semibold text-[#FFFFFF]">Bandeja Operativa de Pedidos</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <button type="button" onClick={advanceBatch} className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-[12px] font-semibold text-[#0B0B0B] ${FOCUS}`}>
              Avanzar {selectedIds.length} seleccionados →
            </button>
          )}
          <div className="flex rounded-full border border-[#2E2820] bg-[#161616] p-1" role="tablist">
            {(["tabla", "kanban"] as const).map((m) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`rounded-full px-3.5 py-1 text-[12px] capitalize ${FOCUS} ${mode === m ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "text-[#B2A996]"}`}>{m}</button>
            ))}
            {onOpenVigia && (
              <button type="button" onClick={onOpenVigia} className={`rounded-full px-3.5 py-1 text-[12px] text-[#D4AF37] hover:bg-[#1C1915] ${FOCUS}`}>
                Vigía de impresión
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Cuadros de conteo de pipeline (igual que publicado) */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 text-xs">
        {[
          { label: "Por preparar", filterKey: "Pagados pendientes de preparación", count: orders.filter((o) => o.orderStatus === "Pendiente de preparación").length, color: "text-amber-300 border-amber-500/35" },
          { label: "En preparación", filterKey: "En preparación", count: orders.filter((o) => o.orderStatus === "En preparación").length, color: "text-sky-300 border-sky-500/35" },
          { label: "Listos", filterKey: "Listos para retirar", count: orders.filter((o) => o.orderStatus === "Listo para retirar").length, color: "text-emerald-300 border-emerald-500/35" },
          { label: "Entregados", filterKey: "Entregados", count: orders.filter((o) => o.orderStatus === "Entregado").length, color: "text-[#4ADE80] border-emerald-500/25" },
          { label: "Cancelados", filterKey: "Cancelados", count: orders.filter((o) => o.orderStatus === "Cancelado").length, color: "text-rose-300 border-rose-500/35" },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => setFilter(card.filterKey)}
            className={`rounded-xl border bg-[#161616] p-3 text-left transition hover:brightness-110 ${card.color} ${FOCUS}`}
          >
            <p className="text-[10px] uppercase tracking-wider text-[#A8A29E]">{card.label}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">{card.count}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {filters.map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-full px-3 py-1 text-[11.5px] ${FOCUS} ${filter === f ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "border border-[#2E2820] text-[#B2A996]"}`}>{f}</button>
        ))}
      </div>

      {mode === "tabla" ? (
        <>
          {/* Móvil (< md) */}
          <div className="space-y-2.5 md:hidden">
            {filtered.map((o) => (
              <div key={o.id} className={`${CARD} space-y-2 p-3.5 text-[12.5px]`}>
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 font-semibold text-[#FFFFFF]">
                    <input type="checkbox" checked={selectedIds.includes(o.id)} onChange={(e) => setSelectedIds((p) => (e.target.checked ? [...p, o.id] : p.filter((x) => x !== o.id)))} className="accent-[#D4AF37]" />
                    <span>{o.orderNumber} · {o.customer}</span>
                  </label>
                  <span className="pdr-num font-semibold text-[#D4AF37]">{formatPrice(o.total)}</span>
                </div>
                <StageMiniTimeline steps={o.stageSteps} />
                <div className="flex flex-wrap gap-1.5">
                  <AdminStatusBadge label={o.paymentStatus} tone={payTone(o.paymentStatus)} />
                  <AdminStatusBadge label={o.orderStatus} tone={orderStatusTone(o.orderStatus)} />
                </div>
                <p className="text-[11.5px] text-[#B2A996]">Próx.: {o.nextAction}</p>
                <button type="button" onClick={() => onSelectOrder(o)} className={`w-full rounded-full border border-[#D4AF37]/50 py-1 text-[11.5px] text-[#D4AF37] ${FOCUS}`}>Ver detalle y timeline</button>
              </div>
            ))}
          </div>

          {/* Desktop (>= md): 13 columnas obligatorias + checkbox */}
          <div className={`${CARD} hidden overflow-x-auto md:block`}>
            <table className="w-full min-w-[1320px] text-left text-[11.5px]">
              <thead className="border-b border-[#2E2820] text-[10px] uppercase tracking-wider text-[#B2A996]">
                <tr>
                  <th className="px-2.5 py-2.5">Sel.</th>
                  <th className="px-2.5 py-2.5">Pedido</th>
                  <th className="px-2.5 py-2.5">Fecha</th>
                  <th className="px-2.5 py-2.5">Cliente</th>
                  <th className="px-2.5 py-2.5">Email</th>
                  <th className="px-2.5 py-2.5">Total</th>
                  <th className="px-2.5 py-2.5">Pagado</th>
                  <th className="px-2.5 py-2.5">Pago</th>
                  <th className="px-2.5 py-2.5">Estado</th>
                  <th className="px-2.5 py-2.5">Progreso etapas</th>
                  <th className="px-2.5 py-2.5">Próxima acción</th>
                  <th className="px-2.5 py-2.5">Retiro</th>
                  <th className="px-2.5 py-2.5">SLA</th>
                  <th className="px-2.5 py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E2820]">
                {filtered.map((o) => {
                  const rem = o.slaMinutesTotal - o.slaMinutesElapsed;
                  return (
                    <tr key={o.id} className="hover:bg-[#1C1915]">
                      <td className="px-2.5 py-2.5"><input type="checkbox" aria-label={`Seleccionar ${o.orderNumber}`} checked={selectedIds.includes(o.id)} onChange={(e) => setSelectedIds((p) => (e.target.checked ? [...p, o.id] : p.filter((x) => x !== o.id)))} className="accent-[#D4AF37]" /></td>
                      <td className="px-2.5 py-2.5 font-semibold text-[#FFFFFF]">{o.orderNumber}</td>
                      <td className="px-2.5 py-2.5 text-[#B2A996]">{o.createdAt}</td>
                      <td className="px-2.5 py-2.5 text-[#F5F1E6]">{o.customer}</td>
                      <td className="px-2.5 py-2.5 text-[#B2A996]">{o.email}</td>
                      <td className="pdr-num px-2.5 py-2.5 font-semibold text-[#FFFFFF]">{formatPrice(o.total)}</td>
                      <td className="pdr-num px-2.5 py-2.5 text-[#4ADE80]">{formatPrice(o.paidAmount)}</td>
                      <td className="px-2.5 py-2.5"><AdminStatusBadge label={o.paymentStatus} tone={payTone(o.paymentStatus)} /></td>
                      <td className="px-2.5 py-2.5"><AdminStatusBadge label={o.orderStatus} tone={orderStatusTone(o.orderStatus)} /></td>
                      <td className="px-2.5 py-2.5"><StageMiniTimeline steps={o.stageSteps} /></td>
                      <td className="px-2.5 py-2.5 text-[#D4AF37]">{o.nextAction}</td>
                      <td className="px-2.5 py-2.5 text-[#B2A996]">{o.pickupDate} · {o.pickupTime}</td>
                      <td className="pdr-num px-2.5 py-2.5">{rem >= 0 ? <span className="text-[#4ADE80]">{rem}m</span> : <span className="text-[#F87171]">Venc. {Math.abs(rem)}m</span>}</td>
                      <td className="px-2.5 py-2.5 text-right"><button type="button" onClick={() => onSelectOrder(o)} className={`rounded-full border border-[#D4AF37]/50 px-2.5 py-0.5 text-[11px] text-[#D4AF37] ${FOCUS}`}>Ver detalle</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#A8A29E]">
            <span>Arrastra una tarjeta entre columnas o usa <strong>Avanzar etapa →</strong> (requiere pago aprobado).</span>
          </div>

          {kanbanNotice && (
            <div
              role="status"
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs ${
                kanbanNotice.tone === "error"
                  ? "border-[#EF4444]/45 bg-[#EF4444]/10 text-[#F87171]"
                  : "border-[#22C55E]/40 bg-[#22C55E]/10 text-[#4ADE80]"
              }`}
            >
              <span>{kanbanNotice.text}</span>
              <button type="button" onClick={() => setKanbanNotice(null)} className="ml-3 text-[11px] underline">
                Cerrar
              </button>
            </div>
          )}

          <div className="flex gap-3.5 overflow-x-auto pb-3">
            {(["Pendiente de preparación", "En preparación", "Listo para retirar", "Entregado", "Cancelado"] as const).map((col) => {
              const colOrders = filtered.filter((o) => o.orderStatus === col);
              const nextMap: Partial<Record<OrderPipelineState, OrderPipelineState>> = {
                "Pendiente de preparación": "En preparación",
                "En preparación": "Listo para retirar",
              };
              const nextCol = nextMap[col];
              const isDropTarget = dragOverCol === col && dragOrderId !== null;
              return (
                <div
                  key={col}
                  data-kanban-col={col}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverCol !== col) setDragOverCol(col);
                  }}
                  onDragLeave={() => {
                    if (dragOverCol === col) setDragOverCol(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const droppedId = e.dataTransfer.getData("text/plain");
                    handleKanbanDrop(col, droppedId);
                  }}
                  className={`flex min-w-[268px] flex-1 flex-col rounded-xl border p-3 transition ${
                    isDropTarget ? "border-[#D4AF37] bg-[#D4AF37]/10" : "border-[#2E2820] bg-[#161616]"
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#2E2820] pb-2.5">
                    <AdminStatusBadge label={col} tone={orderStatusTone(col)} />
                    <span className="pdr-num rounded-full bg-[#0B0B0B] px-2 py-0.5 text-[11px] font-semibold text-[#F5F1E6]">
                      {colOrders.length}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {colOrders.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-[#2E2820] px-3 py-6 text-center text-[11px] text-[#78716C]">
                        Sin pedidos en esta etapa
                      </div>
                    ) : (
                      colOrders.map((o) => {
                        const canDrag = o.orderStatus !== "Entregado" && o.orderStatus !== "Cancelado";
                        return (
                          <div
                            key={o.id}
                            draggable={canDrag}
                            onDragStart={(e) => {
                              setDragOrderId(o.id);
                              e.dataTransfer.setData("text/plain", o.id);
                              e.dataTransfer.effectAllowed = "move";
                            }}
                            onDragEnd={() => {
                              setDragOrderId(null);
                              setDragOverCol(null);
                            }}
                            className={`overflow-hidden rounded-xl border bg-[#0B0B0B] p-3 space-y-2.5 transition ${
                              dragOrderId === o.id
                                ? "border-[#D4AF37] opacity-60"
                                : "border-[#2E2820] hover:border-[#A3835B]/65"
                            } ${canDrag ? "cursor-grab active:cursor-grabbing" : ""}`}
                          >
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() => onSelectOrder(o)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  onSelectOrder(o);
                                }
                              }}
                              className={`w-full text-left hover:opacity-95 ${FOCUS}`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#FFFFFF]">
                                <span className="flex items-center gap-1.5">
                                  {canDrag && <span aria-hidden className="text-[10px] text-[#78716C]">⋮⋮</span>}
                                  {o.orderNumber}
                                </span>
                                <span className="pdr-num text-[#D4AF37]">{formatPrice(o.total)}</span>
                              </div>
                              <p className="mt-1 truncate text-[11.5px] text-[#B2A996]">{o.customer} · {o.pickupTime}</p>
                              <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
                                <AdminStatusBadge label={o.paymentStatus} tone={payTone(o.paymentStatus)} />
                                <StageMiniTimeline steps={o.stageSteps} />
                              </div>
                            </div>
                            {nextCol && (
                              <button
                                type="button"
                                disabled={o.paymentStatus !== "Aprobado"}
                                title={o.paymentStatus !== "Aprobado" ? "Confirma el pago primero" : `Avanzar a ${nextCol}`}
                                onClick={() => {
                                  setOrders((prev) =>
                                    prev.map((x) =>
                                      x.id === o.id
                                        ? {
                                            ...x,
                                            orderStatus: nextCol,
                                            nextAction: nextCol === "Listo para retirar" ? `Validar código ${x.pickupCode}` : "Marcar Listo para retirar",
                                            timeline: [...x.timeline, { at: "Ahora", label: `Kanban → ${nextCol}`, actor: rolePreview }],
                                          }
                                        : x,
                                    ),
                                  );
                                  setKanbanNotice({ tone: "ok", text: `${o.orderNumber} avanzó a "${nextCol}".` });
                                }}
                                className={`w-full rounded-full border border-[#D4AF37]/50 px-3 py-1.5 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B0B0B] disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`}
                              >
                                {o.paymentStatus === "Aprobado" ? "Avanzar etapa →" : "Pago pendiente"}
                              </button>
                            )}
                            {col === "Listo para retirar" && (
                              <button
                                type="button"
                                onClick={() => onSelectOrder(o)}
                                className={`w-full rounded-full bg-[#D4AF37] px-3 py-1.5 text-[11px] font-semibold text-[#0B0B0B] hover:bg-[#E2C15A] ${FOCUS}`}
                              >
                                Validar código y entregar
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function Reyos2OrderDetailModal({
  order,
  onClose,
  onUpdateOrder,
  rolePreview,
}: {
  order: Reyos2Order;
  onClose: () => void;
  onUpdateOrder: (updated: Reyos2Order) => void;
  rolePreview: string;
}) {
  const [pickupCode, setPickupCode] = useState("");
  const [pickupError, setPickupError] = useState<string | null>(null);
  const [rollbackReason, setRollbackReason] = useState("");

  const subtotal = order.items.reduce((s, it) => s + it.qty * it.unitPrice, 0);
  const net = Math.round(subtotal / 1.19);
  const iva = subtotal - net;
  const totalUnits = order.items.reduce((s, it) => s + it.qty, 0);
  const canRollback = rolePreview === "Superadmin" || rolePreview === "Gerente";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-labelledby="r202-detail-title">
      <div className={`${CARD} max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 space-y-5 shadow-2xl`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#D4AF37]">Detalle de pedido · {order.orderNumber}</p>
            <h2 id="r202-detail-title" className="text-[18px] font-semibold text-[#FFFFFF]">{order.customer} · {order.email} · {order.phone}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar detalle" className={`rounded-full border border-[#2E2820] px-2.5 py-1 text-[12px] text-[#B2A996] ${FOCUS}`}>✕</button>
        </div>

        {/* Resumen estilo compra (como imagen adjunta) */}
        <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4 space-y-3">
          <p className="text-[13px] font-semibold text-[#FFFFFF]">Resumen de compra</p>
          <div className="divide-y divide-[#2E2820]">
            {order.items.map((it, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex items-center gap-3">
                  <Image src={it.photo} alt={it.name} width={44} height={44} className="h-11 w-11 rounded-lg object-cover border border-[#2E2820]" />
                  <div>
                    <p className="text-[13px] font-semibold text-[#FFFFFF]">{it.qty} × {it.name}</p>
                    {it.variant && <p className="text-[11.5px] text-[#B2A996]">{it.variant}</p>}
                  </div>
                </div>
                <div className="text-right">
                  <p className="pdr-num text-[13px] font-semibold text-[#FFFFFF]">{formatPrice(it.qty * it.unitPrice)}</p>
                  <p className="text-[10.5px] text-[#B2A996]">+ IVA</p>
                </div>
              </div>
            ))}
          </div>

          {order.couponCode && (
            <div className="flex items-center justify-between rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-2 text-[12px]">
              <span className="text-[#D4AF37]">Cupón aplicado: <strong>{order.couponCode}</strong></span>
              <span className="pdr-num font-semibold text-[#D4AF37]">-{formatPrice(order.discount)}</span>
            </div>
          )}

          <div className="space-y-1.5 border-t border-[#2E2820] pt-3 text-[12.5px]">
            <div className="flex justify-between text-[#B2A996]"><span>Neto</span><span className="pdr-num text-[#F5F1E6]">{formatPrice(net)}</span></div>
            <div className="flex justify-between text-[#B2A996]"><span>IVA (19%)</span><span className="pdr-num text-[#F5F1E6]">{formatPrice(iva)}</span></div>
            <div className="flex justify-between text-[#B2A996]"><span>Subtotal ({totalUnits} unid.)</span><span className="pdr-num text-[#F5F1E6]">{formatPrice(subtotal)}</span></div>
            <div className="flex justify-between text-[#B2A996]"><span>Total descuentos</span><span className="pdr-num text-[#F5F1E6]">{formatPrice(order.discount)}</span></div>
            <div className="flex justify-between text-[#B2A996]"><span>Retiro en tienda ({order.store})</span><span className="text-[#F5F1E6]">Sin costo</span></div>
            <div className="flex justify-between border-t border-[#2E2820] pt-2 text-[15px] font-semibold">
              <span className="text-[#FFFFFF]">Total</span>
              <span className="pdr-num text-[#D4AF37]">{formatPrice(order.total)}</span>
            </div>
            <div className="flex justify-between text-[12px] text-[#4ADE80]">
              <span>Importe pagado ({order.paymentMethod})</span>
              <span className="pdr-num font-semibold">{formatPrice(order.paidAmount)}</span>
            </div>
          </div>
        </div>

        {/* Línea de tiempo visual + SLA administrativo por etapa */}
        <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold text-[#FFFFFF]">Línea de tiempo de etapas y SLA</p>
            <StageMiniTimeline steps={order.stageSteps} />
          </div>
          <div className="space-y-2 text-[11.5px]">
            {order.stageSteps.map((s) => {
              const withinSla = s.elapsedMin <= s.slaTargetMin;
              return (
                <div key={s.stage} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-2">
                  <div className="flex items-center gap-2">
                    <AdminStatusBadge label={s.stage} tone={s.status === "done" ? "success" : s.status === "current" ? "process" : s.status === "cancelled" ? "error" : "warning"} />
                    <span className="text-[#B2A996]">{s.startedAt} → {s.endedAt} · {s.responsible}</span>
                  </div>
                  <span className={`pdr-num font-semibold ${withinSla ? "text-[#4ADE80]" : "text-[#F87171]"}`}>
                    {s.elapsedMin}m / {s.slaTargetMin}m ({withinSla ? "En plazo" : "Vencido"})
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Acciones: confirmar pago / avanzar etapa / entregar con código / retroceso protegido */}
        {order.paymentStatus !== "Aprobado" && order.paymentStatus !== "Reembolsado" && (
          <div className="flex items-center justify-between rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-[12px] text-[#FBBF24]">
            <span>Pago pendiente/verificación: confirma el pago para habilitar el avance a preparación.</span>
            <button
              type="button"
              onClick={() => onUpdateOrder({ ...order, paymentStatus: "Aprobado", manualVerificationStatus: "Verificado manualmente", paidAmount: order.total, nextAction: "Enviar a preparación", timeline: [...order.timeline, { at: "Ahora", label: "Pago aprobado manualmente", actor: rolePreview }] })}
              className={`rounded-full bg-[#D4AF37] px-3.5 py-1 font-semibold text-[#0B0B0B] ${FOCUS}`}
            >
              Aprobar pago
            </button>
          </div>
        )}

        {order.paymentStatus === "Aprobado" && (order.orderStatus === "Pendiente de preparación" || order.orderStatus === "En preparación") && (
          <div className="flex items-center justify-between rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-3 text-[12px]">
            <span className="text-[#F5F1E6]">Pago aprobado. Siguiente etapa operativa disponible:</span>
            <button
              type="button"
              onClick={() => {
                const nxt: OrderPipelineState = order.orderStatus === "Pendiente de preparación" ? "En preparación" : "Listo para retirar";
                onUpdateOrder({
                  ...order,
                  orderStatus: nxt,
                  nextAction: nxt === "Listo para retirar" ? `Validar código ${order.pickupCode}` : "Marcar Listo para retirar",
                  timeline: [...order.timeline, { at: "Ahora", label: `Avance → ${nxt}`, actor: rolePreview }],
                });
              }}
              className={`rounded-full bg-[#D4AF37] px-4 py-1.5 font-semibold text-[#0B0B0B] ${FOCUS}`}
            >
              {order.orderStatus === "Pendiente de preparación" ? "Pasar a En preparación →" : "Marcar Listo para retirar →"}
            </button>
          </div>
        )}

        {order.orderStatus === "Listo para retirar" && (
          <div className="rounded-lg border border-[#D4AF37]/40 bg-[#0B0B0B] p-3 space-y-2">
            <label htmlFor="r202-code" className="block text-[11.5px] text-[#D4AF37]">Validación código cliente en mesón (Demo: {order.pickupCode})</label>
            <div className="flex gap-2">
              <input id="r202-code" value={pickupCode} onChange={(e) => { setPickupCode(e.target.value); setPickupError(null); }} className={`flex-1 rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1 text-[12.5px] text-[#FFFFFF] ${FOCUS}`} />
              <button
                type="button"
                onClick={() => {
                  if (pickupCode.trim() !== order.pickupCode) {
                    setPickupError("Código incorrecto.");
                    return;
                  }
                  onUpdateOrder({ ...order, orderStatus: "Entregado", nextAction: "Completado", timeline: [...order.timeline, { at: "Ahora", label: `Entregado con código ${order.pickupCode}`, actor: rolePreview }] });
                }}
                className={`rounded-full bg-[#D4AF37] px-4 py-1 text-[12px] font-semibold text-[#0B0B0B] ${FOCUS}`}
              >
                Confirmar entrega
              </button>
            </div>
            {pickupError && <p className="text-[11.5px] text-[#F87171]">{pickupError}</p>}
          </div>
        )}

        {/* Retroceso protegido solo Admin / Gerente con comentario obligatorio */}
        <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3 space-y-2 text-[12px]">
          <p className="font-semibold text-[#B2A996]">Retroceso excepcional de estado (solo Superadmin / Gerente con motivo obligatorio)</p>
          <div className="flex gap-2">
            <input aria-label="Motivo de retroceso" disabled={!canRollback} placeholder={canRollback ? "Motivo obligatorio para retroceder estado..." : "Bloqueado para este rol"} value={rollbackReason} onChange={(e) => setRollbackReason(e.target.value)} className={`flex-1 rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1 text-[#FFFFFF] disabled:opacity-40 ${FOCUS}`} />
            <button
              type="button"
              disabled={!canRollback || !rollbackReason.trim() || order.orderStatus === "Pendiente de preparación"}
              onClick={() => {
                onUpdateOrder({ ...order, orderStatus: "En preparación", timeline: [...order.timeline, { at: "Ahora", label: `Retroceso autorizado: ${rollbackReason}`, actor: rolePreview }] });
                setRollbackReason("");
              }}
              className={`rounded-full border border-[#F87171]/50 px-3.5 py-1 text-[#F87171] disabled:opacity-40 ${FOCUS}`}
            >
              Retroceder estado
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface ComandaPrintConfig {
  comandaHeaderText: string;
  comandaFooterText: string;
  comandaShowPickupCode: boolean;
  comandaShowObservations: boolean;
  paperWidth: "80mm" | "58mm";
  defaultPrintCopies: number;
  autoPrintOnPaid: boolean;
}

export function Reyos2ComandasView({
  orders,
  setOrders,
  config,
  onChangeConfig,
}: {
  orders: Reyos2Order[];
  setOrders: React.Dispatch<React.SetStateAction<Reyos2Order[]>>;
  config?: ComandaPrintConfig;
  onChangeConfig?: (patch: Partial<ComandaPrintConfig>) => void;
}) {
  const [tab, setTab] = useState<string>("Todas");
  const [localCopies, setLocalCopies] = useState(config?.defaultPrintCopies ?? 1);
  const [localAuto, setLocalAuto] = useState(config?.autoPrintOnPaid ?? true);
  const [previewOrderId, setPreviewOrderId] = useState<string>(orders[0]?.id ?? "");
  const [reprintOrderId, setReprintOrderId] = useState<string | null>(null);
  const [reprintReason, setReprintReason] = useState("");

  const defaultCopies = config?.defaultPrintCopies ?? localCopies;
  const autoMode = config?.autoPrintOnPaid ?? localAuto;
  const headerText = config?.comandaHeaderText ?? "PAN DE REY · COMANDA DE MESÓN / OBRADOR";
  const footerText = config?.comandaFooterText ?? "Verificar código de retiro antes de entregar.";
  const showPickupCode = config?.comandaShowPickupCode ?? true;
  const showObservations = config?.comandaShowObservations ?? true;
  const paperWidth = config?.paperWidth ?? "80mm";
  const previewOrder = orders.find((o) => o.id === previewOrderId) ?? orders[0];

  const tabs = ["Todas", "Pendiente", "Enviado", "Confirmado técnicamente", "Error", "Estado desconocido", "Sin comanda emitida"];
  const filtered = orders.filter((o) => {
    if (tab === "Todas") return true;
    if (tab === "Sin comanda emitida") return o.printAttempts === 0;
    return o.printStatus === tab;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">02 · Operación · Prioridad 3</p>
          <h1 className="text-[1.5rem] font-semibold text-[#FFFFFF]">Comandas 80mm: Control Completo</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <label className="flex items-center gap-1.5 text-[#B2A996]">
            <span>Copias default:</span>
            <select value={defaultCopies} onChange={(e) => { const v = Number(e.target.value); setLocalCopies(v); onChangeConfig?.({ defaultPrintCopies: v }); }} className={`rounded-lg border border-[#2E2820] bg-[#161616] px-2 py-1 text-[#FFFFFF] ${FOCUS}`}>
              <option value={1}>1</option><option value={2}>2</option><option value={3}>3</option>
            </select>
          </label>
          <button type="button" onClick={() => { const next = !autoMode; setLocalAuto(next); onChangeConfig?.({ autoPrintOnPaid: next }); }} className={`rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[#D4AF37] ${FOCUS}`}>
            Modo: {autoMode ? "Automática al pagar" : "Manual"}
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-2 text-[12px] text-[#FBBF24]">
        Una impresión enviada al navegador figura como <strong>Enviado</strong>, nunca como <strong>Confirmado técnicamente</strong>. Reimpresión exige motivo obligatorio.
      </div>

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-full px-3 py-1 text-[11.5px] ${FOCUS} ${tab === t ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "border border-[#2E2820] text-[#B2A996]"}`}>{t}</button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className={`${CARD} space-y-2.5 p-4 lg:col-span-7`}>
          {filtered.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3 text-[12px]">
              <div>
                <p className="font-semibold text-[#FFFFFF]">{o.orderNumber} · {o.customer} · {o.printerName}</p>
                <p className="text-[#B2A996]">Estado: <strong className="text-[#F5F1E6]">{o.orderStatus}</strong> · Copias impresas: {o.printCopiesDone}/{o.printRequired} · Intentos: {o.printAttempts}</p>
                {o.reprintReason && <p className="text-[11px] text-[#D4AF37]">Motivo: {o.reprintReason}</p>}
              </div>
              <div className="flex items-center gap-2">
                <AdminStatusBadge label={o.printStatus} tone={printTone(o.printStatus)} />
                <button type="button" onClick={() => setPreviewOrderId(o.id)} className={`rounded-full border border-[#2E2820] px-2.5 py-1 text-[11px] text-[#F5F1E6] ${FOCUS}`}>
                  Ver ticket
                </button>
                <button type="button" onClick={() => setReprintOrderId(o.id)} className={`rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[11px] text-[#D4AF37] ${FOCUS}`}>
                  {o.printAttempts === 0 ? "Enviar 80mm" : "Reimprimir"}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className={`${CARD} p-4 lg:col-span-5 space-y-4`}>
          <div className="space-y-2.5 border-b border-[#2E2820] pb-3 text-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">Configurar textos y contenido de comanda</p>
            <div>
              <label className="text-[#B2A996]">Encabezado</label>
              <input value={headerText} onChange={(e) => onChangeConfig?.({ comandaHeaderText: e.target.value })} className="mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF]" />
            </div>
            <div>
              <label className="text-[#B2A996]">Pie de comanda</label>
              <input value={footerText} onChange={(e) => onChangeConfig?.({ comandaFooterText: e.target.value })} className="mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF]" />
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <label className="flex items-center gap-1.5 text-[#F5F1E6]">
                <input type="checkbox" checked={showPickupCode} onChange={(e) => onChangeConfig?.({ comandaShowPickupCode: e.target.checked })} className="accent-[#D4AF37]" />
                <span>Incluir código de retiro</span>
              </label>
              <label className="flex items-center gap-1.5 text-[#F5F1E6]">
                <input type="checkbox" checked={showObservations} onChange={(e) => onChangeConfig?.({ comandaShowObservations: e.target.checked })} className="accent-[#D4AF37]" />
                <span>Incluir observaciones</span>
              </label>
              <select aria-label="Ancho comanda" value={paperWidth} onChange={(e) => onChangeConfig?.({ paperWidth: e.target.value as "80mm" | "58mm" })} className="rounded border border-[#2E2820] bg-[#0B0B0B] px-2 py-0.5 text-[#FFFFFF]">
                <option value="80mm">80 mm</option>
                <option value="58mm">58 mm</option>
              </select>
            </div>
          </div>

          {previewOrder && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#B2A996]">Vista previa térmica {paperWidth} ({defaultCopies} copia/s)</p>
              <div className={`mx-auto mt-2.5 rounded-md bg-[#F5F1E6] p-3.5 font-mono text-[11.5px] text-[#0B0B0B] ${paperWidth === "58mm" ? "max-w-[215px]" : "max-w-[290px]"}`}>
                <p className="text-center font-bold">{headerText}</p>
                <p className="text-center text-[10.5px]">{previewOrder.store}</p>
                <hr className="my-2 border-dashed border-[#0B0B0B]" />
                <p className="font-bold">PEDIDO: {previewOrder.orderNumber}</p>
                <p>Estado: {previewOrder.orderStatus}</p>
                <p>Cliente: {previewOrder.customer}</p>
                <p>Retiro: {previewOrder.pickupDate} · {previewOrder.pickupTime}</p>
                {showPickupCode && <p className="font-bold">CÓDIGO RETIRO: {previewOrder.pickupCode}</p>}
                <hr className="my-2 border-dashed border-[#0B0B0B]" />
                {previewOrder.items.map((it, i) => (
                  <div key={i} className="flex justify-between"><span>{it.qty}x {it.name} {it.variant ? `(${it.variant})` : ""}</span><span>{formatPrice(it.qty * it.unitPrice)}</span></div>
                ))}
                {showObservations && (
                  <>
                    <hr className="my-2 border-dashed border-[#0B0B0B]" />
                    <p className="text-[10.5px]">OBS: {previewOrder.reprintReason || previewOrder.nextAction}</p>
                  </>
                )}
                <hr className="my-2 border-dashed border-[#0B0B0B]" />
                <p className="text-center text-[10px]">{footerText}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {reprintOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true">
          <div className={`${CARD} w-full max-w-md space-y-3 p-5`}>
            <h2 className="text-[16px] font-semibold text-[#FFFFFF]">Confirmar impresión / reimpresión 80mm</h2>
            <input aria-label="Motivo de impresión o reimpresión" placeholder="Motivo obligatorio..." value={reprintReason} onChange={(e) => setReprintReason(e.target.value)} className={`w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[13px] text-[#FFFFFF] ${FOCUS}`} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReprintOrderId(null)} className={`rounded-full border border-[#2E2820] px-4 py-1 text-[12px] text-[#F5F1E6] ${FOCUS}`}>Cancelar</button>
              <button
                type="button"
                disabled={!reprintReason.trim()}
                onClick={() => {
                  setOrders((prev) =>
                    prev.map((o) =>
                      o.id === reprintOrderId
                        ? { ...o, printStatus: "Enviado", printAttempts: o.printAttempts + 1, printCopiesDone: o.printCopiesDone + defaultCopies, lastPrintAt: "Ahora", lastPrintUser: "Operador", reprintReason }
                        : o,
                    ),
                  );
                  setReprintReason("");
                  setReprintOrderId(null);
                }}
                className={`rounded-full bg-[#D4AF37] px-4 py-1 text-[12px] font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
              >
                Enviar a impresora
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
