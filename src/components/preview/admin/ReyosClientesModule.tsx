"use client";

import { useMemo, useState } from "react";
import { AdminStatusBadge, type SemanticTone } from "@/components/preview/admin/AdminStatusBadge";
import type { DemoClient } from "@/components/preview/admin/Reyos2SecondaryModules";
import { formatPrice } from "@/lib/preview/demo-data";
import { REYOS2_MBA_RULES, type Reyos2Order } from "@/lib/preview/reyos2-demo-data";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";
const CARD = "rounded-xl border border-[#2E2820] bg-[#161616]";

type ClientesTab = "crm" | "inteligencia";

const RFM_SEGMENTS = [
  { key: "Estrella", action: "Premiar (VIP y acceso anticipado)", desc: "Compraron hace poco, seguido y gasto alto" },
  { key: "Leal", action: "Impulsar venta (Cross-selling)", desc: "Frecuencia constante y recencia saludable" },
  { key: "Promedio", action: "Impulsar 2da / 3ra compra", desc: "Compras esporádicas o clientes nuevos" },
  { key: "Dormido", action: "Retener (Campaña rescate)", desc: "Superaron su ciclo habitual sin volver" },
  { key: "Perdido", action: "Activar / Limpieza de base", desc: "Largo tiempo sin compra y baja frecuencia" },
] as const;

type GrowthPoint = {
  label: string;
  totalRegistered: number;
  newRegistered: number;
  regSales: number;
  guestSales: number;
  regUnits: number;
  guestUnits: number;
};

const GROWTH_SERIES_BY_GRANULARITY: Record<"day" | "week" | "month", GrowthPoint[]> = {
  day: [
    { label: "04 dic", totalRegistered: 158, newRegistered: 2, regSales: 148000, guestSales: 42000, regUnits: 28, guestUnits: 9 },
    { label: "05 dic", totalRegistered: 161, newRegistered: 3, regSales: 169000, guestSales: 51000, regUnits: 32, guestUnits: 11 },
    { label: "06 dic", totalRegistered: 163, newRegistered: 2, regSales: 154000, guestSales: 38000, regUnits: 29, guestUnits: 8 },
    { label: "07 dic", totalRegistered: 166, newRegistered: 3, regSales: 192000, guestSales: 49000, regUnits: 36, guestUnits: 10 },
    { label: "08 dic", totalRegistered: 169, newRegistered: 3, regSales: 215000, guestSales: 58000, regUnits: 41, guestUnits: 12 },
    { label: "09 dic", totalRegistered: 171, newRegistered: 2, regSales: 198000, guestSales: 44000, regUnits: 37, guestUnits: 9 },
    { label: "10 dic", totalRegistered: 174, newRegistered: 3, regSales: 246000, guestSales: 61000, regUnits: 46, guestUnits: 13 },
  ],
  week: [
    { label: "Sem 45", totalRegistered: 122, newRegistered: 6, regSales: 720000, guestSales: 195000, regUnits: 142, guestUnits: 39 },
    { label: "Sem 46", totalRegistered: 129, newRegistered: 7, regSales: 790000, guestSales: 210000, regUnits: 156, guestUnits: 42 },
    { label: "Sem 47", totalRegistered: 137, newRegistered: 8, regSales: 865000, guestSales: 225000, regUnits: 171, guestUnits: 45 },
    { label: "Sem 48", totalRegistered: 146, newRegistered: 9, regSales: 940000, guestSales: 248000, regUnits: 186, guestUnits: 49 },
    { label: "Sem 49", totalRegistered: 159, newRegistered: 13, regSales: 1120000, guestSales: 290000, regUnits: 218, guestUnits: 58 },
    { label: "Sem 50", totalRegistered: 174, newRegistered: 15, regSales: 1322000, guestSales: 343000, regUnits: 249, guestUnits: 72 },
  ],
  month: [
    { label: "Jul", totalRegistered: 62, newRegistered: 11, regSales: 1480000, guestSales: 620000, regUnits: 290, guestUnits: 124 },
    { label: "Ago", totalRegistered: 78, newRegistered: 16, regSales: 1840000, guestSales: 690000, regUnits: 362, guestUnits: 138 },
    { label: "Sep", totalRegistered: 95, newRegistered: 17, regSales: 2190000, guestSales: 710000, regUnits: 430, guestUnits: 141 },
    { label: "Oct", totalRegistered: 116, newRegistered: 21, regSales: 2680000, guestSales: 780000, regUnits: 525, guestUnits: 156 },
    { label: "Nov", totalRegistered: 142, newRegistered: 26, regSales: 3420000, guestSales: 860000, regUnits: 672, guestUnits: 172 },
    { label: "Dic", totalRegistered: 174, newRegistered: 32, regSales: 4590000, guestSales: 1300000, regUnits: 890, guestUnits: 258 },
  ],
};

function rfmTone(seg: string): SemanticTone {
  if (seg === "Estrella" || seg === "Campeones") return "gold";
  if (seg === "Leal" || seg === "Leales") return "success";
  if (seg === "Promedio") return "process";
  if (seg === "Dormido") return "warning";
  return "error";
}

function normalizeSeg(seg: string): string {
  if (seg === "Campeones") return "Estrella";
  if (seg === "Leales") return "Leal";
  return seg;
}

