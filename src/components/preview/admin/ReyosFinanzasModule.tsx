"use client";

import { useMemo, useState } from "react";
import { AdminStatusBadge, type SemanticTone } from "@/components/preview/admin/AdminStatusBadge";
import { formatPrice } from "@/lib/preview/demo-data";
import type { DailyClosureRecord, DailyClosureStatus, Reyos2Order } from "@/lib/preview/reyos2-demo-data";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";
const CARD = "rounded-xl border border-[#2E2820] bg-[#161616]";

type FinGranularity = "day" | "week" | "month" | "quarter" | "year";

type SeriesPoint = {
  label: string;
  webSales: number;
  storeSales: number;
  refunds: number;
  cancellations: number;
  ordersCount: number;
};

const FINANCE_EVOLUTION: Record<FinGranularity, SeriesPoint[]> = {
  day: [
    { label: "05 dic", webSales: 132000, storeSales: 38000, refunds: 0, cancellations: 4500, ordersCount: 14 },
    { label: "06 dic", webSales: 148000, storeSales: 41000, refunds: 2990, cancellations: 0, ordersCount: 16 },
    { label: "07 dic", webSales: 159000, storeSales: 46000, refunds: 0, cancellations: 5980, ordersCount: 17 },
    { label: "08 dic", webSales: 163500, storeSales: 48900, refunds: 0, cancellations: 4500, ordersCount: 15 },
    { label: "09 dic", webSales: 171000, storeSales: 39500, refunds: 4500, cancellations: 0, ordersCount: 18 },
    { label: "10 dic", webSales: 176030, storeSales: 21490, refunds: 5980, cancellations: 8970, ordersCount: 12 },
  ],
  week: [
    { label: "Sem 46", webSales: 760000, storeSales: 210000, refunds: 12000, cancellations: 18000, ordersCount: 74 },
    { label: "Sem 47", webSales: 840000, storeSales: 235000, refunds: 8970, cancellations: 14500, ordersCount: 82 },
    { label: "Sem 48", webSales: 910000, storeSales: 260000, refunds: 15000, cancellations: 22000, ordersCount: 89 },
    { label: "Sem 49", webSales: 1020000, storeSales: 270400, refunds: 18000, cancellations: 19500, ordersCount: 96 },
    { label: "Sem 50", webSales: 949530, storeSales: 234890, refunds: 13470, cancellations: 23950, ordersCount: 92 },
  ],
  month: [
    { label: "Jul", webSales: 2180000, storeSales: 720000, refunds: 45000, cancellations: 62000, ordersCount: 220 },
    { label: "Ago", webSales: 2490000, storeSales: 790000, refunds: 52000, cancellations: 58000, ordersCount: 248 },
    { label: "Sep", webSales: 2890000, storeSales: 880000, refunds: 61000, cancellations: 74000, ordersCount: 285 },
    { label: "Oct", webSales: 3250000, storeSales: 940000, refunds: 72000, cancellations: 81000, ordersCount: 318 },
    { label: "Nov", webSales: 3980000, storeSales: 1120000, refunds: 89000, cancellations: 95000, ordersCount: 376 },
    { label: "Dic (parcial)", webSales: 4410000, storeSales: 1210000, refunds: 94000, cancellations: 102000, ordersCount: 412 },
  ],
  quarter: [
    { label: "Q1 2026", webSales: 5820000, storeSales: 1980000, refunds: 140000, cancellations: 190000, ordersCount: 610 },
    { label: "Q2 2026", webSales: 6740000, storeSales: 2150000, refunds: 162000, cancellations: 210000, ordersCount: 695 },
    { label: "Q3 2026", webSales: 7560000, storeSales: 2390000, refunds: 158000, cancellations: 194000, ordersCount: 753 },
    { label: "Q4 2026", webSales: 11640000, storeSales: 3270000, refunds: 255000, cancellations: 278000, ordersCount: 1106 },
  ],
  year: [
    { label: "2024", webSales: 18400000, storeSales: 7200000, refunds: 480000, cancellations: 620000, ordersCount: 2140 },
    { label: "2025", webSales: 24900000, storeSales: 8400000, refunds: 590000, cancellations: 710000, ordersCount: 2680 },
    { label: "2026 (YTD)", webSales: 31760000, storeSales: 9790000, refunds: 715000, cancellations: 872000, ordersCount: 3164 },
  ],
};

function closureTone(status: DailyClosureStatus): SemanticTone {
  if (status === "Cierre Total (Inmutable)" || status === "Confirmado (Inmutable)") return "success";
  if (status === "Cierre Parcial") return "process";
  return "warning";
}

