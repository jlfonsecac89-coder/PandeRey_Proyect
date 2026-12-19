"use client";

import { useMemo, useState } from "react";
import { AdminStatusBadge, type SemanticTone } from "@/components/preview/admin/AdminStatusBadge";
import type { DemoCampaign, DemoStoreItem } from "@/components/preview/admin/Reyos2SecondaryModules";
import { formatPrice } from "@/lib/preview/demo-data";
import type { CampaignDayConfig, ReservationState, Reyos2Reservation } from "@/lib/preview/reyos2-demo-data";
import type { ExtendedCatalogProduct } from "@/lib/preview/reyos-store";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";
const CARD = "rounded-xl border border-[#2E2820] bg-[#161616]";

function occupiesQuota(r: ReservationState): boolean {
  return r === "Activa" || r === "Reprogramada" || r === "Pendiente de pago";
}

function campTone(status: DemoCampaign["status"]): SemanticTone {
  if (status === "Activa") return "success";
  if (status === "Programada") return "process";
  if (status === "Pausada") return "warning";
  return "error";
}

type CampTab = "gestion" | "detalle_dia" | "rendimiento";

export function ReyosCampanasModule({
  campaigns,
  setCampaigns,
  products,
  stores,
  days,
  setDays,
  reservations,
  setReservations,
  campaignProducts = ["Pan de Jamón Clásico", "Pan de Jamón Hojaldre"],
  canEdit,
  onGoToRetiros,
  logAudit,
}: {
  campaigns: DemoCampaign[];
  setCampaigns: React.Dispatch<React.SetStateAction<DemoCampaign[]>>;
  products: ExtendedCatalogProduct[];
  stores: DemoStoreItem[];
  days: CampaignDayConfig[];
  setDays: React.Dispatch<React.SetStateAction<CampaignDayConfig[]>>;
  reservations: Reyos2Reservation[];
  setReservations: React.Dispatch<React.SetStateAction<Reyos2Reservation[]>>;
  campaignProducts?: string[];
  canEdit: boolean;
  onGoToRetiros: (date: CampaignDayConfig["date"]) => void;
  logAudit: (module: string, action: string, prev: string, next: string, reason?: string) => void;
}) {
  const [tab, setTab] = useState<CampTab>("gestion");
  const [drawerCamp, setDrawerCamp] = useState<DemoCampaign | null>(null);
  const [selectedCampId, setSelectedCampId] = useState<string>(campaigns[0]?.id ?? "");

  // Filtros y modales de Pestaña 2 (Detalle por día: Cupos y Producción + Reserva Manual)
  const [dayFilter, setDayFilter] = useState<string>("Todas");
  const [capModalOpen, setCapModalOpen] = useState(false);
  const [capDate, setCapDate] = useState<CampaignDayConfig["date"]>(days[0]?.date ?? "2026-12-22");
  const [capDelta, setCapDelta] = useState(5);
  const [capReason, setCapReason] = useState("");
  const [lastCreatedBanner, setLastCreatedBanner] = useState<{ label: string; date: CampaignDayConfig["date"] } | null>(null);

  const [manualOpen, setManualOpen] = useState(false);
  const [mFirstName, setMFirstName] = useState("");
  const [mLastName, setMLastName] = useState("");
  const [mPhone, setMPhone] = useState("");
  const [mEmail, setMEmail] = useState("");
  const [mPickupDate, setMPickupDate] = useState<CampaignDayConfig["date"]>(days[0]?.date ?? "2026-12-22");
  const [mProduct, setMProduct] = useState(campaignProducts[0] ?? "Pan de Jamón Clásico");
  const [mUnits, setMUnits] = useState(2);
  const [mSlot, setMSlot] = useState("10:00");
  const [mPayMode, setMPayMode] = useState<"awaiting" | "prepaid">("awaiting");
  const [mOverReason, setMOverReason] = useState("Reserva previa al lanzamiento de la app");
  const [mConfirmOver, setMConfirmOver] = useState(false);

  const activeCamp = campaigns.find((c) => c.id === selectedCampId) ?? campaigns[0];
  const campReservations = useMemo(() => reservations.filter((r) => (r.origin ?? "Campaña") === "Campaña"), [reservations]);

  const openNewDrawer = () => {
    setDrawerCamp({
      id: `camp-${Date.now()}`,
      name: "",
      startDate: "2026-12-10",
      endDate: "2026-12-23",
      pickupStartDate: "2026-12-22",
      pickupEndDate: "2026-12-24",
      requiresReservation: true,
      maxUnitsPerReservation: 4,
      storeName: stores[0]?.name ?? "Todas las sucursales",
      quotaMode: "daily",
      dailyQuota: 20,
      status: "Programada",
      productNames: products[0] ? [products[0].name] : [],
      totalQuota: 60,
      reservedCount: 0,
    });
  };

  const saveDrawerCampaign = () => {
    if (!drawerCamp || !drawerCamp.name.trim()) return;
    const clean: DemoCampaign = {
      ...drawerCamp,
      name: drawerCamp.name.trim(),
      totalQuota:
        drawerCamp.quotaMode === "daily"
          ? (drawerCamp.dailyQuota ?? 20) * 3
          : drawerCamp.totalQuota,
    };
    const exists = campaigns.some((c) => c.id === clean.id);
    setCampaigns((prev) => (exists ? prev.map((c) => (c.id === clean.id ? clean : c)) : [clean, ...prev]));
    logAudit(
      "Campañas",
      exists ? "Editó campaña" : "Creó campaña",
      exists ? clean.name : "Nueva",
      `${clean.name} (${clean.status} · ${clean.productNames.length} prod.)`
    );
    setSelectedCampId(clean.id);
    setDrawerCamp(null);
  };

  const daySummaryRows = useMemo(() => {
    return days
      .filter((d) => dayFilter === "Todas" || d.date === dayFilter)
      .map((d) => {
        const rows = campReservations.filter((r) => r.pickupDate === d.date);
        const activeRows = rows.filter((r) => occupiesQuota(r.reservationStatus));
        const occupiedUnits = activeRows.reduce((s, r) => s + r.units, 0);
        const effectiveQuota = d.originalQuota + d.authorizedExtra;
        const availableUnits = Math.max(0, effectiveQuota - occupiedUnits);
        const occupancyPct = effectiveQuota > 0 ? Math.round((occupiedUnits / effectiveQuota) * 100) : 0;
        const prodMap = new Map<string, number>();
        for (const r of activeRows) {
          prodMap.set(r.productsLabel, (prodMap.get(r.productsLabel) ?? 0) + r.units);
        }
        return {
          ...d,
          ordersCount: activeRows.length,
          occupiedUnits,
          effectiveQuota,
          availableUnits,
          occupancyPct,
          productsBreakdown: [...prodMap.entries()].map(([name, units]) => ({ name, units })),
        };
      });
  }, [days, campReservations, dayFilter]);

  const capacityTotals = useMemo(() => {
    const originalQuota = daySummaryRows.reduce((s, d) => s + d.originalQuota, 0);
    const authorizedExtra = daySummaryRows.reduce((s, d) => s + d.authorizedExtra, 0);
    const effectiveQuota = originalQuota + authorizedExtra;
    const occupiedUnits = daySummaryRows.reduce((s, d) => s + d.occupiedUnits, 0);
    const availableUnits = Math.max(0, effectiveQuota - occupiedUnits);
    const occupancyPct = effectiveQuota > 0 ? Math.round((occupiedUnits / effectiveQuota) * 100) : 0;

    const prodMap = new Map<string, number>();
    for (const d of daySummaryRows) {
      for (const p of d.productsBreakdown) {
        prodMap.set(p.name, (prodMap.get(p.name) ?? 0) + p.units);
      }
    }
    return {
      originalQuota,
      authorizedExtra,
      effectiveQuota,
      occupiedUnits,
      availableUnits,
      occupancyPct,
      productsBreakdown: [...prodMap.entries()].map(([name, units]) => ({ name, units })),
    };
  }, [daySummaryRows]);

  const targetDayCfg = days.find((d) => d.date === mPickupDate) ?? days[0];
  const targetDayRows = campReservations.filter((r) => r.pickupDate === mPickupDate);
  const targetOccupied = targetDayRows.filter((r) => occupiesQuota(r.reservationStatus)).reduce((s, r) => s + r.units, 0);
  const targetAvailable = Math.max(0, targetDayCfg.originalQuota + targetDayCfg.authorizedExtra - targetOccupied);
  const needsOverQuota = mUnits > targetAvailable;

  const perf = useMemo(() => {
    const valid = campReservations.filter((r) => r.reservationStatus !== "Cancelada");
    const totalUnits = valid.reduce((s, r) => s + r.units, 0);
    const deliveredUnits = valid.filter((r) => r.orderStatus === "Entregado").reduce((s, r) => s + r.units, 0);
    const totalSales = valid.reduce((s, r) => s + r.orderTotal, 0);
    const paidSales = valid.reduce((s, r) => s + r.paidAmount, 0);
    const uniqueClients = new Set(valid.map((r) => r.email.toLowerCase())).size;
    const avgUnitsPerOrder = valid.length > 0 ? (totalUnits / valid.length).toFixed(1) : "0";
    const avgTicketPerClient = uniqueClients > 0 ? Math.round(totalSales / uniqueClients) : 0;

    const byStatus = {
      pagados: campReservations.filter((r) => r.paymentStatus === "Aprobado").length,
      pendientes: campReservations.filter((r) => r.paymentStatus === "Pendiente de pago" || r.paymentStatus === "En verificación").length,
      entregados: campReservations.filter((r) => r.orderStatus === "Entregado").length,
      cancelados: campReservations.filter((r) => r.reservationStatus === "Cancelada").length,
    };

    const byProduct = new Map<string, { units: number; sales: number }>();
    for (const r of valid) {
      const cur = byProduct.get(r.productsLabel) ?? { units: 0, sales: 0 };
      byProduct.set(r.productsLabel, { units: cur.units + r.units, sales: cur.sales + r.orderTotal });
    }

    return {
      totalUnits,
      deliveredUnits,
      totalSales,
      paidSales,
      uniqueClients,
      avgUnitsPerOrder,
      avgTicketPerClient,
      byStatus,
      byProduct: [...byProduct.entries()].map(([name, v]) => ({ name, ...v })),
    };
  }, [reservations]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">04 · Comercial y Marketing</p>
          <h1 className="font-[family-name:var(--font-instrument-serif)] text-3xl text-[#F5F1E6]">Campañas</h1>
        </div>
        <button
          type="button"
          disabled={!canEdit}
          onClick={openNewDrawer}
          className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-xs font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
        >
          + Nueva campaña
        </button>
      </div>

      {/* 3 Pestañas */}
      <div className="flex flex-wrap gap-2 border-b border-[#2E2820] pb-2 text-xs">
        {(
          [
            { id: "gestion", label: `Gestión de campañas (${campaigns.length})` },
            { id: "detalle_dia", label: `Detalle por día (${days.length} fechas)` },
            { id: "rendimiento", label: "Rendimiento de campañas" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3.5 py-1.5 font-medium ${FOCUS} ${
              tab === t.id ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#161616] text-[#F5F1E6]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* PESTAÑA 1: GESTIÓN DE CAMPAÑAS */}
      {tab === "gestion" && (
        <div className="grid gap-4 md:grid-cols-2">
          {campaigns.map((c) => {
            const pct = c.totalQuota > 0 ? Math.min(100, Math.round((c.reservedCount / c.totalQuota) * 100)) : 0;
            return (
              <div key={c.id} className={`${CARD} p-5 space-y-3`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[#FFFFFF]">{c.name}</h2>
                    <p className="text-xs text-[#A8A29E]">
                      Sucursal: {c.storeName ?? "San Diego 699"} · {c.requiresReservation === false ? "Venta directa" : `Reserva máx. ${c.maxUnitsPerReservation ?? 4} unid.`}
                    </p>
                  </div>
                  <AdminStatusBadge label={c.status} tone={campTone(c.status)} />
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3 text-xs">
                  <div>
                    <p className="text-[10px] uppercase text-[#A8A29E]">Agendar reservas</p>
                    <p className="text-[#F5F1E6]">{c.startDate} → {c.endDate}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#A8A29E]">Retiro de productos</p>
                    <p className="text-[#D4AF37]">{c.pickupStartDate ?? "2026-12-22"} → {c.pickupEndDate ?? "2026-12-24"}</p>
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#A8A29E]">Cupo ({c.quotaMode === "general" ? "General" : "Por día"})</span>
                    <span className="font-semibold text-[#F5F1E6] tabular-nums">{c.reservedCount} / {c.totalQuota} unid. ({pct}%)</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#0B0B0B]">
                    <div className="h-1.5 rounded-full bg-[#D4AF37]" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="pt-1 text-[11px] text-[#B2A996]">
                    Productos: <strong className="text-[#F5F1E6]">{c.productNames.join(", ") || "Sin productos"}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[#2E2820] pt-3 text-xs">
                  <button type="button" disabled={!canEdit} onClick={() => setDrawerCamp(c)} className={`rounded-full border border-[#D4AF37]/60 px-3 py-1 text-[#D4AF37] disabled:opacity-40 ${FOCUS}`}>
                    Editar
                  </button>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => {
                      const nextStatus: DemoCampaign["status"] = c.status === "Activa" ? "Pausada" : "Activa";
                      setCampaigns((prev) => prev.map((x) => (x.id === c.id ? { ...x, status: nextStatus } : x)));
                      logAudit("Campañas", "Cambió estado", `${c.name}: ${c.status}`, nextStatus);
                    }}
                    className={`rounded-full border border-[#2E2820] px-3 py-1 text-[#F5F1E6] disabled:opacity-40 ${FOCUS}`}
                  >
                    {c.status === "Activa" ? "Pausar" : "Activar"}
                  </button>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => {
                      const copy: DemoCampaign = {
                        ...c,
                        id: `camp-${Date.now()}`,
                        name: `${c.name} (Copia)`,
                        status: "Programada",
                        reservedCount: 0,
                      };
                      setCampaigns((prev) => [copy, ...prev]);
                      logAudit("Campañas", "Duplicó campaña", c.name, copy.name);
                    }}
                    className={`rounded-full border border-[#2E2820] px-3 py-1 text-[#F5F1E6] disabled:opacity-40 ${FOCUS}`}
                  >
                    Duplicar
                  </button>
                  <button type="button" onClick={() => { setSelectedCampId(c.id); setTab("rendimiento"); }} className={`rounded-full border border-[#2E2820] px-3 py-1 text-[#D4AF37] ${FOCUS}`}>
                    Ver rendimiento →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* PESTAÑA 2: DETALLE POR DÍA (CUPOS, PRODUCCIÓN Y CARGA MANUAL DE CAMPAÑA) */}
      {tab === "detalle_dia" && (
        <div className="space-y-4">
          {/* Barra de filtro de fecha + Acciones de Campaña */}
          <div className={`${CARD} flex flex-wrap items-center justify-between gap-2 p-3 text-xs`}>
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label="Filtrar fecha detalle" value={dayFilter} onChange={(e) => setDayFilter(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                <option value="Todas">Todas las fechas de campaña</option>
                {days.map((d) => <option key={d.date} value={d.date}>{d.date} ({d.label})</option>)}
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => {
                  setCapDate((dayFilter !== "Todas" ? dayFilter : days[0]?.date ?? "2026-12-22") as CampaignDayConfig["date"]);
                  setCapModalOpen(true);
                }}
                className={`rounded-full border border-[#D4AF37]/50 px-3.5 py-1.5 text-xs text-[#D4AF37] disabled:opacity-40 ${FOCUS}`}
              >
                Modificar capacidad
              </button>
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => {
                  const defaultDate = (dayFilter !== "Todas" ? dayFilter : days[0]?.date ?? "2026-12-22") as CampaignDayConfig["date"];
                  const cfg = days.find((d) => d.date === defaultDate) ?? days[0];
                  setMPickupDate(defaultDate);
                  setMProduct(campaignProducts[0] ?? "Pan de Jamón Clásico");
                  setMSlot(cfg?.slots[0] ?? "10:00");
                  setMConfirmOver(false);
                  setManualOpen(true);
                }}
                className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-xs font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
              >
                + Cargar reserva (Pre-App / Manual)
              </button>
            </div>
          </div>

          {lastCreatedBanner && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
              <span>{lastCreatedBanner.label}</span>
              <button type="button" onClick={() => onGoToRetiros(lastCreatedBanner.date)} className="rounded-full bg-[#D4AF37] px-3 py-1 font-semibold text-[#0B0B0B]">
                Ver en Retiros por día →
              </button>
            </div>
          )}

          {/* 2 Bloques superiores: Capacidad / Cupos + Producción comprometida por producto */}
          <div className="grid gap-3 lg:grid-cols-2 text-xs">
            <div className={`${CARD} p-4 space-y-2.5`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                  1. Capacidad de Campaña ({dayFilter === "Todas" ? "Total campaña" : dayFilter})
                </span>
                <span className="font-semibold text-[#F5F1E6] tabular-nums">{capacityTotals.occupancyPct}% ocupado</span>
              </div>
              <div className="h-2 rounded-full bg-[#0B0B0B]">
                <div className={`h-2 rounded-full ${capacityTotals.occupancyPct >= 100 ? "bg-amber-400" : "bg-[#D4AF37]"}`} style={{ width: `${Math.min(100, capacityTotals.occupancyPct)}%` }} />
              </div>
              <div className="grid grid-cols-4 gap-2 pt-1 text-center">
                <div><p className="font-semibold text-[#FFFFFF] tabular-nums">{capacityTotals.originalQuota}</p><p className="text-[10px] text-[#A8A29E]">Original</p></div>
                <div><p className="font-semibold text-[#D4AF37] tabular-nums">+{capacityTotals.authorizedExtra}</p><p className="text-[10px] text-[#A8A29E]">Extra aut.</p></div>
                <div><p className="font-semibold text-[#FFFFFF] tabular-nums">{capacityTotals.occupiedUnits}/{capacityTotals.effectiveQuota}</p><p className="text-[10px] text-[#A8A29E]">Reservadas</p></div>
                <div><p className="font-semibold text-[#4ADE80] tabular-nums">{capacityTotals.availableUnits}</p><p className="text-[10px] text-[#A8A29E]">Disponibles</p></div>
              </div>
            </div>

            <div className={`${CARD} p-4 space-y-2`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">2. Producción comprometida por producto</span>
                <span className="text-[10px] text-[#A8A29E]">Para planificación de obrador</span>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {capacityTotals.productsBreakdown.map((pb) => (
                  <div key={pb.name} className="flex items-center justify-between rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5">
                    <span className="truncate text-[#F5F1E6]">{pb.name}</span>
                    <strong className="ml-2 text-[#D4AF37] tabular-nums">{pb.units} unid.</strong>
                  </div>
                ))}
                {capacityTotals.productsBreakdown.length === 0 && (
                  <p className="text-[#A8A29E]">Sin unidades reservadas en el período seleccionado.</p>
                )}
              </div>
            </div>
          </div>

          {/* Matriz de Cupos y Producción por Fecha (sin duplicar tabla de mesón) */}
          <div className={`${CARD} overflow-x-auto`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
                <tr>
                  <th className="px-3 py-2.5">Fecha de retiro</th>
                  <th className="px-3 py-2.5">Cupo original</th>
                  <th className="px-3 py-2.5">Sobrecupo aut.</th>
                  <th className="px-3 py-2.5">Reservado / Efectivo</th>
                  <th className="px-3 py-2.5">Disponibles</th>
                  <th className="px-3 py-2.5">Ocupación</th>
                  <th className="px-3 py-2.5">Producción comprometida</th>
                  <th className="px-3 py-2.5 text-right">Mesón</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E2820]">
                {daySummaryRows.map((d) => (
                  <tr key={d.date} className="hover:bg-[#1C1915]">
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#FFFFFF]">{d.date}</p>
                      <p className="text-[11px] text-[#A8A29E]">{d.label} · {d.ordersCount} reservas</p>
                    </td>
                    <td className="px-3 py-2.5 tabular-nums text-[#F5F1E6]">{d.originalQuota} unid.</td>
                    <td className="px-3 py-2.5 tabular-nums text-[#D4AF37]">+{d.authorizedExtra}</td>
                    <td className="px-3 py-2.5 tabular-nums font-semibold text-[#FFFFFF]">{d.occupiedUnits} / {d.effectiveQuota}</td>
                    <td className="px-3 py-2.5 tabular-nums font-semibold text-[#4ADE80]">{d.availableUnits}</td>
                    <td className="px-3 py-2.5 tabular-nums">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${d.occupancyPct >= 100 ? "bg-amber-500/20 text-amber-300" : "bg-[#D4AF37]/15 text-[#D4AF37]"}`}>
                        {d.occupancyPct}%
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[#F5F1E6]">
                      {d.productsBreakdown.length > 0
                        ? d.productsBreakdown.map((p) => `${p.name} (${p.units})`).join(" · ")
                        : "Sin reservas"}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onGoToRetiros(d.date)}
                        className={`rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[11px] text-[#D4AF37] hover:bg-[#D4AF37]/10 ${FOCUS}`}
                      >
                        Ver entregas en Retiros →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PESTAÑA 3: RENDIMIENTO DE CAMPAÑAS */}
      {tab === "rendimiento" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 text-xs">
            <div className={`${CARD} p-4`}><p className="text-[10px] uppercase text-[#A8A29E]">Unidades totales</p><p className="mt-1 text-xl font-semibold text-[#FFFFFF]">{perf.totalUnits} <span className="text-xs text-[#4ADE80]">({perf.deliveredUnits} entr.)</span></p></div>
            <div className={`${CARD} p-4`}><p className="text-[10px] uppercase text-[#A8A29E]">Ventas totales</p><p className="mt-1 text-xl font-semibold text-[#D4AF37]">{formatPrice(perf.totalSales)}</p></div>
            <div className={`${CARD} p-4`}><p className="text-[10px] uppercase text-[#A8A29E]">Clientes activados</p><p className="mt-1 text-xl font-semibold text-[#FFFFFF]">{perf.uniqueClients}</p></div>
            <div className={`${CARD} p-4`}><p className="text-[10px] uppercase text-[#A8A29E]">Unidades prom. / pedido</p><p className="mt-1 text-xl font-semibold text-[#F5F1E6]">{perf.avgUnitsPerOrder}</p></div>
            <div className={`${CARD} p-4`}><p className="text-[10px] uppercase text-[#A8A29E]">Ticket prom. / cliente</p><p className="mt-1 text-xl font-semibold text-[#D4AF37]">{formatPrice(perf.avgTicketPerClient)}</p></div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 text-xs">
            <div className={`${CARD} p-4 space-y-2.5`}>
              <p className="font-semibold text-[#FFFFFF]">Clientes / Pedidos según estado ({activeCamp?.name})</p>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3"><p className="text-lg font-semibold text-[#4ADE80]">{perf.byStatus.pagados}</p><p className="text-[#A8A29E]">Pagados</p></div>
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3"><p className="text-lg font-semibold text-amber-300">{perf.byStatus.pendientes}</p><p className="text-[#A8A29E]">Pendientes / Verif.</p></div>
                <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3"><p className="text-lg font-semibold text-[#F5F1E6]">{perf.byStatus.entregados}</p><p className="text-[#A8A29E]">Entregados</p></div>
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3"><p className="text-lg font-semibold text-rose-300">{perf.byStatus.cancelados}</p><p className="text-[#A8A29E]">Cancelados</p></div>
              </div>
            </div>

            <div className={`${CARD} p-4 space-y-2.5`}>
              <p className="font-semibold text-[#FFFFFF]">Rendimiento por producto</p>
              {perf.byProduct.map((bp) => (
                <div key={bp.name} className="flex items-center justify-between rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2">
                  <span>{bp.name} ({bp.units} unid.)</span>
                  <span className="font-semibold text-[#D4AF37]">{formatPrice(bp.sales)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DRAWER CREAR / EDITAR CAMPAÑA COMPLETO */}
      {drawerCamp && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Editor de campaña" onClick={() => setDrawerCamp(null)}>
          <div className="flex h-full w-full max-w-xl flex-col border-l border-[#2E2820] bg-[#121212] text-[#F5F1E6] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#2E2820] px-5 py-4">
              <h2 className="font-[family-name:var(--font-instrument-serif)] text-2xl text-[#FFFFFF]">
                {campaigns.some((c) => c.id === drawerCamp.id) ? `Editar: ${drawerCamp.name}` : "Nueva campaña"}
              </h2>
              <button type="button" onClick={() => setDrawerCamp(null)} className="rounded-lg border border-[#2E2820] px-3 py-1 text-xs text-[#A8A29E]">Cerrar</button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[#B2A996]">Nombre de la campaña *</label>
                  <input aria-label="Nombre campaña" value={drawerCamp.name} onChange={(e) => setDrawerCamp({ ...drawerCamp, name: e.target.value })} placeholder="Ej. Día de la Madre 2026" className="mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[#FFFFFF]" />
                </div>
                <div>
                  <label className="text-[#B2A996]">Estado</label>
                  <select aria-label="Estado campaña" value={drawerCamp.status} onChange={(e) => setDrawerCamp({ ...drawerCamp, status: e.target.value as DemoCampaign["status"] })} className="mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[#FFFFFF]">
                    <option value="Programada">Programada</option>
                    <option value="Activa">Activa</option>
                    <option value="Pausada">Pausada</option>
                    <option value="Finalizada">Finalizada</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[#B2A996]">Sucursal donde aplica</label>
                  <select aria-label="Sucursal campaña" value={drawerCamp.storeName ?? "Todas las sucursales"} onChange={(e) => setDrawerCamp({ ...drawerCamp, storeName: e.target.value })} className="mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[#FFFFFF]">
                    <option value="Todas las sucursales">Todas las sucursales</option>
                    {stores.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[#B2A996]">Modalidad</label>
                  <select aria-label="Modalidad reserva" value={drawerCamp.requiresReservation === false ? "direct" : "reserve"} onChange={(e) => setDrawerCamp({ ...drawerCamp, requiresReservation: e.target.value === "reserve" })} className="mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[#FFFFFF]">
                    <option value="reserve">Con reserva programada</option>
                    <option value="direct">Venta directa sin reserva</option>
                  </select>
                </div>
              </div>

              {/* Ventana de reservas vs Ventana de retiros */}
              <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-3.5 space-y-3">
                <p className="font-semibold text-[#D4AF37]">Vigencia: Agendar vs Retiro</p>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="text-[#A8A29E]">Agendar desde</label><input type="date" aria-label="Agendar desde" value={drawerCamp.startDate} onChange={(e) => setDrawerCamp({ ...drawerCamp, startDate: e.target.value })} className="mt-1 w-full rounded border border-[#2E2820] bg-[#161616] px-2.5 py-1.5 text-[#FFFFFF]" /></div>
                  <div><label className="text-[#A8A29E]">Agendar hasta</label><input type="date" aria-label="Agendar hasta" value={drawerCamp.endDate} onChange={(e) => setDrawerCamp({ ...drawerCamp, endDate: e.target.value })} className="mt-1 w-full rounded border border-[#2E2820] bg-[#161616] px-2.5 py-1.5 text-[#FFFFFF]" /></div>
                  <div><label className="text-[#A8A29E]">Retiro desde</label><input type="date" aria-label="Retiro desde" value={drawerCamp.pickupStartDate ?? ""} onChange={(e) => setDrawerCamp({ ...drawerCamp, pickupStartDate: e.target.value })} className="mt-1 w-full rounded border border-[#2E2820] bg-[#161616] px-2.5 py-1.5 text-[#FFFFFF]" /></div>
                  <div><label className="text-[#A8A29E]">Retiro hasta</label><input type="date" aria-label="Retiro hasta" value={drawerCamp.pickupEndDate ?? ""} onChange={(e) => setDrawerCamp({ ...drawerCamp, pickupEndDate: e.target.value })} className="mt-1 w-full rounded border border-[#2E2820] bg-[#161616] px-2.5 py-1.5 text-[#FFFFFF]" /></div>
                </div>
              </div>

              {/* Cupo por día o general + Cantidad por reserva */}
              <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-3.5 space-y-3">
                <p className="font-semibold text-[#D4AF37]">Cupos y límites</p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[#A8A29E]">Tipo de cupo</label>
                    <select aria-label="Tipo de cupo" value={drawerCamp.quotaMode ?? "daily"} onChange={(e) => setDrawerCamp({ ...drawerCamp, quotaMode: e.target.value as "daily" | "general" })} className="mt-1 w-full rounded border border-[#2E2820] bg-[#161616] px-2 py-1.5 text-[#FFFFFF]">
                      <option value="daily">Cupo por día</option>
                      <option value="general">Cupo general</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[#A8A29E]">{drawerCamp.quotaMode === "general" ? "Cupo total" : "Unid. por día"}</label>
                    <input
                      type="number"
                      aria-label="Cupo cantidad"
                      value={drawerCamp.quotaMode === "general" ? drawerCamp.totalQuota : (drawerCamp.dailyQuota ?? 20)}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value) || 1);
                        setDrawerCamp(drawerCamp.quotaMode === "general" ? { ...drawerCamp, totalQuota: val } : { ...drawerCamp, dailyQuota: val });
                      }}
                      className="mt-1 w-full rounded border border-[#2E2820] bg-[#161616] px-2.5 py-1.5 text-[#FFFFFF]"
                    />
                  </div>
                  <div>
                    <label className="text-[#A8A29E]">Máx. / reserva</label>
                    <input type="number" aria-label="Máximo por reserva" value={drawerCamp.maxUnitsPerReservation ?? 4} onChange={(e) => setDrawerCamp({ ...drawerCamp, maxUnitsPerReservation: Math.max(1, Number(e.target.value) || 1) })} className="mt-1 w-full rounded border border-[#2E2820] bg-[#161616] px-2.5 py-1.5 text-[#FFFFFF]" />
                  </div>
                </div>
              </div>

              {/* Productos incluidos */}
              <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-3.5 space-y-2">
                <p className="font-semibold text-[#D4AF37]">Productos incluidos en la campaña</p>
                <div className="grid grid-cols-2 gap-2">
                  {products.map((p) => {
                    const checked = drawerCamp.productNames.includes(p.name);
                    return (
                      <label key={p.id} className="flex items-center gap-2 text-[#F5F1E6]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const nextNames = e.target.checked
                              ? [...drawerCamp.productNames, p.name]
                              : drawerCamp.productNames.filter((n) => n !== p.name);
                            setDrawerCamp({ ...drawerCamp, productNames: nextNames });
                          }}
                          className="accent-[#D4AF37]"
                        />
                        <span className="truncate">{p.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#2E2820] bg-[#0B0B0B] px-5 py-3 text-xs">
              <button type="button" onClick={() => setDrawerCamp(null)} className="rounded-full border border-[#2E2820] px-4 py-1.5 text-[#F5F1E6]">Cancelar</button>
              <button type="button" disabled={!drawerCamp.name.trim() || drawerCamp.productNames.length === 0} onClick={saveDrawerCampaign} className="rounded-full bg-[#D4AF37] px-5 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40">
                Guardar campaña
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MODAL MODIFICAR CAPACIDAD DE CAMPAÑA */}
      {capModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Modificar capacidad de campaña">
          <div className={`${CARD} w-full max-w-md space-y-3 p-5`}>
            <h2 className="text-[16px] font-semibold text-[#FFFFFF]">Modificar capacidad ({capDate})</h2>
            <p className="text-xs text-[#B2A996]">El cupo original no se sobrescribe; se registra como adicional autorizado con auditoría.</p>
            <select aria-label="Fecha capacidad" value={capDate} onChange={(e) => setCapDate(e.target.value as CampaignDayConfig["date"])} className={`w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-xs text-[#FFFFFF] ${FOCUS}`}>
              {days.map((d) => <option key={d.date} value={d.date}>{d.date} ({d.label}) — Orig. {d.originalQuota}</option>)}
            </select>
            <input type="number" aria-label="Unidades adicionales" value={capDelta} onChange={(e) => setCapDelta(Number(e.target.value) || 0)} className={`w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-xs text-[#FFFFFF] ${FOCUS}`} />
            <input aria-label="Motivo obligatorio" placeholder="Motivo obligatorio..." value={capReason} onChange={(e) => setCapReason(e.target.value)} className={`w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-xs text-[#FFFFFF] ${FOCUS}`} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCapModalOpen(false)} className={`rounded-full border border-[#2E2820] px-4 py-1 text-xs text-[#F5F1E6] ${FOCUS}`}>Cancelar</button>
              <button
                type="button"
                disabled={!capReason.trim()}
                onClick={() => {
                  const cur = days.find((d) => d.date === capDate);
                  setDays((prev) => prev.map((d) => (d.date === capDate ? { ...d, authorizedExtra: Math.max(0, d.authorizedExtra + capDelta) } : d)));
                  logAudit("Campañas", "Modificó capacidad diaria", `${capDate}: +${cur?.authorizedExtra ?? 0}`, `${capDate}: +${Math.max(0, (cur?.authorizedExtra ?? 0) + capDelta)}`, capReason.trim());
                  setCapReason("");
                  setCapModalOpen(false);
                }}
                className={`rounded-full bg-[#D4AF37] px-4 py-1 text-xs font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
              >
                Confirmar cambio
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CARGAR RESERVA PRE-APP / MANUAL (MOVIDO A CAMPAÑAS → DETALLE POR DÍA) */}
      {manualOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Cargar reserva Pre-App o Manual">
          <div className={`${CARD} w-full max-w-lg space-y-3 p-5 max-h-[90vh] overflow-y-auto`}>
            <h2 className="text-[16px] font-semibold text-[#FFFFFF]">Cargar reserva Pre-App / Manual</h2>
            <p className="text-xs text-[#A8A29E]">Si al momento del retiro no está pagado, no se entrega el producto. Permite superar la cuota del día con auditoría.</p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <input aria-label="Nombre cliente" placeholder="Nombre *" value={mFirstName} onChange={(e) => setMFirstName(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
              <input aria-label="Apellido cliente" placeholder="Apellido *" value={mLastName} onChange={(e) => setMLastName(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
              <input aria-label="Teléfono cliente" placeholder="Teléfono / WhatsApp *" value={mPhone} onChange={(e) => setMPhone(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
              <input aria-label="Email cliente" placeholder="Correo electrónico *" value={mEmail} onChange={(e) => setMEmail(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[10px] uppercase text-[#A8A29E]">Fecha de retiro *</label>
                <select aria-label="Fecha de retiro" value={mPickupDate} onChange={(e) => setMPickupDate(e.target.value as CampaignDayConfig["date"])} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                  {days.map((d) => <option key={d.date} value={d.date}>{d.date} ({d.label})</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] uppercase text-[#A8A29E]">Horario de retiro *</label>
                <select aria-label="Horario retiro" value={mSlot} onChange={(e) => setMSlot(e.target.value)} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                  {targetDayCfg.slots.map((s) => <option key={s} value={s}>{s} hrs</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="col-span-2">
                <label className="text-[10px] uppercase text-[#A8A29E]">Producto de campaña *</label>
                <select aria-label="Producto reserva" value={mProduct} onChange={(e) => setMProduct(e.target.value)} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                  {campaignProducts.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] uppercase text-[#A8A29E]">Unidades *</label>
                <input type="number" min={1} aria-label="Unidades" value={mUnits} onChange={(e) => setMUnits(Math.max(1, Number(e.target.value) || 1))} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
              </div>
            </div>
            <div className="flex gap-3 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3 text-xs">
              <label className="flex items-center gap-1.5 text-[#F5F1E6]">
                <input type="radio" checked={mPayMode === "awaiting"} onChange={() => setMPayMode("awaiting")} className="accent-[#D4AF37]" />
                <span>A espera de pago (paga al retirar / transferencia)</span>
              </label>
              <label className="flex items-center gap-1.5 text-[#F5F1E6]">
                <input type="radio" checked={mPayMode === "prepaid"} onChange={() => setMPayMode("prepaid")} className="accent-[#D4AF37]" />
                <span>Ya pagado previo a la app</span>
              </label>
            </div>
            {needsOverQuota && (
              <div className="rounded-lg border border-amber-500/45 bg-amber-500/10 p-3 text-xs text-amber-200 space-y-2">
                <p><strong>Sobrecupo (+{mUnits - targetAvailable} unid.):</strong> excede el cupo disponible ({targetAvailable}) para {mPickupDate}.</p>
                <input aria-label="Motivo sobrecupo" placeholder="Motivo obligatorio..." value={mOverReason} onChange={(e) => setMOverReason(e.target.value)} className={`w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={mConfirmOver} onChange={(e) => setMConfirmOver(e.target.checked)} className="accent-[#D4AF37]" />
                  <span>Confirmo sobrecupo auditado</span>
                </label>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setManualOpen(false)} className={`rounded-full border border-[#2E2820] px-4 py-1 text-xs text-[#F5F1E6] ${FOCUS}`}>Cancelar</button>
              <button
                type="button"
                disabled={!mFirstName.trim() || !mLastName.trim() || !mPhone.trim() || !mEmail.trim() || (needsOverQuota && (!mConfirmOver || !mOverReason.trim()))}
                onClick={() => {
                  const fullName = `${mFirstName.trim()} ${mLastName.trim()}`;
                  const extraNeeded = Math.max(0, mUnits - targetAvailable);
                  if (extraNeeded > 0) {
                    setDays((prev) => prev.map((d) => (d.date === mPickupDate ? { ...d, authorizedExtra: d.authorizedExtra + extraNeeded } : d)));
                  }
                  const unitPrice = mProduct.includes("Hojaldre") ? 22990 : 18990;
                  const total = mUnits * unitPrice;
                  setReservations((prev) => [
                    {
                      id: `res-man-${Date.now()}`,
                      reservationNumber: `RES-PRE-${prev.length + 1}`,
                      orderId: "r3",
                      orderNumber: `PDR-PRE-${130 + prev.length}`,
                      reservedAt: "Pre-App / Manual",
                      customer: fullName,
                      email: mEmail.trim(),
                      phone: mPhone.trim(),
                      paymentMethod: "Pago en tienda",
                      origin: "Campaña",
                      campaignName: activeCamp?.name ?? "Campaña Navidad",
                      isPreApp: true,
                      pickupDate: mPickupDate,
                      pickupSlot: mSlot,
                      productsLabel: mProduct,
                      units: mUnits,
                      orderTotal: total,
                      paidAmount: mPayMode === "prepaid" ? total : 0,
                      paymentStatus: mPayMode === "prepaid" ? "Aprobado" : "Pendiente de pago",
                      reservationStatus: mPayMode === "prepaid" ? "Activa" : "Pendiente de pago",
                      orderStatus: "Pendiente de preparación",
                      deliveredAt: "—",
                      deliveredBy: "—",
                      isOverQuota: extraNeeded > 0,
                      overQuotaReason: extraNeeded > 0 ? mOverReason : undefined,
                    },
                    ...prev,
                  ]);
                  logAudit(
                    "Campañas",
                    "Cargó reserva Pre-App / Manual",
                    `${mPickupDate} (${targetAvailable} disp.)`,
                    `${fullName} · ${mUnits}x ${mProduct}`,
                    extraNeeded > 0 ? mOverReason : "Carga manual de campaña"
                  );
                  setLastCreatedBanner({
                    label: `Reserva registrada para ${fullName} (${mUnits} unid. · ${mPickupDate} ${mSlot} hrs).`,
                    date: mPickupDate,
                  });
                  setMFirstName("");
                  setMLastName("");
                  setMPhone("");
                  setMEmail("");
                  setMConfirmOver(false);
                  setManualOpen(false);
                }}
                className={`rounded-full bg-[#D4AF37] px-4 py-1 text-xs font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
              >
                Registrar reserva
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
