"use client";

import { useMemo, useState } from "react";
import { AdminStatusBadge, orderStatusTone } from "@/components/preview/admin/AdminStatusBadge";
import { formatPrice } from "@/lib/preview/demo-data";
import { REYOS2_KPI_DEFINITIONS, REYOS2_PERIOD_COMPARISONS, type Reyos2Order } from "@/lib/preview/reyos2-demo-data";
import { calcLiveOrderKpis, type ExtendedCatalogProduct } from "@/lib/preview/reyos-store";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";
const CARD = "rounded-xl border border-[#2E2820] bg-[#161616] p-4";

const EVO_SERIES: Record<"dia" | "semana" | "mes" | "trimestre", { label: string; sales: number; orders: number; units: number }[]> = {
  dia: [
    { label: "09:00", sales: 18990, orders: 1, units: 1 },
    { label: "11:00", sales: 37980, orders: 2, units: 3 },
    { label: "13:00", sales: 28500, orders: 2, units: 4 },
    { label: "15:00", sales: 41980, orders: 2, units: 6 },
    { label: "17:00", sales: 54200, orders: 3, units: 8 },
    { label: "19:00", sales: 31400, orders: 2, units: 5 },
  ],
  semana: [
    { label: "Lun", sales: 142000, orders: 8, units: 19 },
    { label: "Mar", sales: 168500, orders: 9, units: 22 },
    { label: "Mié", sales: 195400, orders: 11, units: 28 },
    { label: "Jue", sales: 221000, orders: 12, units: 31 },
    { label: "Vie", sales: 289000, orders: 16, units: 42 },
    { label: "Sáb", sales: 342500, orders: 19, units: 54 },
    { label: "Dom", sales: 184200, orders: 10, units: 26 },
  ],
  mes: [
    { label: "Sem 1", sales: 890000, orders: 48, units: 120 },
    { label: "Sem 2", sales: 1120000, orders: 61, units: 158 },
    { label: "Sem 3", sales: 1340000, orders: 74, units: 192 },
    { label: "Sem 4", sales: 1680000, orders: 92, units: 245 },
  ],
  trimestre: [
    { label: "Oct", sales: 3450000, orders: 188, units: 490 },
    { label: "Nov", sales: 4120000, orders: 224, units: 585 },
    { label: "Dic (Campaña)", sales: 5890000, orders: 310, units: 840 },
  ],
};