// Mini Sparkline SVG inspirado en 21st.dev KPI Stat Card
function MiniSparkline({ points, stroke = "#D4AF37" }: { points: number[]; stroke?: string }) {
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const span = Math.max(1, max - min);
  const coords = points
    .map((v, i) => {
      const x = (i / Math.max(1, points.length - 1)) * 72;
      const y = 22 - ((v - min) / span) * 18;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg width="74" height="24" viewBox="0 0 74 24" className="shrink-0 overflow-visible" aria-hidden="true">
      <polyline fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" points={coords} />
    </svg>
  );
}

export function ReyosClientesModule({
  clients,
  setClients,
  orders,
  departments,
  categories,
  canEdit,
  logAudit,
}: {
  clients: DemoClient[];
  setClients: React.Dispatch<React.SetStateAction<DemoClient[]>>;
  orders: Reyos2Order[];
  departments: string[];
  categories: string[];
  canEdit: boolean;
  logAudit: (module: string, action: string, prev: string, next: string, reason?: string) => void;
}) {
  const [tab, setTab] = useState<ClientesTab>("crm");

  // Filtros Directorio CRM (Leads Data Table)
  const [searchQ, setSearchQ] = useState("");
  const [segFilter, setSegFilter] = useState("Todos");
  const [recencyFilter, setRecencyFilter] = useState("Todos");
  const [typeFilter, setTypeFilter] = useState<"todos" | "registrados" | "invitados">("todos");

  // Filtros globales interactivos del CRM Analítico (7D / 30D / 90D / 6M / Custom)
  const [intelPeriod, setIntelPeriod] = useState<"7d" | "30d" | "90d" | "6m" | "custom">("6m");
  const [intelFrom, setIntelFrom] = useState("2026-07-01");
  const [intelTo, setIntelTo] = useState("2026-12-10");
  const [intelDept, setIntelDept] = useState("Todos");
  const [intelCat, setIntelCat] = useState("Todas");
  const [intelSeg, setIntelSeg] = useState("Todos");
  const [intelType, setIntelType] = useState<"todos" | "registrados" | "invitados">("todos");
  const [intelRecency, setIntelRecency] = useState<"Todos" | "0-30" | "31-60" | "61-90" | "+90">("Todos");

  // Controles de Gráficos y Bloque Inferior
  const [chartGranularity, setChartGranularity] = useState<"day" | "week" | "month">("day");
  const [chartMetric, setChartMetric] = useState<"registrations" | "clp" | "units">("registrations");
  const [rankSortBy, setRankSortBy] = useState<"clp" | "units">("clp");
  const [bottomSubTab, setBottomSubTab] = useState<"ranking" | "historial" | "mba">("ranking");

  // Ficha 360° lateral
  const [drawerClient, setDrawerClient] = useState<DemoClient | null>(null);

  const metrics = useMemo(() => {
    const regClients = clients.filter((c) => c.isRegistered !== false);
    const guestClients = clients.filter((c) => c.isRegistered === false);
    const regSales = regClients.reduce((s, c) => s + c.totalSpent, 0);
    const guestSales = guestClients.reduce((s, c) => s + c.totalSpent, 0);
    const totalSales = regSales + guestSales;
    const regPct = totalSales > 0 ? Math.round((regSales / totalSales) * 100) : 0;
    const guestPct = 100 - regPct;
    const repeatCount = clients.filter((c) => c.orders >= 2).length;
    const repeatRate = clients.length > 0 ? Math.round((repeatCount / clients.length) * 100) : 0;
    const avgLtv = clients.length > 0 ? Math.round(totalSales / clients.length) : 0;
    const atRisk = clients.filter((c) => {
      const s = normalizeSeg(c.segment);
      return s === "Dormido" || s === "Perdido";
    }).length;

    return {
      regCount: regClients.length,
      guestCount: guestClients.length,
      regSales,
      guestSales,
      totalSales,
      regPct,
      guestPct,
      repeatRate,
      avgLtv,
      atRisk,
    };
  }, [clients]);

  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      const seg = normalizeSeg(c.segment);
      const days = c.daysSinceLastOrder ?? 10;
      const isReg = c.isRegistered !== false;
      if (segFilter !== "Todos" && seg !== segFilter) return false;
      if (typeFilter === "registrados" && !isReg) return false;
      if (typeFilter === "invitados" && isReg) return false;
      if (recencyFilter === "0-30" && days > 30) return false;
      if (recencyFilter === "31-60" && (days < 31 || days > 60)) return false;
      if (recencyFilter === "61-90" && (days < 61 || days > 90)) return false;
      if (recencyFilter === "+90" && days <= 90) return false;
      if (searchQ.trim()) {
        const q = searchQ.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          (c.acquisitionChannel ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [clients, segFilter, typeFilter, recencyFilter, searchQ]);

  const intelFilteredBase = useMemo(() => {
    const maxDays = intelPeriod === "7d" ? 7 : intelPeriod === "30d" ? 30 : intelPeriod === "90d" ? 90 : 365;
    return clients.filter((c) => {
      const days = c.daysSinceLastOrder ?? 10;
      const isReg = c.isRegistered !== false;
      if (intelPeriod !== "custom" && days > maxDays) return false;
      if (intelPeriod === "custom" && c.registeredAt) {
        if (c.registeredAt < intelFrom || c.registeredAt > intelTo) return false;
      }
      if (intelDept !== "Todos" && (c.favoriteDepartment ?? "Panadería") !== intelDept) return false;
      if (intelCat !== "Todas" && (c.favoriteCategory ?? "Panes") !== intelCat) return false;
      if (intelType === "registrados" && !isReg) return false;
      if (intelType === "invitados" && isReg) return false;
      return true;
    });
  }, [clients, intelPeriod, intelFrom, intelTo, intelDept, intelCat, intelType]);

  const intelClients = useMemo(() => {
    return intelFilteredBase
      .filter((c) => {
        const seg = normalizeSeg(c.segment);
        const days = c.daysSinceLastOrder ?? 10;
        if (intelSeg !== "Todos" && seg !== intelSeg) return false;
        if (intelRecency === "0-30" && days > 30) return false;
        if (intelRecency === "31-60" && (days < 31 || days > 60)) return false;
        if (intelRecency === "61-90" && (days < 61 || days > 90)) return false;
        if (intelRecency === "+90" && days <= 90) return false;
        return true;
      })
      .sort((a, b) => (rankSortBy === "units" ? b.orders - a.orders : b.totalSpent - a.totalSpent));
  }, [intelFilteredBase, intelSeg, intelRecency, rankSortBy]);

  const top10Clients = useMemo(() => intelClients.slice(0, 10), [intelClients]);

  const intelMetrics = useMemo(() => {
    const reg = intelClients.filter((c) => c.isRegistered !== false);
    const guest = intelClients.filter((c) => c.isRegistered === false);
    const regSales = reg.reduce((s, c) => s + c.totalSpent, 0);
    const guestSales = guest.reduce((s, c) => s + c.totalSpent, 0);
    const totalSales = regSales + guestSales;
    const regPct = totalSales > 0 ? Math.round((regSales / totalSales) * 100) : 0;
    const guestPct = totalSales > 0 ? 100 - regPct : 0;
    const regOrders = reg.reduce((s, c) => s + c.orders, 0);
    const guestOrders = guest.reduce((s, c) => s + c.orders, 0);
    const totalOrders = regOrders + guestOrders;
    const aov = totalOrders > 0 ? Math.round(totalSales / totalOrders) : 0;
    const repeatCount = intelClients.filter((c) => c.orders >= 2).length;
    const repeatRate = intelClients.length > 0 ? Math.round((repeatCount / intelClients.length) * 100) : 0;
    const avgLtv = intelClients.length > 0 ? Math.round(totalSales / intelClients.length) : 0;
    const churnCount = intelClients.filter((c) => {
      const s = normalizeSeg(c.segment);
      return s === "Dormido" || s === "Perdido";
    }).length;
    const churnRate = intelClients.length > 0 ? Math.round((churnCount / intelClients.length) * 100) : 0;
    const baseSales = intelFilteredBase.reduce((s, c) => s + c.totalSpent, 0);

    const scaleFactor = clients.length > 0 ? Math.max(0.15, intelClients.length / clients.length) : 1;
    const slicedSeries = GROWTH_SERIES_BY_GRANULARITY[chartGranularity].map((m) => ({
      ...m,
      totalRegistered: Math.max(1, Math.round(m.totalRegistered * scaleFactor)),
      newRegistered: Math.max(0, Math.round(m.newRegistered * scaleFactor)),
      regSales: Math.round(m.regSales * scaleFactor),
      guestSales: Math.round(m.guestSales * scaleFactor),
      regUnits: Math.max(1, Math.round(m.regUnits * scaleFactor)),
      guestUnits: Math.max(0, Math.round(m.guestUnits * scaleFactor)),
    }));
    const maxSeriesVal = Math.max(
      1,
      ...slicedSeries.map((s) =>
        chartMetric === "clp" ? s.regSales + s.guestSales : chartMetric === "units" ? s.regUnits + s.guestUnits : s.totalRegistered
      )
    );
    const regRepeatCount = reg.filter((c) => c.orders >= 2).length;
    const regOneTimeCount = Math.max(0, reg.length - regRepeatCount);
    const regQualityPct = reg.length > 0 ? Math.round((regRepeatCount / reg.length) * 100) : 0;

    return {
      count: intelClients.length,
      regCount: reg.length,
      guestCount: guest.length,
      regSales,
      guestSales,
      totalSales,
      baseSales,
      regPct,
      guestPct,
      regOrders,
      guestOrders,
      aov,
      repeatRate,
      avgLtv,
      churnRate,
      churnCount,
      slicedSeries,
      maxSeriesVal,
      regRepeatCount,
      regOneTimeCount,
      regQualityPct,
    };
  }, [intelClients, intelFilteredBase, clients.length, chartGranularity, chartMetric]);

  const rfmDistribution = useMemo(() => {
    return RFM_SEGMENTS.map((seg) => {
      const members = intelFilteredBase.filter((c) => normalizeSeg(c.segment) === seg.key);
      const revenue = members.reduce((s, c) => s + c.totalSpent, 0);
      const clientSharePct = intelFilteredBase.length > 0 ? Math.round((members.length / intelFilteredBase.length) * 100) : 0;
      const sharePct = intelMetrics.baseSales > 0 ? Math.round((revenue / intelMetrics.baseSales) * 100) : 0;
      const avgLtv = members.length > 0 ? Math.round(revenue / members.length) : 0;
      return { ...seg, count: members.length, revenue, clientSharePct, sharePct, avgLtv };
    });
  }, [intelFilteredBase, intelMetrics.baseSales]);

  const recencyBuckets = useMemo(() => {
    const b = [
      { id: "0-30" as const, label: "0–30 días (Activos)", count: 0 },
      { id: "31-60" as const, label: "31–60 días (Enfriándose)", count: 0 },
      { id: "61-90" as const, label: "61–90 días (Riesgo alto)", count: 0 },
      { id: "+90" as const, label: "+90 días (Inactivos)", count: 0 },
    ];
    for (const c of intelFilteredBase) {
      const d = c.daysSinceLastOrder ?? 10;
      if (d <= 30) b[0].count += 1;
      else if (d <= 60) b[1].count += 1;
      else if (d <= 90) b[2].count += 1;
      else b[3].count += 1;
    }
    return b;
  }, [intelFilteredBase]);

  // Alertas accionables de fuga / oportunidad para el feed lateral
  const alertsFeed = useMemo(() => {
    const list: { id: string; client: DemoClient; title: string; detail: string; tone: SemanticTone }[] = [];
    for (const c of intelFilteredBase) {
      const days = c.daysSinceLastOrder ?? 10;
      const freq = c.avgFrequencyDays ?? 15;
      const seg = normalizeSeg(c.segment);
      if (seg === "Dormido" || seg === "Perdido") {
        list.push({
          id: `al-${c.id}`,
          client: c,
          title: `${c.name} (${seg}) sin compras hace ${days}d`,
          detail: `LTV ${formatPrice(c.totalSpent)} · Ciclo habitual c/${freq}d`,
          tone: seg === "Perdido" ? "error" : "warning",
        });
      } else if (c.isRegistered === false && c.totalSpent >= 35000) {
        list.push({
          id: `al-guest-${c.id}`,
          client: c,
          title: `${c.name} (Invitado) acumula ${formatPrice(c.totalSpent)}`,
          detail: `${c.orders} pedidos sin cuenta Club · Invitar a registro`,
          tone: "gold",
        });
      }
    }
    return list.slice(0, 5);
  }, [intelFilteredBase]);

  const filteredOrdersHistory = useMemo(() => {
    const emails = new Set(intelClients.map((c) => c.email.toLowerCase()));
    return orders.filter((o) => emails.has(o.email.toLowerCase()));
  }, [orders, intelClients]);

  const drawerOrders = useMemo(() => {
    if (!drawerClient) return [];
    return orders.filter(
      (o) =>
        o.email.toLowerCase() === drawerClient.email.toLowerCase() ||
        o.customer.toLowerCase() === drawerClient.name.toLowerCase()
    );
  }, [drawerClient, orders]);

  const saveDrawerClient = () => {
    if (!drawerClient || !drawerClient.name.trim()) return;
    setClients((prev) => prev.map((c) => (c.id === drawerClient.id ? drawerClient : c)));
    logAudit("Clientes", "Actualizó ficha CRM", drawerClient.email, `${drawerClient.name} (${drawerClient.segment})`);
    setDrawerClient(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">05 · Clientes y Fidelización · Modelo CRM Analítico</p>
          <h1 className="font-[family-name:var(--font-instrument-serif)] text-3xl text-[#F5F1E6]">Clientes, CRM y RFM</h1>
        </div>
        <span className="rounded-full border border-[#2E2820] bg-[#161616] px-3 py-1 text-[11px] text-[#A8A29E]">
          Registrados: <strong className="text-[#D4AF37]">{metrics.regCount}</strong> · Invitados: <strong className="text-[#F5F1E6]">{metrics.guestCount}</strong>
        </span>
      </div>

      {/* 2 Pestañas */}
      <div className="flex flex-wrap gap-2 border-b border-[#2E2820] pb-2 text-xs">
        {(
          [
            { id: "crm", label: `Directorio CRM (${clients.length})` },
            { id: "inteligencia", label: "Inteligencia, Crecimiento y Rankings" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-1.5 font-medium ${FOCUS} ${
              tab === t.id ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#161616] text-[#F5F1E6]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* PESTAÑA 1: DIRECTORIO CRM (Leads Data Table con Canal, Registro y Puntaje RFM) */}
      {tab === "crm" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 text-xs">
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Base registrada</p>
              <p className="mt-1 text-xl font-semibold text-[#D4AF37] tabular-nums">{metrics.regCount} <span className="text-xs text-[#4ADE80]">(+22.5% mes)</span></p>
              <p className="text-[10px] text-[#A8A29E]">{metrics.guestCount} compran como invitado</p>
            </div>
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Ventas Registrados vs Invitados</p>
              <p className="mt-1 text-xl font-semibold text-[#FFFFFF] tabular-nums">{metrics.regPct}% / {metrics.guestPct}%</p>
              <p className="text-[10px] text-[#A8A29E]">{formatPrice(metrics.regSales)} vs {formatPrice(metrics.guestSales)}</p>
            </div>
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Tasa de recompra</p>
              <p className="mt-1 text-xl font-semibold text-[#4ADE80] tabular-nums">{metrics.repeatRate}%</p>
              <p className="text-[10px] text-[#A8A29E]">LTV prom. {formatPrice(metrics.avgLtv)}</p>
            </div>
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">En riesgo (Dormidos / Perd.)</p>
              <p className="mt-1 text-xl font-semibold text-amber-300 tabular-nums">{metrics.atRisk}</p>
              <p className="text-[10px] text-[#A8A29E]">Prioridad de rescate</p>
            </div>
          </div>

          <div className={`${CARD} flex flex-wrap gap-2 p-3 text-xs`}>
            <input
              aria-label="Buscar cliente"
              placeholder="Buscar por nombre, email, teléfono o canal..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              className={`min-w-[200px] flex-1 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}
            />
            <select aria-label="Filtrar segmento RFM" value={segFilter} onChange={(e) => setSegFilter(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
              <option value="Todos">Segmento: Todos</option>
              {RFM_SEGMENTS.map((s) => <option key={s.key} value={s.key}>{s.key}</option>)}
            </select>
            <select aria-label="Filtrar inactividad" value={recencyFilter} onChange={(e) => setRecencyFilter(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
              <option value="Todos">Inactividad: Todas</option>
              <option value="0-30">0–30 días</option>
              <option value="31-60">31–60 días</option>
              <option value="61-90">61–90 días</option>
              <option value="+90">+90 días</option>
            </select>
            <select aria-label="Filtrar tipo cuenta" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as "todos" | "registrados" | "invitados")} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
              <option value="todos">Cuenta: Todos</option>
              <option value="registrados">Solo Registrados</option>
              <option value="invitados">Invitados (Sin registro)</option>
            </select>
          </div>

          <div className={`${CARD} overflow-x-auto`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
                <tr>
                  <th className="px-3 py-2.5">Cliente</th>
                  <th className="px-3 py-2.5">Cuenta / Canal</th>
                  <th className="px-3 py-2.5">Registro</th>
                  <th className="px-3 py-2.5">Puntaje RFM</th>
                  <th className="px-3 py-2.5">Últ. compra</th>
                  <th className="px-3 py-2.5">Pedidos</th>
                  <th className="px-3 py-2.5">LTV</th>
                  <th className="px-3 py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E2820]">
                {filteredClients.map((c) => {
                  const seg = normalizeSeg(c.segment);
                  const isReg = c.isRegistered !== false;
                  return (
                    <tr key={c.id} className="hover:bg-[#1C1915]">
                      <td className="px-3 py-2.5">
                        <p className="font-semibold text-[#FFFFFF]">{c.name}</p>
                        <p className="text-[11px] text-[#A8A29E]">{c.email}</p>
                      </td>
                      <td className="px-3 py-2.5 space-y-0.5">
                        <AdminStatusBadge label={isReg ? "Registrado" : "Invitado"} tone={isReg ? "success" : "warning"} />
                        <p className="text-[10.5px] text-[#A8A29E]">{c.acquisitionChannel ?? "Web Orgánico"}</p>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-[#F5F1E6]">{c.registeredAt ?? "Sin cuenta"}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <AdminStatusBadge label={seg} tone={rfmTone(seg)} />
                          <span className="font-mono text-[10.5px] text-[#D4AF37]">{c.rfmScore ?? "R3·F3·M3"}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-[#F5F1E6]">Hace {c.daysSinceLastOrder ?? 10}d</td>
                      <td className="px-3 py-2.5 tabular-nums">{c.orders}</td>
                      <td className="px-3 py-2.5 tabular-nums font-semibold text-[#D4AF37]">{formatPrice(c.totalSpent)}</td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setDrawerClient({ ...c })}
                          className={`rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[11px] text-[#D4AF37] ${FOCUS}`}
                        >
                          Ficha 360°
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PESTAÑA 2: INTELIGENCIA, CRECIMIENTO Y RANKINGS (MODELO 4 HÍBRIDO 21st.dev) */}
      {tab === "inteligencia" && (
        <div className="space-y-5">
          {/* Barra Global de Filtros Interactivos + Selector Rápido 7D / 30D / 90D */}
          <div className={`${CARD} space-y-3 p-3.5 text-xs`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-lg border border-[#D4AF37]/40 bg-[#0B0B0B] p-0.5">
                  {(
                    [
                      { id: "7d", label: "7D" },
                      { id: "30d", label: "30D" },
                      { id: "90d", label: "90D" },
                      { id: "6m", label: "6M" },
                      { id: "custom", label: "Rango" },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setIntelPeriod(p.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${FOCUS} ${
                        intelPeriod === p.id ? "bg-[#D4AF37] text-[#0B0B0B]" : "text-[#A8A29E] hover:text-[#FFFFFF]"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {intelPeriod === "custom" && (
                  <div className="flex items-center gap-1.5">
                    <input type="date" aria-label="Fecha desde" value={intelFrom} onChange={(e) => setIntelFrom(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                    <span className="text-[#A8A29E]">→</span>
                    <input type="date" aria-label="Fecha hasta" value={intelTo} onChange={(e) => setIntelTo(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                  </div>
                )}

                <select aria-label="Filtro departamento" value={intelDept} onChange={(e) => setIntelDept(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                  <option value="Todos">Depto: Todos</option>
                  {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>

                <select aria-label="Filtro categoría" value={intelCat} onChange={(e) => setIntelCat(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                  <option value="Todas">Categoría: Todas</option>
                  {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                </select>

                <select aria-label="Filtro segmento RFM" value={intelSeg} onChange={(e) => setIntelSeg(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                  <option value="Todos">Segmento: Todos</option>
                  {RFM_SEGMENTS.map((s) => <option key={s.key} value={s.key}>{s.key}</option>)}
                </select>

                <select aria-label="Filtro cuenta" value={intelType} onChange={(e) => setIntelType(e.target.value as "todos" | "registrados" | "invitados")} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                  <option value="todos">Cuenta: Todos</option>
                  <option value="registrados">Solo Registrados</option>
                  <option value="invitados">Invitados</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#A8A29E]">
                  Mostrando <strong className="text-[#FFFFFF]">{intelMetrics.count}</strong> clientes
                </span>
                {(intelPeriod !== "6m" || intelDept !== "Todos" || intelCat !== "Todas" || intelSeg !== "Todos" || intelType !== "todos" || intelRecency !== "Todos") && (
                  <button
                    type="button"
                    onClick={() => {
                      setIntelPeriod("6m");
                      setIntelDept("Todos");
                      setIntelCat("Todas");
                      setIntelSeg("Todos");
                      setIntelType("todos");
                      setIntelRecency("Todos");
                    }}
                    className={`rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[11px] text-[#D4AF37] ${FOCUS}`}
                  >
                    Limpiar filtros
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 5 KPI Stat Cards (con delta % y Sparkline SVG - 21st.dev pattern) */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 text-xs">
            <div className={`${CARD} p-3.5 space-y-1.5`}>
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase text-[#A8A29E]">Clientes Activos</p>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#4ADE80]">+14.2%</span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <p className="text-xl font-semibold text-[#FFFFFF] tabular-nums">{intelMetrics.count}</p>
                <MiniSparkline points={[5, 6, 7, 9, 10, 12]} stroke="#4ADE80" />
              </div>
            </div>

            <div className={`${CARD} p-3.5 space-y-1.5`}>
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase text-[#A8A29E]">Ticket Prom. (AOV)</p>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#4ADE80]">+6.8%</span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <p className="text-xl font-semibold text-[#F5F1E6] tabular-nums">{formatPrice(intelMetrics.aov)}</p>
                <MiniSparkline points={[14200, 15100, 14900, 16400, 17800, 18250]} stroke="#F5F1E6" />
              </div>
            </div>

            <div className={`${CARD} p-3.5 space-y-1.5`}>
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase text-[#A8A29E]">LTV Promedio</p>
                <span className="rounded bg-[#D4AF37]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#D4AF37]">+19.4%</span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <p className="text-xl font-semibold text-[#D4AF37] tabular-nums">{formatPrice(intelMetrics.avgLtv)}</p>
                <MiniSparkline points={[72000, 79000, 84000, 91000, 98000, 103400]} stroke="#D4AF37" />
              </div>
            </div>

            <div className={`${CARD} p-3.5 space-y-1.5`}>
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase text-[#A8A29E]">Tasa de Recompra</p>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#4ADE80]">+4.5%</span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <p className="text-xl font-semibold text-[#4ADE80] tabular-nums">{intelMetrics.repeatRate}%</p>
                <MiniSparkline points={[78, 81, 84, 86, 89, 92]} stroke="#4ADE80" />
              </div>
            </div>

            <div className={`${CARD} p-3.5 space-y-1.5`}>
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase text-[#A8A29E]">Churn / Fuga</p>
                <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">{intelMetrics.churnCount} en riesgo</span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <p className="text-xl font-semibold text-amber-300 tabular-nums">{intelMetrics.churnRate}%</p>
                <MiniSparkline points={[24, 22, 20, 19, 18, 17]} stroke="#FBBF24" />
              </div>
            </div>
          </div>

          {/* Bloque 1: Crecimiento Diario/Semanal/Mensual + Ventas CLP/Unidades + Calidad de Cohorte */}
          <div className="grid gap-4 lg:grid-cols-12 text-xs">
            <div className={`${CARD} min-w-0 p-4 lg:col-span-7 space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                    {chartMetric === "registrations"
                      ? `Base acumulada y nuevos registrados (${chartGranularity === "day" ? "Diario" : chartGranularity === "week" ? "Semanal" : "Mensual"})`
                      : chartMetric === "clp"
                        ? `Ventas en CLP: Registrados vs. Invitados (${chartGranularity === "day" ? "Diario" : chartGranularity === "week" ? "Semanal" : "Mensual"})`
                        : `Unidades vendidas: Registrados vs. Invitados (${chartGranularity === "day" ? "Diario" : chartGranularity === "week" ? "Semanal" : "Mensual"})`}
                  </p>
                  <p className="text-[#A8A29E]">
                    {chartMetric === "registrations"
                      ? "Barra dorada = acumulado total · (+N) = registrados nuevos del período"
                      : "Verde = clientes registrados · Ámbar = invitados sin cuenta"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <div className="flex rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-0.5">
                    {(
                      [
                        { id: "day", label: "Día" },
                        { id: "week", label: "Semana" },
                        { id: "month", label: "Mes" },
                      ] as const
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setChartGranularity(g.id)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${chartGranularity === g.id ? "bg-[#D4AF37] text-[#0B0B0B]" : "text-[#A8A29E]"}`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-0.5">
                    {(
                      [
                        { id: "registrations", label: "Base / Reg." },
                        { id: "clp", label: "Venta CLP" },
                        { id: "units", label: "Unidades" },
                      ] as const
                    ).map((cm) => (
                      <button
                        key={cm.id}
                        type="button"
                        onClick={() => setChartMetric(cm.id)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${chartMetric === cm.id ? "bg-[#D4AF37] text-[#0B0B0B]" : "text-[#A8A29E]"}`}
                      >
                        {cm.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className={`grid gap-2 pt-2 items-end h-40 ${intelMetrics.slicedSeries.length === 7 ? "grid-cols-7" : "grid-cols-6"}`}>
                {intelMetrics.slicedSeries.map((m) => {
                  const totalVal =
                    chartMetric === "clp"
                      ? m.regSales + m.guestSales
                      : chartMetric === "units"
                        ? m.regUnits + m.guestUnits
                        : m.totalRegistered;
                  const hPct = Math.max(12, Math.round((totalVal / intelMetrics.maxSeriesVal) * 100));
                  const regSharePct =
                    chartMetric === "clp"
                      ? Math.round((m.regSales / Math.max(1, totalVal)) * 100)
                      : chartMetric === "units"
                        ? Math.round((m.regUnits / Math.max(1, totalVal)) * 100)
                        : 100;
                  const topLabel =
                    chartMetric === "clp"
                      ? `$${Math.round(totalVal / 1000)}k`
                      : chartMetric === "units"
                        ? `${totalVal} u`
                        : `${m.totalRegistered}`;
                  return (
                    <div key={m.label} className="flex flex-col items-center gap-1 h-full justify-end">
                      <span className="text-[10px] font-semibold text-[#D4AF37] tabular-nums">{topLabel}</span>
                      <div className="w-full max-w-[36px] rounded-t overflow-hidden flex flex-col justify-end bg-[#1F1C18]" style={{ height: `${hPct}%` }}>
                        {chartMetric === "registrations" ? (
                          <div className="w-full h-full bg-[#D4AF37]/85" />
                        ) : (
                          <>
                            <div className="w-full bg-amber-400" style={{ height: `${100 - regSharePct}%` }} />
                            <div className="w-full bg-[#4ADE80]" style={{ height: `${regSharePct}%` }} />
                          </>
                        )}
                      </div>
                      <span className="text-[9.5px] text-[#A8A29E] text-center leading-tight">
                        {m.label}
                        {chartMetric === "registrations" && <span className="block text-[#4ADE80]">+{m.newRegistered}</span>}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={`${CARD} min-w-0 p-4 lg:col-span-5 space-y-3`}>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">Ventas y Calidad: Registrados vs. Invitados</p>
              <div className="space-y-2 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
                <div className="flex justify-between">
                  <span className="font-semibold text-[#4ADE80]">Registrados ({intelMetrics.regOrders} ped.)</span>
                  <span className="font-semibold text-[#FFFFFF] tabular-nums">{formatPrice(intelMetrics.regSales)} ({intelMetrics.regPct}%)</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#161616] overflow-hidden flex">
                  <div className="h-full bg-[#4ADE80] transition-all" style={{ width: `${intelMetrics.regPct}%` }} />
                  <div className="h-full bg-amber-400 transition-all" style={{ width: `${intelMetrics.guestPct}%` }} />
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-amber-300">Invitados / Sin cuenta ({intelMetrics.guestOrders} ped.)</span>
                  <span className="font-semibold text-[#FFFFFF] tabular-nums">{formatPrice(intelMetrics.guestSales)} ({intelMetrics.guestPct}%)</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2.5">
                  <p className="text-[10px] uppercase text-[#A8A29E]">Calidad registrados</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#4ADE80] tabular-nums">{intelMetrics.regQualityPct}% recompran</p>
                  <p className="text-[10px] text-[#A8A29E]">{intelMetrics.regRepeatCount} con 2+ ped. · {intelMetrics.regOneTimeCount} solo 1</p>
                </div>
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5">
                  <p className="text-[10px] uppercase text-amber-200/80">Venta fuera de Club</p>
                  <p className="mt-0.5 text-sm font-semibold text-amber-300 tabular-nums">{formatPrice(intelMetrics.guestSales)}</p>
                  <p className="text-[10px] text-amber-200/80">Si conviertes 30%: +{Math.max(1, Math.round(intelMetrics.guestCount * 0.3))} cuentas</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bloque 2: Motor RFM Comparativo (Barras Duales % Clientes vs % Ingresos) + 5 Tarjetas + Recencia */}
          <div className="space-y-3 text-xs">
            <div className={`${CARD} p-4 space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">Motor RFM: % Clientes vs. % Ingresos por Segmento (clic para filtrar)</p>
                <div className="flex items-center gap-3 text-[10.5px]">
                  <span className="flex items-center gap-1 text-[#F5F1E6]"><span className="inline-block h-2 w-2 rounded-full bg-[#F5F1E6]" /> % Clientes</span>
                  <span className="flex items-center gap-1 text-[#D4AF37]"><span className="inline-block h-2 w-2 rounded-full bg-[#D4AF37]" /> % Ingresos</span>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-5">
                {rfmDistribution.map((seg) => {
                  const selected = intelSeg === seg.key;
                  return (
                    <button
                      key={seg.key}
                      type="button"
                      onClick={() => setIntelSeg(selected ? "Todos" : seg.key)}
                      className={`rounded-xl border p-3.5 space-y-2 text-left transition ${FOCUS} ${
                        selected ? "border-[#D4AF37] bg-[#1D1A14] ring-1 ring-[#D4AF37]" : "border-[#2E2820] bg-[#0B0B0B] hover:border-[#D4AF37]/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <AdminStatusBadge label={seg.key} tone={rfmTone(seg.key)} />
                        <span className="font-semibold text-[#D4AF37] tabular-nums">{seg.sharePct}% ing.</span>
                      </div>
                      <div className="space-y-1">
                        <div className="h-1.5 rounded-full bg-[#161616] overflow-hidden">
                          <div className="h-full bg-[#F5F1E6]" style={{ width: `${seg.clientSharePct}%` }} />
                        </div>
                        <div className="h-1.5 rounded-full bg-[#161616] overflow-hidden">
                          <div className="h-full bg-[#D4AF37]" style={{ width: `${seg.sharePct}%` }} />
                        </div>
                      </div>
                      <p className="text-lg font-semibold text-[#FFFFFF] tabular-nums">{seg.count} <span className="text-[11px] font-normal text-[#A8A29E]">({seg.clientSharePct}%)</span></p>
                      <p className="text-[10.5px] text-[#A8A29E]">LTV {formatPrice(seg.avgLtv)}</p>
                      <p className="border-t border-[#2E2820] pt-1.5 text-[10px] text-[#F5F1E6]">{seg.action}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {recencyBuckets.map((rb) => {
                const selected = intelRecency === rb.id;
                return (
                  <button
                    key={rb.id}
                    type="button"
                    onClick={() => setIntelRecency(selected ? "Todos" : rb.id)}
                    className={`${CARD} flex items-center justify-between px-4 py-3 text-left transition ${FOCUS} ${selected ? "border-[#D4AF37] ring-1 ring-[#D4AF37]" : "hover:border-[#D4AF37]/50"}`}
                  >
                    <span className="text-[#A8A29E]">{rb.label}</span>
                    <strong className="text-base text-[#FFFFFF] tabular-nums">{rb.count}</strong>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bloque 3: Top 10 Clientes / Historial / MBA + Feed Lateral de Alertas de Fuga */}
          <div className="grid gap-4 lg:grid-cols-12 text-xs">
            <div className="min-w-0 lg:col-span-8 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => setBottomSubTab("ranking")} className={`rounded-full px-3.5 py-1.5 font-medium ${FOCUS} ${bottomSubTab === "ranking" ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#161616] text-[#F5F1E6]"}`}>
                    Top 10 Clientes ({top10Clients.length} de {intelClients.length})
                  </button>
                  <button type="button" onClick={() => setBottomSubTab("historial")} className={`rounded-full px-3.5 py-1.5 font-medium ${FOCUS} ${bottomSubTab === "historial" ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#161616] text-[#F5F1E6]"}`}>
                    Historial Compras ({filteredOrdersHistory.length})
                  </button>
                  <button type="button" onClick={() => setBottomSubTab("mba")} className={`rounded-full px-3.5 py-1.5 font-medium ${FOCUS} ${bottomSubTab === "mba" ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#161616] text-[#F5F1E6]"}`}>
                    Afinidad (MBA)
                  </button>
                </div>
                {bottomSubTab === "ranking" && (
                  <select aria-label="Ordenar Top 10" value={rankSortBy} onChange={(e) => setRankSortBy(e.target.value as "clp" | "units")} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1 text-[#FFFFFF] ${FOCUS}`}>
                    <option value="clp">Ordenar: Venta (CLP)</option>
                    <option value="units">Ordenar: Pedidos / Unidades</option>
                  </select>
                )}
              </div>

              {bottomSubTab === "ranking" && (
                <div className={`${CARD} overflow-x-auto`}>
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
                      <tr>
                        <th className="px-3 py-2.5">#</th>
                        <th className="px-3 py-2.5">Cliente</th>
                        <th className="px-3 py-2.5">RFM</th>
                        <th className="px-3 py-2.5">Salud</th>
                        <th className="px-3 py-2.5">Depto. · Cat.</th>
                        <th className="px-3 py-2.5">Ped.</th>
                        <th className="px-3 py-2.5 text-right">LTV</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2E2820]">
                      {top10Clients.map((c, idx) => {
                        const days = c.daysSinceLastOrder ?? 10;
                        const freq = c.avgFrequencyDays ?? 15;
                        const isCooling = days > freq * 1.4;
                        return (
                          <tr key={c.id} onClick={() => setDrawerClient({ ...c })} className="cursor-pointer hover:bg-[#1C1915]">
                            <td className="px-3 py-2.5 font-semibold text-[#D4AF37]">{idx + 1}</td>
                            <td className="px-3 py-2.5">
                              <p className="font-semibold text-[#FFFFFF]">{c.name}</p>
                              <p className="text-[10.5px] text-[#A8A29E]">{c.isRegistered === false ? "Invitado" : "Registrado"} · {c.rfmScore ?? "R3·F3·M3"}</p>
                            </td>
                            <td className="px-3 py-2.5"><AdminStatusBadge label={normalizeSeg(c.segment)} tone={rfmTone(c.segment)} /></td>
                            <td className="px-3 py-2.5">
                              <AdminStatusBadge label={isCooling ? `Enfriándose (${days}d)` : `Saludable (${days}d)`} tone={isCooling ? "warning" : "success"} />
                            </td>
                            <td className="px-3 py-2.5 text-[#F5F1E6]">{c.favoriteDepartment ?? "Panadería"} · <span className="text-[#A8A29E]">{c.favoriteCategory ?? "Panes"}</span></td>
                            <td className="px-3 py-2.5 tabular-nums">{c.orders}</td>
                            <td className="px-3 py-2.5 text-right font-semibold text-[#D4AF37] tabular-nums">{formatPrice(c.totalSpent)}</td>
                          </tr>
                        );
                      })}
                      {top10Clients.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-3 py-6 text-center text-[#A8A29E]">No hay clientes para esa combinación de filtros.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {bottomSubTab === "historial" && (
                <div className={`${CARD} overflow-x-auto`}>
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
                      <tr>
                        <th className="px-3 py-2.5">Pedido</th>
                        <th className="px-3 py-2.5">Cliente</th>
                        <th className="px-3 py-2.5">Productos</th>
                        <th className="px-3 py-2.5">Pago</th>
                        <th className="px-3 py-2.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2E2820]">
                      {filteredOrdersHistory.map((o) => (
                        <tr key={o.id} className="hover:bg-[#1C1915]">
                          <td className="px-3 py-2.5 font-semibold text-[#D4AF37]">{o.orderNumber} <span className="block text-[10px] font-normal text-[#A8A29E]">{o.createdAt}</span></td>
                          <td className="px-3 py-2.5 text-[#FFFFFF]">{o.customer}</td>
                          <td className="px-3 py-2.5 text-[#F5F1E6]">{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</td>
                          <td className="px-3 py-2.5 text-[#A8A29E]">{o.paymentMethod}</td>
                          <td className="px-3 py-2.5 text-right font-semibold text-[#FFFFFF] tabular-nums">{formatPrice(o.total)}</td>
                        </tr>
                      ))}
                      {filteredOrdersHistory.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-3 py-6 text-center text-[#A8A29E]">Sin pedidos recientes para los clientes filtrados.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {bottomSubTab === "mba" && (
                <div className={`${CARD} p-4 space-y-2`}>
                  <p className="font-semibold text-[#FFFFFF]">Pares de productos más comprados juntos (N ≥ 20)</p>
                  {REYOS2_MBA_RULES.map((r) => (
                    <div key={r.pair} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2">
                      <span className="text-[#F5F1E6]">{r.pair} <span className="text-[#A8A29E]">(N={r.sampleSize})</span></span>
                      <span className="font-semibold text-[#D4AF37]">Soporte {r.support} · Lift {r.lift}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Feed Lateral de Alertas Accionables (21st.dev Dashboard 2 pattern) */}
            <div className={`${CARD} min-w-0 p-4 lg:col-span-4 space-y-3`}>
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">Alertas de Fuga y Oportunidad</p>
                <span className="rounded-full bg-[#2E2820] px-2 py-0.5 text-[10px] text-[#F5F1E6]">{alertsFeed.length}</span>
              </div>
              <div className="space-y-2">
                {alertsFeed.map((al) => (
                  <button
                    key={al.id}
                    type="button"
                    onClick={() => setDrawerClient({ ...al.client })}
                    className={`w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3 text-left transition hover:border-[#D4AF37]/60 ${FOCUS}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <AdminStatusBadge label={al.tone === "gold" ? "Convertir" : "Rescatar"} tone={al.tone} />
                      <span className="text-[10px] text-[#D4AF37]">Abrir Ficha 360° →</span>
                    </div>
                    <p className="mt-1.5 font-semibold text-[#FFFFFF]">{al.title}</p>
                    <p className="text-[11px] text-[#A8A29E]">{al.detail}</p>
                  </button>
                ))}
                {alertsFeed.length === 0 && (
                  <p className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3 text-[#A8A29E]">
                    Sin alertas de fuga en el filtro actual.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER FICHA 360° DEL CLIENTE */}
      {drawerClient && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Ficha 360 del cliente" onClick={() => setDrawerClient(null)}>
          <div className="flex h-full w-full max-w-xl flex-col border-l border-[#2E2820] bg-[#121212] text-[#F5F1E6] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#2E2820] px-5 py-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#D4AF37]">
                  Ficha 360° · {drawerClient.isRegistered === false ? "Invitado" : "Registrado"} · {drawerClient.acquisitionChannel ?? "Web Orgánico"}
                </p>
                <h2 className="font-[family-name:var(--font-instrument-serif)] text-2xl text-[#FFFFFF]">{drawerClient.name}</h2>
              </div>
              <button type="button" onClick={() => setDrawerClient(null)} className="rounded-lg border border-[#2E2820] px-3 py-1 text-xs text-[#A8A29E]">Cerrar</button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2.5">
                  <p className="text-[10px] uppercase text-[#A8A29E]">LTV Total</p>
                  <p className="mt-1 text-sm font-semibold text-[#D4AF37] tabular-nums">{formatPrice(drawerClient.totalSpent)}</p>
                </div>
                <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2.5">
                  <p className="text-[10px] uppercase text-[#A8A29E]">Puntaje RFM</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-[#FFFFFF]">{drawerClient.rfmScore ?? "R3·F3·M3"}</p>
                </div>
                <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2.5">
                  <p className="text-[10px] uppercase text-[#A8A29E]">Frecuencia</p>
                  <p className="mt-1 text-sm font-semibold text-[#FFFFFF] tabular-nums">c/{drawerClient.avgFrequencyDays ?? 15}d</p>
                </div>
                <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2.5">
                  <p className="text-[10px] uppercase text-[#A8A29E]">Puntos Club</p>
                  <p className="mt-1 text-sm font-semibold text-[#4ADE80] tabular-nums">{drawerClient.points} pts</p>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4">
                <p className="font-semibold text-[#D4AF37]">Datos CRM editables</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[#A8A29E]">Nombre *</label>
                    <input aria-label="Nombre cliente CRM" value={drawerClient.name} onChange={(e) => setDrawerClient({ ...drawerClient, name: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                  </div>
                  <div>
                    <label className="text-[#A8A29E]">Teléfono *</label>
                    <input aria-label="Teléfono cliente CRM" value={drawerClient.phone} onChange={(e) => setDrawerClient({ ...drawerClient, phone: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                  </div>
                </div>
                <div>
                  <label className="text-[#A8A29E]">Nota interna CRM</label>
                  <input aria-label="Nota CRM" placeholder="Preferencias, alergias o recordatorio comercial..." value={drawerClient.crmNote ?? ""} onChange={(e) => setDrawerClient({ ...drawerClient, crmNote: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-[#FFFFFF]">Historial de pedidos recientes ({drawerOrders.length})</p>
                {drawerOrders.map((o) => (
                  <div key={o.id} className="flex items-center justify-between rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2">
                    <div>
                      <p className="font-semibold text-[#D4AF37]">{o.orderNumber} · {o.createdAt}</p>
                      <p className="text-[11px] text-[#A8A29E]">{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</p>
                    </div>
                    <span className="font-semibold text-[#FFFFFF] tabular-nums">{formatPrice(o.total)}</span>
                  </div>
                ))}
                {drawerOrders.length === 0 && (
                  <p className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[#A8A29E]">
                    {drawerClient.orders} compras históricas registradas · Favorito: {drawerClient.favoriteDepartment ?? "Panadería"}.
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#2E2820] bg-[#0B0B0B] px-5 py-3 text-xs">
              <button type="button" onClick={() => setDrawerClient(null)} className="rounded-full border border-[#2E2820] px-4 py-1.5 text-[#F5F1E6]">Cancelar</button>
              <button type="button" disabled={!canEdit || !drawerClient.name.trim()} onClick={saveDrawerClient} className="rounded-full bg-[#D4AF37] px-5 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40">
                Guardar ficha
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