function isFinalClosed(status: DailyClosureStatus): boolean {
  return status === "Cierre Total (Inmutable)" || status === "Confirmado (Inmutable)";
}

export function ReyosFinanzasModule({
  mode,
  orders,
  closures,
  setClosures,
  rolePreview,
  canEdit,
  logAudit,
}: {
  mode: "finanzas" | "cierre_diario";
  orders: Reyos2Order[];
  closures: DailyClosureRecord[];
  setClosures: React.Dispatch<React.SetStateAction<DailyClosureRecord[]>>;
  rolePreview: string;
  canEdit: boolean;
  logAudit: (module: string, action: string, prev: string, next: string, reason?: string) => void;
}) {
  // Estado Análisis de Ventas
  const [granularity, setGranularity] = useState<FinGranularity>("day");
  const [dateFilterMode, setDateFilterMode] = useState<"hoy" | "mes" | "rango">("mes");
  const [fromDate, setFromDate] = useState("2026-12-01");
  const [toDate, setToDate] = useState("2026-12-10");
  const [channelFilter, setChannelFilter] = useState<"todos" | "web" | "local">("todos");
  const [exportNotice, setExportNotice] = useState("");

  // Estado Venta Diaria y Cierre del Día
  const [selectedClosureId, setSelectedClosureId] = useState<string>(closures[1]?.id ?? closures[0]?.id ?? "");
  const [posDeclaredInput, setPosDeclaredInput] = useState<string>(String(closures[1]?.posManualDeclared ?? 21490));
  const [closureObs, setClosureObs] = useState("");
  const [adjReason, setAdjReason] = useState("");
  const [adjAmount, setAdjAmount] = useState("-500");
  const [ticketModalClosure, setTicketModalClosure] = useState<DailyClosureRecord | null>(null);
  const [ticketPrintNote, setTicketPrintNote] = useState("");

  // Cálculos en vivo desde orders para Análisis de Ventas
  const liveOrdersSummary = useMemo(() => {
    const valid = orders.filter((o) => o.orderStatus !== "Cancelado");
    const webOrders = valid.filter((o) => o.paymentMethod === "Mercado Pago");
    const storeOrders = valid.filter((o) => o.paymentMethod !== "Mercado Pago");
    const cancelledOrders = orders.filter((o) => o.orderStatus === "Cancelado");
    const refundedOrders = orders.filter((o) => o.refundStatus !== "Sin devolución");

    const grossSales = valid.reduce((s, o) => s + o.total + o.discount, 0);
    const discounts = valid.reduce((s, o) => s + o.discount, 0);
    const webSales = webOrders.reduce((s, o) => s + o.total, 0);
    const storeSales = storeOrders.reduce((s, o) => s + o.total, 0);
    const refundsAmount = refundedOrders.reduce((s, o) => s + o.total, 0);
    const cancelledAmount = cancelledOrders.reduce((s, o) => s + o.total, 0);
    const netSales = Math.max(0, webSales + storeSales - refundsAmount);
    const mpEstimated = Math.round(webSales * 0.966);

    return {
      grossSales,
      discounts,
      netSales,
      webSales,
      webCount: webOrders.length,
      storeSales,
      storeCount: storeOrders.length,
      refundsAmount,
      refundsCount: refundedOrders.length,
      cancelledAmount,
      cancelledCount: cancelledOrders.length,
      mpEstimated,
      validCount: valid.length,
    };
  }, [orders]);

  // Serie de evolución filtrada por granularidad, rango y canal
  const evolutionSeries = useMemo(() => {
    let base = FINANCE_EVOLUTION[granularity];
    if (dateFilterMode === "hoy" && granularity === "day") {
      base = base.slice(-1);
    }
    return base.map((pt) => {
      const web = channelFilter === "local" ? 0 : pt.webSales;
      const store = channelFilter === "web" ? 0 : pt.storeSales;
      return {
        ...pt,
        webSales: web,
        storeSales: store,
        totalSales: web + store,
      };
    });
  }, [granularity, dateFilterMode, channelFilter]);

  const seriesTotals = useMemo(() => {
    const webSales = evolutionSeries.reduce((s, x) => s + x.webSales, 0);
    const storeSales = evolutionSeries.reduce((s, x) => s + x.storeSales, 0);
    const refunds = evolutionSeries.reduce((s, x) => s + x.refunds, 0);
    const cancellations = evolutionSeries.reduce((s, x) => s + x.cancellations, 0);
    const ordersCount = evolutionSeries.reduce((s, x) => s + x.ordersCount, 0);
    const totalNet = Math.max(0, webSales + storeSales - refunds);
    const maxBar = Math.max(1, ...evolutionSeries.map((x) => x.totalSales));
    return { webSales, storeSales, refunds, cancellations, ordersCount, totalNet, maxBar };
  }, [evolutionSeries]);

  const filteredOrdersTable = useMemo(() => {
    return orders.filter((o) => {
      if (channelFilter === "web" && o.paymentMethod !== "Mercado Pago") return false;
      if (channelFilter === "local" && o.paymentMethod === "Mercado Pago") return false;
      return true;
    });
  }, [orders, channelFilter]);

  const handleExportReport = (reportKind: FinGranularity) => {
    const rows = FINANCE_EVOLUTION[reportKind];
    const header = "Periodo,Pagado_Web_MP,Pedido_Local_Sucursal,Devoluciones,Cancelaciones,Pedidos,Venta_Neta";
    const body = rows.map(
      (r) =>
        `${r.label},${r.webSales},${r.storeSales},${r.refunds},${r.cancellations},${r.ordersCount},${r.webSales + r.storeSales - r.refunds}`
    );
    const csv = [header, ...body].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reporte_ventas_${reportKind}_panderey_demo.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExportNotice(`Reporte ${reportKind.toUpperCase()} descargado (demo CSV/Excel).`);
    logAudit("Finanzas", "Exportó reporte de ventas", reportKind, `reporte_ventas_${reportKind}_panderey_demo.csv`);
  };

  // ============================================================================
  // VISTA 1: ANÁLISIS DE VENTAS Y REPORTES
  // ============================================================================
  if (mode === "finanzas") {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">06 · Finanzas · Gerencia</p>
            <h1 className="font-[family-name:var(--font-instrument-serif)] text-3xl text-[#F5F1E6]">Análisis de Ventas y Reportes</h1>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleExportReport(granularity)}
              className={`rounded-full bg-[#D4AF37] px-4 py-1.5 font-semibold text-[#0B0B0B] ${FOCUS}`}
            >
              ↓ Exportar reporte ({granularity === "day" ? "Diario" : granularity === "week" ? "Semanal" : granularity === "month" ? "Mensual" : granularity === "quarter" ? "Trimestral" : "Anual"})
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-200">
            {exportNotice}
          </div>
        )}

        {/* Barra de Filtros */}
        <div className={`${CARD} flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs`}>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-[#D4AF37]/40 bg-[#0B0B0B] p-0.5">
              {(
                [
                  { id: "day", label: "Por día" },
                  { id: "week", label: "Por semana" },
                  { id: "month", label: "Por mes" },
                  { id: "quarter", label: "Trimestre" },
                  { id: "year", label: "Año" },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGranularity(g.id)}
                  className={`rounded-md px-2.5 py-1 font-medium ${FOCUS} ${
                    granularity === g.id ? "bg-[#D4AF37] text-[#0B0B0B]" : "text-[#A8A29E] hover:text-[#FFFFFF]"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filtrar período ventas"
              value={dateFilterMode}
              onChange={(e) => setDateFilterMode(e.target.value as "hoy" | "mes" | "rango")}
              className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}
            >
              <option value="hoy">Solo Hoy</option>
              <option value="mes">Período completo</option>
              <option value="rango">Rango personalizado</option>
            </select>

            {dateFilterMode === "rango" && (
              <div className="flex items-center gap-1.5">
                <input type="date" aria-label="Desde fecha" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2 py-1 text-[#FFFFFF] ${FOCUS}`} />
                <span className="text-[#A8A29E]">→</span>
                <input type="date" aria-label="Hasta fecha" value={toDate} onChange={(e) => setToDate(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2 py-1 text-[#FFFFFF] ${FOCUS}`} />
              </div>
            )}
          </div>

          <select
            aria-label="Filtrar canal de pago"
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value as "todos" | "web" | "local")}
            className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}
          >
            <option value="todos">Canal: Todos (Web + Local)</option>
            <option value="web">Pagadas por Web (Mercado Pago)</option>
            <option value="local">Pedidas para pagar en Local</option>
          </select>
        </div>

        {/* 6 KPIs Financieros */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6 text-xs">
          <div className={`${CARD} p-3.5`}>
            <p className="text-[10px] uppercase text-[#A8A29E]">Venta Neta (Período)</p>
            <p className="mt-1 text-lg font-semibold text-[#D4AF37] tabular-nums">{formatPrice(seriesTotals.totalNet)}</p>
            <p className="text-[10px] text-[#A8A29E]">{seriesTotals.ordersCount} pedidos</p>
          </div>
          <div className={`${CARD} p-3.5`}>
            <p className="text-[10px] uppercase text-[#A8A29E]">Pagado Web (MP)</p>
            <p className="mt-1 text-lg font-semibold text-[#4ADE80] tabular-nums">{formatPrice(seriesTotals.webSales)}</p>
            <p className="text-[10px] text-[#A8A29E]">Hoy vivo: {liveOrdersSummary.webCount} ped.</p>
          </div>
          <div className={`${CARD} p-3.5`}>
            <p className="text-[10px] uppercase text-[#A8A29E]">Pago en Local</p>
            <p className="mt-1 text-lg font-semibold text-[#FFFFFF] tabular-nums">{formatPrice(seriesTotals.storeSales)}</p>
            <p className="text-[10px] text-[#A8A29E]">Hoy vivo: {liveOrdersSummary.storeCount} ped.</p>
          </div>
          <div className={`${CARD} p-3.5`}>
            <p className="text-[10px] uppercase text-[#A8A29E]">Devoluciones</p>
            <p className="mt-1 text-lg font-semibold text-amber-300 tabular-nums">{formatPrice(seriesTotals.refunds)}</p>
            <p className="text-[10px] text-[#A8A29E]">Hoy vivo: {liveOrdersSummary.refundsCount} caso(s)</p>
          </div>
          <div className={`${CARD} p-3.5`}>
            <p className="text-[10px] uppercase text-[#A8A29E]">Cancelaciones</p>
            <p className="mt-1 text-lg font-semibold text-rose-300 tabular-nums">{formatPrice(seriesTotals.cancellations)}</p>
            <p className="text-[10px] text-[#A8A29E]">Hoy vivo: {liveOrdersSummary.cancelledCount} ped.</p>
          </div>
          <div className={`${CARD} p-3.5`}>
            <p className="text-[10px] uppercase text-[#A8A29E]">Liquidación Est. MP</p>
            <p className="mt-1 text-lg font-semibold text-[#D4AF37] tabular-nums">{formatPrice(Math.round(seriesTotals.webSales * 0.966))}</p>
            <p className="text-[10px] text-[#A8A29E]">Neto tras comisión est.</p>
          </div>
        </div>

        {/* Gráfico de Evolución Comercial (Web vs Local) + Reportes Descargables */}
        <div className="grid gap-4 lg:grid-cols-12 text-xs">
          <div className={`${CARD} min-w-0 p-4 lg:col-span-8 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                  Evolución de Ventas ({granularity === "day" ? "Diaria" : granularity === "week" ? "Semanal" : granularity === "month" ? "Mensual" : granularity === "quarter" ? "Trimestral" : "Anual"})
                </p>
                <p className="text-[#A8A29E]">Verde = Pagadas por Web (Mercado Pago) · Dorado = Pago en Local / Sucursal</p>
              </div>
            </div>

            <div className="grid gap-2 pt-2 items-end h-44" style={{ gridTemplateColumns: `repeat(${evolutionSeries.length}, minmax(0, 1fr))` }}>
              {evolutionSeries.map((pt) => {
                const hPct = Math.max(10, Math.round((pt.totalSales / seriesTotals.maxBar) * 100));
                const webPct = pt.totalSales > 0 ? Math.round((pt.webSales / pt.totalSales) * 100) : 0;
                return (
                  <div key={pt.label} className="flex flex-col items-center gap-1 h-full justify-end">
                    <span className="text-[10px] font-semibold text-[#D4AF37] tabular-nums">
                      ${Math.round(pt.totalSales / 1000)}k
                    </span>
                    <div className="w-full max-w-[44px] rounded-t overflow-hidden flex flex-col justify-end bg-[#1F1C18]" style={{ height: `${hPct}%` }}>
                      <div className="w-full bg-[#D4AF37]" style={{ height: `${100 - webPct}%` }} />
                      <div className="w-full bg-[#4ADE80]" style={{ height: `${webPct}%` }} />
                    </div>
                    <span className="text-[10px] text-[#A8A29E] text-center">{pt.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Centro de Descarga rápida por período */}
          <div className={`${CARD} min-w-0 p-4 lg:col-span-4 space-y-2.5`}>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">Reportes de Gerencia (CSV / Excel)</p>
            <p className="text-[#A8A29E]">Descarga el detalle de ventas Web vs. Local, devoluciones y cancelaciones.</p>
            <div className="grid gap-2 pt-1">
              {(
                [
                  { id: "day", label: "Reporte por Día" },
                  { id: "week", label: "Reporte Semanal" },
                  { id: "month", label: "Reporte Mensual" },
                  { id: "quarter", label: "Reporte Trimestral" },
                  { id: "year", label: "Reporte Anual" },
                ] as const
              ).map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => handleExportReport(rep.id)}
                  className={`flex items-center justify-between rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-left text-[#F5F1E6] hover:border-[#D4AF37]/60 ${FOCUS}`}
                >
                  <span>{rep.label}</span>
                  <span className="text-[#D4AF37] font-semibold">↓ CSV</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Detalle de Pedidos Financieros en vivo */}
        <div className={`${CARD} overflow-x-auto text-xs`}>
          <div className="border-b border-[#2E2820] px-4 py-3">
            <p className="font-semibold text-[#FFFFFF]">Detalle de Transacciones (Hoy en vivo · {filteredOrdersTable.length} pedidos)</p>
          </div>
          <table className="w-full text-left">
            <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
              <tr>
                <th className="px-3 py-2.5">Pedido</th>
                <th className="px-3 py-2.5">Cliente</th>
                <th className="px-3 py-2.5">Canal de pago</th>
                <th className="px-3 py-2.5">Estado pago</th>
                <th className="px-3 py-2.5">Devolución / Cancel.</th>
                <th className="px-3 py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2820]">
              {filteredOrdersTable.map((o) => (
                <tr key={o.id} className="hover:bg-[#1C1915]">
                  <td className="px-3 py-2.5 font-semibold text-[#D4AF37]">{o.orderNumber} <span className="block text-[10px] font-normal text-[#A8A29E]">{o.createdAt}</span></td>
                  <td className="px-3 py-2.5 text-[#FFFFFF]">{o.customer}</td>
                  <td className="px-3 py-2.5">
                    <AdminStatusBadge label={o.paymentMethod === "Mercado Pago" ? "Web (Mercado Pago)" : "Local / Sucursal"} tone={o.paymentMethod === "Mercado Pago" ? "success" : "gold"} />
                  </td>
                  <td className="px-3 py-2.5">{o.paymentStatus}</td>
                  <td className="px-3 py-2.5 text-[#A8A29E]">
                    {o.orderStatus === "Cancelado" ? "Cancelado" : o.refundStatus !== "Sin devolución" ? o.refundStatus : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-[#FFFFFF] tabular-nums">{formatPrice(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ============================================================================
  // VISTA 2: VENTA DIARIA Y CIERRE DEL DÍA (PARCIAL / TOTAL + COMANDERA 80MM)
  // ============================================================================
  const activeClosure = closures.find((c) => c.id === selectedClosureId) ?? closures[closures.length - 1] ?? closures[0];
  const activeIsTotalClosed = activeClosure ? isFinalClosed(activeClosure.status) : false;
  const posNum = Number(posDeclaredInput) || 0;
  const posDiff = posNum - (activeClosure?.collectedStore ?? 0);
  const pendingPayOrdersCount = orders.filter((o) => o.paymentStatus === "Pendiente de pago" || o.paymentStatus === "En verificación").length;

  const handlePerformClosure = (kind: "partial" | "total") => {
    if (!activeClosure || activeIsTotalClosed) return;
    const nextStatus: DailyClosureStatus = kind === "partial" ? "Cierre Parcial" : "Cierre Total (Inmutable)";
    const nowLabel = kind === "partial" ? "Hoy · Corte parcial" : "Hoy · Cierre definitivo";
    setClosures((prev) =>
      prev.map((c) =>
        c.id === activeClosure.id
          ? {
              ...c,
              status: nextStatus,
              posManualDeclared: posNum,
              confirmedBy: rolePreview,
              closedAt: nowLabel,
              partialCount: (c.partialCount ?? 0) + (kind === "partial" ? 1 : 0),
            }
          : c
      )
    );
    logAudit(
      "Cierre Diario",
      kind === "partial" ? "Registró cierre parcial" : "Confirmó cierre total",
      `${activeClosure.id}: ${activeClosure.status}`,
      `${nextStatus} · POS declarado ${formatPrice(posNum)}`,
      closureObs.trim() || "Cierre operativo de jornada"
    );
    setClosureObs("");
  };

  return (
    <div className="space-y-5">
      {/* Header + Selector de Jornada */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">06 · Finanzas · Operación Diaria</p>
          <h1 className="font-[family-name:var(--font-instrument-serif)] text-3xl text-[#F5F1E6]">Venta Diaria y Cierre del Día</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Seleccionar jornada cierre"
            value={activeClosure?.id ?? ""}
            onChange={(e) => {
              const found = closures.find((c) => c.id === e.target.value);
              setSelectedClosureId(e.target.value);
              setPosDeclaredInput(String(found?.posManualDeclared ?? found?.collectedStore ?? 0));
            }}
            className={`rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}
          >
            {closures.map((c) => (
              <option key={c.id} value={c.id}>
                {c.date} — {c.status}
              </option>
            ))}
          </select>
          {activeClosure && (
            <button
              type="button"
              onClick={() => {
                setTicketPrintNote("");
                setTicketModalClosure(activeClosure);
              }}
              className={`rounded-full border border-[#D4AF37]/60 px-4 py-1.5 font-semibold text-[#D4AF37] ${FOCUS}`}
            >
              Imprimir Cierre 80mm
            </button>
          )}
        </div>
      </div>

      {/* Validación en vivo del estado del Cierre del Día */}
      {activeClosure && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-xs ${
            activeIsTotalClosed
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              : activeClosure.status === "Cierre Parcial"
                ? "border-[#D4AF37]/50 bg-[#D4AF37]/10 text-[#F5F1E6]"
                : "border-amber-500/45 bg-amber-500/10 text-amber-200"
          }`}
        >
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <AdminStatusBadge label={activeClosure.status} tone={closureTone(activeClosure.status)} />
              <span className="font-semibold text-[#FFFFFF]">{activeClosure.id} · {activeClosure.date}</span>
            </div>
            <p>
              {activeIsTotalClosed
                ? `Cierre total realizado por ${activeClosure.confirmedBy} (${activeClosure.closedAt ?? "Cerrado"}). Bloqueado contra edición; solo admite ajustes auditados.`
                : activeClosure.status === "Cierre Parcial"
                  ? `Cierre parcial realizado (${activeClosure.partialCount ?? 1} corte/s por ${activeClosure.confirmedBy}). La jornada sigue abierta hasta confirmar el Cierre Total.`
                  : "Cierre aún NO realizado para esta fecha. Valida los montos Web vs. Local y ejecuta Cierre Parcial o Cierre Total."}
            </p>
          </div>
          {!activeIsTotalClosed && pendingPayOrdersCount > 0 && (
            <span className="rounded-full border border-amber-400/50 bg-[#0B0B0B] px-3 py-1 text-[11px] text-amber-300">
              Atención: {pendingPayOrdersCount} pedido(s) por confirmar pago
            </span>
          )}
        </div>
      )}

      {/* Desglose Financiero de la Jornada + Cuadre Manual POS vs Web */}
      {activeClosure && (
        <div className="grid gap-4 lg:grid-cols-12 text-xs">
          <div className={`${CARD} min-w-0 p-4 lg:col-span-7 space-y-3`}>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">Resumen de Venta Diaria ({activeClosure.store})</p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
                <p className="text-[10px] uppercase text-[#A8A29E]">Total Venta Día</p>
                <p className="mt-1 text-lg font-semibold text-[#D4AF37] tabular-nums">{formatPrice(activeClosure.commercialSales)}</p>
              </div>
              <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
                <p className="text-[10px] uppercase text-[#A8A29E]">Pagado Web (MP)</p>
                <p className="mt-1 text-lg font-semibold text-[#4ADE80] tabular-nums">{formatPrice(activeClosure.collectedMp)}</p>
                <p className="text-[10px] text-[#A8A29E]">{activeClosure.webOrdersCount ?? liveOrdersSummary.webCount} pedidos</p>
              </div>
              <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
                <p className="text-[10px] uppercase text-[#A8A29E]">Pedido en Local</p>
                <p className="mt-1 text-lg font-semibold text-[#FFFFFF] tabular-nums">{formatPrice(activeClosure.collectedStore)}</p>
                <p className="text-[10px] text-[#A8A29E]">{activeClosure.storeOrdersCount ?? liveOrdersSummary.storeCount} pedidos</p>
              </div>
              <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
                <p className="text-[10px] uppercase text-[#A8A29E]">Devoluciones</p>
                <p className="mt-1 text-base font-semibold text-amber-300 tabular-nums">{formatPrice(activeClosure.refunds)}</p>
              </div>
              <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
                <p className="text-[10px] uppercase text-[#A8A29E]">Cancelaciones</p>
                <p className="mt-1 text-base font-semibold text-rose-300 tabular-nums">{formatPrice(activeClosure.cancelledAmount ?? 0)}</p>
                <p className="text-[10px] text-[#A8A29E]">{activeClosure.cancelledCount ?? 0} pedido(s)</p>
              </div>
              <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
                <p className="text-[10px] uppercase text-[#A8A29E]">Liquidación MP Est.</p>
                <p className="mt-1 text-base font-semibold text-[#D4AF37] tabular-nums">{formatPrice(activeClosure.mpSettlementEstimated)}</p>
              </div>
            </div>
          </div>

          {/* Panel de Arqueo Manual (POS independiente) y Botones Cierre Parcial / Total */}
          <div className={`${CARD} min-w-0 p-4 lg:col-span-5 space-y-3`}>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">Cuadre de Caja Física (POS) y Cierre</p>
            <div>
              <label className="text-[#A8A29E]">Monto contado en Caja / POS Local (CLP)</label>
              <input
                type="number"
                aria-label="Monto contado caja local"
                disabled={activeIsTotalClosed || !canEdit}
                value={posDeclaredInput}
                onChange={(e) => setPosDeclaredInput(e.target.value)}
                className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] disabled:opacity-50 ${FOCUS}`}
              />
              <p className={`mt-1 text-[11px] ${posDiff === 0 ? "text-[#4ADE80]" : "text-amber-300"}`}>
                Diferencia vs. cobro local Web: {posDiff === 0 ? "$0 (Cuadre exacto)" : formatPrice(posDiff)}
              </p>
            </div>

            {!activeIsTotalClosed ? (
              <>
                <input
                  aria-label="Observación de cierre"
                  placeholder="Observación / turno (opcional)..."
                  value={closureObs}
                  onChange={(e) => setClosureObs(e.target.value)}
                  className={`w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => handlePerformClosure("partial")}
                    className={`flex-1 rounded-full border border-[#D4AF37]/60 px-3.5 py-2 font-semibold text-[#D4AF37] disabled:opacity-40 ${FOCUS}`}
                  >
                    Registrar Cierre Parcial
                  </button>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => handlePerformClosure("total")}
                    className={`flex-1 rounded-full bg-[#D4AF37] px-3.5 py-2 font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
                  >
                    Confirmar Cierre Total
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2 border-t border-[#2E2820] pt-3">
                <p className="text-[11px] text-[#A8A29E]">Ajuste excepcional (no sobrescribe el cierre original):</p>
                <div className="flex gap-2">
                  <input type="number" aria-label="Monto ajuste" value={adjAmount} onChange={(e) => setAdjAmount(e.target.value)} className={`w-24 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1 text-[#FFFFFF] ${FOCUS}`} />
                  <input aria-label="Motivo ajuste" placeholder="Motivo obligatorio..." value={adjReason} onChange={(e) => setAdjReason(e.target.value)} className={`flex-1 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1 text-[#FFFFFF] ${FOCUS}`} />
                  <button
                    type="button"
                    disabled={!canEdit || !adjReason.trim()}
                    onClick={() => {
                      const amt = Number(adjAmount) || 0;
                      setClosures((prev) =>
                        prev.map((x) =>
                          x.id === activeClosure.id
                            ? { ...x, adjustments: [...x.adjustments, { id: `ADJ-0${x.adjustments.length + 1}`, at: "Ahora", actor: rolePreview, amount: amt, reason: adjReason.trim() }] }
                            : x
                        )
                      );
                      logAudit("Cierre Diario", "Registró ajuste posterior", activeClosure.id, `${formatPrice(amt)}`, adjReason.trim());
                      setAdjReason("");
                    }}
                    className="rounded-full border border-[#D4AF37]/60 px-3 py-1 font-semibold text-[#D4AF37] disabled:opacity-40"
                  >
                    Ajustar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Histórico de Cierres y Ajustes */}
      <div className={`${CARD} overflow-x-auto text-xs`}>
        <div className="border-b border-[#2E2820] px-4 py-3">
          <p className="font-semibold text-[#FFFFFF]">Histórico de Cierres Diarios</p>
        </div>
        <table className="w-full text-left">
          <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
            <tr>
              <th className="px-3 py-2.5">Jornada</th>
              <th className="px-3 py-2.5">Estado</th>
              <th className="px-3 py-2.5">Venta Total</th>
              <th className="px-3 py-2.5">Web (MP) / Local</th>
              <th className="px-3 py-2.5">Devol. / Cancel.</th>
              <th className="px-3 py-2.5">Responsable</th>
              <th className="px-3 py-2.5 text-right">Comandera</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2E2820]">
            {closures.map((c) => (
              <tr key={c.id} className="hover:bg-[#1C1915]">
                <td className="px-3 py-2.5 font-semibold text-[#FFFFFF]">{c.date} <span className="block text-[10px] font-normal text-[#A8A29E]">{c.id}</span></td>
                <td className="px-3 py-2.5"><AdminStatusBadge label={c.status} tone={closureTone(c.status)} /></td>
                <td className="px-3 py-2.5 font-semibold text-[#D4AF37] tabular-nums">{formatPrice(c.commercialSales)}</td>
                <td className="px-3 py-2.5 tabular-nums">{formatPrice(c.collectedMp)} / {formatPrice(c.collectedStore)}</td>
                <td className="px-3 py-2.5 tabular-nums text-amber-300">{formatPrice(c.refunds)} / {formatPrice(c.cancelledAmount ?? 0)}</td>
                <td className="px-3 py-2.5 text-[#A8A29E]">{c.confirmedBy}</td>
                <td className="px-3 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setTicketPrintNote("");
                      setTicketModalClosure(c);
                    }}
                    className={`rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[11px] text-[#D4AF37] ${FOCUS}`}
                  >
                    Ticket 80mm
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MODAL VISTA PREVIA DE IMPRESIÓN DE CIERRE EN COMANDERA 80MM */}
      {ticketModalClosure && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label="Ticket Cierre 80mm">
          <div className={`${CARD} w-full max-w-sm space-y-3 p-5 text-xs`}>
            <div className="flex items-center justify-between">
              <p className="font-semibold text-[#D4AF37]">Comandera Térmica 80mm (Simulación)</p>
              <button type="button" onClick={() => setTicketModalClosure(null)} className="rounded border border-[#2E2820] px-2 py-0.5 text-[#A8A29E]">Cerrar</button>
            </div>

            <div className="mx-auto w-[290px] rounded bg-[#F5F1E6] p-4 font-mono text-[11px] text-[#0B0B0B] space-y-1.5 shadow-inner">
              <p className="text-center font-bold text-xs">PAN DE REY · SAN DIEGO 699</p>
              <p className="text-center border-b border-dashed border-black/40 pb-1">
                {isFinalClosed(ticketModalClosure.status) ? "*** CIERRE TOTAL DEL DÍA ***" : ticketModalClosure.status === "Cierre Parcial" ? "*** CIERRE PARCIAL (TURNO) ***" : "*** CORTE PRELIMINAR (SIN CERRAR) ***"}
              </p>
              <div className="flex justify-between"><span>Folio:</span><span>{ticketModalClosure.id}</span></div>
              <div className="flex justify-between"><span>Fecha:</span><span>{ticketModalClosure.date}</span></div>
              <div className="flex justify-between"><span>Responsable:</span><span>{ticketModalClosure.confirmedBy}</span></div>
              <div className="border-t border-dashed border-black/40 pt-1 space-y-0.5">
                <div className="flex justify-between font-bold"><span>VENTA TOTAL:</span><span>{formatPrice(ticketModalClosure.commercialSales)}</span></div>
                <div className="flex justify-between"><span>Pagado Web (MP):</span><span>{formatPrice(ticketModalClosure.collectedMp)}</span></div>
                <div className="flex justify-between"><span>Pago en Local:</span><span>{formatPrice(ticketModalClosure.collectedStore)}</span></div>
                <div className="flex justify-between"><span>POS Declarado:</span><span>{formatPrice(ticketModalClosure.posManualDeclared ?? ticketModalClosure.collectedStore)}</span></div>
                <div className="flex justify-between"><span>Devoluciones:</span><span>-{formatPrice(ticketModalClosure.refunds)}</span></div>
                <div className="flex justify-between"><span>Cancelaciones:</span><span>-{formatPrice(ticketModalClosure.cancelledAmount ?? 0)}</span></div>
                <div className="flex justify-between font-bold border-t border-dashed border-black/40 pt-1">
                  <span>LIQ. EST. MP:</span>
                  <span>{formatPrice(ticketModalClosure.mpSettlementEstimated)}</span>
                </div>
              </div>
              <p className="pt-2 text-center text-[10px]">----------------------------<br />Firma Responsable</p>
            </div>

            {ticketPrintNote && (
              <p className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-[11px] text-emerald-200">
                {ticketPrintNote}
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                setTicketPrintNote("Enviado a cola de impresión térmica 80mm (simulación de navegador).");
                logAudit("Cierre Diario", "Imprimió cierre 80mm", ticketModalClosure.id, ticketModalClosure.status);
              }}
              className={`w-full rounded-full bg-[#D4AF37] py-2 font-semibold text-[#0B0B0B] ${FOCUS}`}
            >
              Enviar a Comandera 80mm
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