export function ReyosDashboardModule({
  rolePreview,
  orders,
  products,
  campaignReservedUnits,
  campaignTotalQuota,
  onNavigate,
  onSelectOrder,
}: {
  rolePreview: string;
  orders: Reyos2Order[];
  products: ExtendedCatalogProduct[];
  campaignReservedUnits: number;
  campaignTotalQuota: number;
  onNavigate: (view: "pedidos" | "retiros" | "vigia_impresion" | "catalogo") => void;
  onSelectOrder: (o: Reyos2Order) => void;
}) {
  const [dateMode, setDateMode] = useState<"todos" | "dia" | "mes" | "anio">("todos");
  const [selectedDay, setSelectedDay] = useState("2026-12-09");
  const [selectedMonth, setSelectedMonth] = useState("2026-12");
  const [selectedYear, setSelectedYear] = useState("2026");
  const [compareWith, setCompareWith] = useState<string>("none");
  const [centerTab, setCenterTab] = useState<"evolucion" | "desgloses" | "top">("evolucion");
  const [granularity, setGranularity] = useState<"dia" | "semana" | "mes" | "trimestre">("semana");
  const [deptFilter, setDeptFilter] = useState("Todos");
  const [topLimit, setTopLimit] = useState<5 | 10 | 15>(10);
  const [topMode, setTopMode] = useState<"grafico" | "tabla">("grafico");
  const [topMetric, setTopMetric] = useState<"revenue" | "units">("revenue");
  const [showFormulas, setShowFormulas] = useState(false);

  const filteredOrders = useMemo(() => {
    if (dateMode === "todos") return orders;
    if (dateMode === "dia") return orders.filter((o) => o.createdAt.startsWith(selectedDay) || o.pickupDate === selectedDay);
    if (dateMode === "mes") return orders.filter((o) => o.createdAt.startsWith(selectedMonth) || o.pickupDate.startsWith(selectedMonth));
    return orders.filter((o) => o.createdAt.startsWith(selectedYear) || o.pickupDate.startsWith(selectedYear));
  }, [orders, dateMode, selectedDay, selectedMonth, selectedYear]);

  const kpis = useMemo(() => calcLiveOrderKpis(filteredOrders), [filteredOrders]);
  const activeComparison = compareWith === "none" ? null : REYOS2_PERIOD_COMPARISONS.find((p) => p.id === compareWith) ?? null;

  // Alertas accionables en vivo
  const alerts = useMemo(() => {
    const pendingPay = orders.filter((o) => o.paymentStatus === "Pendiente de pago" || o.paymentStatus === "En verificación").length;
    const slaExpired = orders.filter((o) => o.slaMinutesElapsed > o.slaMinutesTotal && o.orderStatus !== "Entregado" && o.orderStatus !== "Cancelado").length;
    const noPrint = orders.filter((o) => o.printCopiesDone === 0 && o.orderStatus !== "Cancelado" && o.orderStatus !== "Entregado").length;
    const readyPickup = orders.filter((o) => o.orderStatus === "Listo para retirar").length;
    return [
      { id: "pay", label: "Pagos por verificar", count: pendingPay, view: "pedidos" as const, tone: pendingPay > 0 ? "text-amber-300 border-amber-500/40 bg-amber-500/10" : "text-[#A8A29E] border-[#2E2820] bg-[#161616]" },
      { id: "sla", label: "SLA vencido", count: slaExpired, view: "pedidos" as const, tone: slaExpired > 0 ? "text-rose-300 border-rose-500/40 bg-rose-500/10" : "text-[#A8A29E] border-[#2E2820] bg-[#161616]" },
      { id: "print", label: "Sin comanda impresa", count: noPrint, view: "vigia_impresion" as const, tone: noPrint > 0 ? "text-amber-300 border-amber-500/40 bg-amber-500/10" : "text-[#A8A29E] border-[#2E2820] bg-[#161616]" },
      { id: "ret", label: "Listos por retirar", count: readyPickup, view: "retiros" as const, tone: readyPickup > 0 ? "text-emerald-300 border-emerald-500/40 bg-emerald-500/10" : "text-[#A8A29E] border-[#2E2820] bg-[#161616]" },
    ];
  }, [orders]);

  // Top productos & desgloses calculados desde orders + products
  const { topProducts, byDept, byCategory, byPayment } = useMemo(() => {
    const prodMap = new Map<string, { name: string; dept: string; cat: string; units: number; revenue: number }>();
    const deptMap = new Map<string, number>();
    const catMap = new Map<string, number>();
    const payMap = new Map<string, number>();

    for (const o of filteredOrders) {
      if (o.orderStatus === "Cancelado") continue;
      payMap.set(o.paymentMethod, (payMap.get(o.paymentMethod) ?? 0) + o.total);
      for (const it of o.items) {
        const matchedProd = products.find((p) => p.name.toLowerCase().includes(it.name.toLowerCase()) || it.name.toLowerCase().includes(p.name.toLowerCase()));
        const dept = matchedProd?.department ?? "Panadería";
        const cat = matchedProd?.category ?? "Panes";
        const rev = it.qty * it.unitPrice;
        const cur = prodMap.get(it.name) ?? { name: it.name, dept, cat, units: 0, revenue: 0 };
        prodMap.set(it.name, { ...cur, units: cur.units + it.qty, revenue: cur.revenue + rev });
        deptMap.set(dept, (deptMap.get(dept) ?? 0) + rev);
        catMap.set(cat, (catMap.get(cat) ?? 0) + rev);
      }
    }

    const sortedProds = [...prodMap.values()].sort((a, b) => (topMetric === "revenue" ? b.revenue - a.revenue : b.units - a.units));
    return {
      topProducts: sortedProds.slice(0, topLimit),
      byDept: [...deptMap.entries()].map(([label, amount]) => ({ label, amount })).sort((a, b) => b.amount - a.amount),
      byCategory: [...catMap.entries()].map(([label, amount]) => ({ label, amount })).sort((a, b) => b.amount - a.amount),
      byPayment: [...payMap.entries()].map(([label, amount]) => ({ label, amount })).sort((a, b) => b.amount - a.amount),
    };
  }, [filteredOrders, products, topLimit, topMetric]);

  const series = useMemo(() => {
    const base = EVO_SERIES[granularity];
    const yearFactor = selectedYear === "2025" ? 0.78 : 1;
    const deptFactor = deptFilter === "Todos" ? 1 : deptFilter === "Navidad" ? 0.45 : deptFilter === "Pastelería" ? 0.3 : 0.6;
    const factor = yearFactor * deptFactor;
    return base.map((pt) => ({ ...pt, sales: Math.round(pt.sales * factor), orders: Math.max(1, Math.round(pt.orders * factor)), units: Math.max(1, Math.round(pt.units * factor)) }));
  }, [granularity, deptFilter, selectedYear]);

  const maxSeriesSales = Math.max(...series.map((s) => s.sales), 1);
  const campaignPct = campaignTotalQuota > 0 ? Math.min(100, Math.round((campaignReservedUnits / campaignTotalQuota) * 100)) : 0;

  return (
    <div className="space-y-5">
      {/* HEADER + CALENDARIO + COMPARATIVA OPCIONAL */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">01 · Seguimiento y Control · {rolePreview}</p>
          <h1 className="font-[family-name:var(--font-instrument-serif)] text-3xl text-[#F5F1E6]">Dashboard</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select aria-label="Tipo de período" value={dateMode} onChange={(e) => setDateMode(e.target.value as typeof dateMode)} className={`rounded-full border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-[#F5F1E6] ${FOCUS}`}>
            <option value="todos">Período: Todos</option>
            <option value="dia">Día puntual</option>
            <option value="mes">Mes puntual</option>
            <option value="anio">Año</option>
          </select>
          {dateMode === "dia" && (
            <input type="date" aria-label="Fecha puntual" value={selectedDay} onChange={(e) => setSelectedDay(e.target.value)} className={`rounded-full border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-[#F5F1E6] ${FOCUS}`} />
          )}
          {dateMode === "mes" && (
            <input type="month" aria-label="Mes puntual" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className={`rounded-full border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-[#F5F1E6] ${FOCUS}`} />
          )}
          {dateMode === "anio" && (
            <select aria-label="Año filtro" value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} className={`rounded-full border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-[#F5F1E6] ${FOCUS}`}>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
            </select>
          )}
          <select aria-label="Comparativa opcional" value={compareWith} onChange={(e) => setCompareWith(e.target.value)} className={`rounded-full border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-[#F5F1E6] ${FOCUS}`}>
            <option value="none">Sin comparar</option>
            <option value="day_prev">vs Día anterior</option>
            <option value="day_week">vs Mismo día semana ant.</option>
            <option value="day_month">vs Mismo día mes ant.</option>
            <option value="week_prev">vs Semana anterior</option>
            <option value="month_prev">vs Mes anterior</option>
            <option value="quarter_prev">vs Trimestre anterior</option>
          </select>
          <button type="button" onClick={() => setShowFormulas((v) => !v)} className={`rounded-full border border-[#D4AF37]/50 px-3.5 py-1.5 text-[#D4AF37] ${FOCUS}`}>
            {showFormulas ? "Ocultar fórmulas" : "Ver fórmulas KPI"}
          </button>
        </div>
      </div>

      {showFormulas && (
        <div className={`${CARD} grid gap-2 md:grid-cols-2 text-xs`}>
          {REYOS2_KPI_DEFINITIONS.map((d) => (
            <div key={d.key} className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
              <p className="font-semibold text-[#D4AF37]">{d.key}</p>
              <p className="text-[#F5F1E6]">{d.formula}</p>
            </div>
          ))}
        </div>
      )}

      {/* NIVEL 1: ALERTAS ACCIONABLES + 6 KPIs EN VIVO */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {alerts.map((al) => (
          <button
            key={al.id}
            type="button"
            onClick={() => onNavigate(al.view)}
            className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition hover:brightness-110 ${al.tone} ${FOCUS}`}
          >
            <span className="font-medium">{al.label}</span>
            <span className="rounded-full bg-black/35 px-2 py-0.5 font-bold tabular-nums">{al.count} →</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {[
          { label: "VENTA NETA", val: formatPrice(kpis.netSales), sub: activeComparison ? `${activeComparison.delta} (${activeComparison.label})` : "Solo período seleccionado", accent: true },
          { label: "PEDIDOS", val: String(kpis.orderCount), sub: `${kpis.ready} listos · ${kpis.inPrep} prep.` },
          { label: "TICKET PROMEDIO", val: formatPrice(kpis.avgTicket), sub: "Venta neta / pedidos" },
          { label: "UNIDADES", val: String(kpis.unitsSold), sub: "Unidades activas" },
          { label: "DESCUENTOS", val: formatPrice(kpis.discounts), sub: "Cupones aplicados" },
          { label: "DEVOLUCIONES", val: formatPrice(kpis.refunds), sub: "Reembolsos ejecutados" },
        ].map((k) => (
          <div key={k.label} className={CARD}>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#B2A996]">{k.label}</p>
            <p className={`mt-1.5 text-xl font-semibold tabular-nums ${k.accent ? "text-[#D4AF37]" : "text-[#FFFFFF]"}`}>{k.val}</p>
            <p className="mt-1 text-[11px] text-[#A8A29E]">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* NIVEL 2: GRÁFICO PRINCIPAL CON 3 PESTAÑAS */}
      <div className={`${CARD} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2E2820] pb-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "evolucion", label: "Evolución comercial" },
                { id: "desgloses", label: "Desgloses (Depto / Cat / Pago)" },
                { id: "top", label: "Top Productos (5 / 10 / 15)" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setCenterTab(t.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${FOCUS} ${
                  centerTab === t.id ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#0B0B0B] text-[#F5F1E6]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {centerTab === "evolucion" && (
            <div className="flex flex-wrap gap-2 text-xs">
              <select aria-label="Año evolución" value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1 text-[#F5F1E6]">
                <option value="2026">Año 2026</option>
                <option value="2025">Año 2025</option>
              </select>
              <select aria-label="Mes evolución" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1 text-[#F5F1E6]">
                <option value="2026-12">Diciembre</option>
                <option value="2026-11">Noviembre</option>
                <option value="2026-10">Octubre</option>
              </select>
              <select aria-label="Granularidad evolución" value={granularity} onChange={(e) => setGranularity(e.target.value as typeof granularity)} className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1 text-[#F5F1E6]">
                <option value="dia">Apertura: Por Día</option>
                <option value="semana">Apertura: Por Semana</option>
                <option value="mes">Apertura: Por Mes</option>
                <option value="trimestre">Apertura: Por Trimestre</option>
              </select>
              <select aria-label="Filtrar departamento evolución" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1 text-[#F5F1E6]">
                <option value="Todos">Todos los deptos</option>
                <option value="Panadería">Panadería</option>
                <option value="Pastelería">Pastelería</option>
                <option value="Navidad">Navidad</option>
              </select>
            </div>
          )}

          {centerTab === "top" && (
            <div className="flex flex-wrap gap-2 text-xs">
              <div className="flex rounded-full border border-[#2E2820] bg-[#0B0B0B] p-0.5">
                {(["grafico", "tabla"] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setTopMode(m)} className={`rounded-full px-2.5 py-0.5 capitalize ${topMode === m ? "bg-[#D4AF37] text-[#0B0B0B] font-semibold" : "text-[#A8A29E]"}`}>{m}</button>
                ))}
              </div>
              <div className="flex rounded-full border border-[#2E2820] bg-[#0B0B0B] p-0.5">
                {([5, 10, 15] as const).map((n) => (
                  <button key={n} type="button" onClick={() => setTopLimit(n)} className={`rounded-full px-2.5 py-0.5 ${topLimit === n ? "bg-[#D4AF37] text-[#0B0B0B] font-semibold" : "text-[#A8A29E]"}`}>{n}</button>
                ))}
              </div>
              <div className="flex rounded-full border border-[#2E2820] bg-[#0B0B0B] p-0.5">
                <button type="button" onClick={() => setTopMetric("revenue")} className={`rounded-full px-2.5 py-0.5 ${topMetric === "revenue" ? "bg-[#D4AF37] text-[#0B0B0B] font-semibold" : "text-[#A8A29E]"}`}>$</button>
                <button type="button" onClick={() => setTopMetric("units")} className={`rounded-full px-2.5 py-0.5 ${topMetric === "units" ? "bg-[#D4AF37] text-[#0B0B0B] font-semibold" : "text-[#A8A29E]"}`}>Unidades</button>
              </div>
            </div>
          )}
        </div>

        {centerTab === "evolucion" && (
          <div className="space-y-3">
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 items-end h-44 pt-4">
              {series.map((pt) => {
                const pct = Math.max(10, Math.round((pt.sales / maxSeriesSales) * 100));
                return (
                  <div key={pt.label} className="flex h-full flex-col items-center justify-end gap-1.5">
                    <span className="text-[10px] tabular-nums text-[#D4AF37]">{formatPrice(pt.sales)}</span>
                    <div className="w-full max-w-[44px] rounded-t-md bg-gradient-to-t from-[#8A6D1C] to-[#D4AF37]" style={{ height: `${pct}%` }} title={`${pt.label}: ${formatPrice(pt.sales)} · ${pt.orders} ped.`} />
                    <span className="text-[11px] text-[#A8A29E]">{pt.label}</span>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-[#A8A29E]">Serie referencial por {granularity} ({deptFilter}) · Los totales superiores se calculan en vivo desde los pedidos activos.</p>
          </div>
        )}

        {centerTab === "desgloses" && (
          <div className="grid gap-4 md:grid-cols-3 text-xs">
            {[
              { title: "Top 10 · Ventas por Departamento", rows: byDept.slice(0, 10) },
              { title: "Top 10 · Ventas por Categoría", rows: byCategory.slice(0, 10) },
              { title: "Top 10 · Ventas por Medio de Pago", rows: byPayment.slice(0, 10) },
            ].map((grp) => {
              const total = grp.rows.reduce((s, r) => s + r.amount, 0) || 1;
              return (
                <div key={grp.title} className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-[#FFFFFF]">{grp.title}</p>
                    <span className="text-[10px] text-[#A8A29E]">{grp.rows.length} grupos</span>
                  </div>
                  <div className="max-h-52 space-y-2.5 overflow-y-auto pr-1">
                    {grp.rows.map((r) => {
                      const pct = Math.round((r.amount / total) * 100);
                      return (
                        <div key={r.label} className="space-y-1">
                          <div className="flex justify-between">
                            <span className="text-[#F5F1E6]">{r.label}</span>
                            <span className="text-[#D4AF37] tabular-nums">{formatPrice(r.amount)} ({pct}%)</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#1F1C17]">
                            <div className="h-1.5 rounded-full bg-[#D4AF37]" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {centerTab === "top" && (
          topMode === "grafico" ? (
            <div className="space-y-2.5 text-xs">
              {topProducts.map((tp, i) => {
                const maxVal = topMetric === "revenue" ? topProducts[0]?.revenue || 1 : topProducts[0]?.units || 1;
                const val = topMetric === "revenue" ? tp.revenue : tp.units;
                const w = Math.max(8, Math.round((val / maxVal) * 100));
                return (
                  <button key={tp.name} type="button" onClick={() => onNavigate("catalogo")} className="block w-full text-left space-y-1 hover:opacity-90">
                    <div className="flex justify-between">
                      <span className="text-[#F5F1E6]">{i + 1}. {tp.name} <span className="text-[#A8A29E]">({tp.dept} · {tp.cat})</span></span>
                      <span className="font-semibold text-[#D4AF37] tabular-nums">{topMetric === "revenue" ? formatPrice(tp.revenue) : `${tp.units} unid.`}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#0B0B0B]">
                      <div className="h-2 rounded-full bg-[#D4AF37]" style={{ width: `${w}%` }} />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#A8A29E]">
                  <tr><th className="py-2">Producto</th><th className="py-2">Depto / Cat</th><th className="py-2 text-right">Unidades</th><th className="py-2 text-right">Facturación</th></tr>
                </thead>
                <tbody className="divide-y divide-[#2E2820]">
                  {topProducts.map((tp) => (
                    <tr key={tp.name}>
                      <td className="py-2 font-medium text-[#FFFFFF]">{tp.name}</td>
                      <td className="py-2 text-[#A8A29E]">{tp.dept} · {tp.cat}</td>
                      <td className="py-2 text-right tabular-nums">{tp.units}</td>
                      <td className="py-2 text-right font-semibold text-[#D4AF37] tabular-nums">{formatPrice(tp.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {/* NIVEL 3: PULSO OPERATIVO (CAMPAÑA + PIPELINE + PEDIDOS RECIENTES) */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className={`${CARD} lg:col-span-5 space-y-3`}>
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">Campaña Navidad 2026</p>
            <button type="button" onClick={() => onNavigate("retiros")} className="text-xs text-[#D4AF37] hover:underline">Retiros por día →</button>
          </div>
          <p className="text-sm font-semibold text-[#FFFFFF]">Pan de Jamón Navidad 2026</p>
          <div className="h-2 rounded-full bg-[#0B0B0B]">
            <div className="h-2 rounded-full bg-[#D4AF37]" style={{ width: `${campaignPct}%` }} />
          </div>
          <p className="text-xs text-[#A8A29E]">{campaignReservedUnits} de {campaignTotalQuota} unidades reservadas ({campaignPct}% del cupo)</p>
          <div className="grid grid-cols-4 gap-2 pt-1 text-center text-xs">
            {[
              { l: "Por preparar", v: orders.filter((o) => o.orderStatus === "Pendiente de preparación").length },
              { l: "En prep.", v: kpis.inPrep },
              { l: "Listos", v: kpis.ready },
              { l: "Entregados", v: kpis.delivered },
            ].map((p) => (
              <div key={p.l} className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2">
                <p className="text-base font-semibold text-[#F5F1E6]">{p.v}</p>
                <p className="text-[10px] text-[#A8A29E]">{p.l}</p>
              </div>
            ))}
          </div>
        </div>

        <div className={`${CARD} lg:col-span-7 space-y-3`}>
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-[#FFFFFF]">Pedidos recientes ({orders.length})</p>
            <button type="button" onClick={() => onNavigate("pedidos")} className="text-xs text-[#D4AF37] hover:underline">Ver todos →</button>
          </div>
          <div className="space-y-1.5 text-xs">
            {orders.slice(0, 4).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => onSelectOrder(o)}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-left hover:border-[#D4AF37]/50"
              >
                <span className="font-semibold text-[#FFFFFF]">{o.orderNumber} · {o.customer}</span>
                <div className="flex items-center gap-2">
                  <AdminStatusBadge label={o.orderStatus} tone={orderStatusTone(o.orderStatus)} />
                  <span className="font-semibold text-[#D4AF37] tabular-nums">{formatPrice(o.total)}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
