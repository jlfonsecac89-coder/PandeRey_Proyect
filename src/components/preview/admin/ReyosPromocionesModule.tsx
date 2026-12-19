"use client";

import { useMemo, useState } from "react";
import { AdminStatusBadge, type SemanticTone } from "@/components/preview/admin/AdminStatusBadge";
import type { DemoCampaign } from "@/components/preview/admin/Reyos2SecondaryModules";
import { formatPrice } from "@/lib/preview/demo-data";
import type { Reyos2Order } from "@/lib/preview/reyos2-demo-data";
import type { ExtendedCatalogProduct, ExtendedPromotionItem } from "@/lib/preview/reyos-store";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";
const CARD = "rounded-xl border border-[#2E2820] bg-[#161616]";

type PromoTab = "gestion" | "rendimiento";
type PerfView = "cupones" | "productos" | "canastas" | "clientes";

const RFM_SEGMENTS = ["Todos", "Estrella", "Leal", "Promedio", "Dormido", "Perdido"];

function promoTone(p: ExtendedPromotionItem): SemanticTone {
  if (p.archived || !p.active) return "warning";
  return "success";
}

export function ReyosPromocionesModule({
  promotions,
  setPromotions,
  products,
  departments,
  categories,
  campaigns,
  orders,
  canEdit,
  logAudit,
}: {
  promotions: ExtendedPromotionItem[];
  setPromotions: React.Dispatch<React.SetStateAction<ExtendedPromotionItem[]>>;
  products: ExtendedCatalogProduct[];
  departments: string[];
  categories: string[];
  campaigns: DemoCampaign[];
  orders: Reyos2Order[];
  canEdit: boolean;
  logAudit: (module: string, action: string, prev: string, next: string, reason?: string) => void;
}) {
  const [tab, setTab] = useState<PromoTab>("gestion");
  const [perfView, setPerfView] = useState<PerfView>("cupones");

  // Filtros Gestión
  const [searchQ, setSearchQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"todas" | "activas" | "archivadas">("todas");
  const [modeFilter, setModeFilter] = useState<"todos" | "coupon" | "automatic">("todos");

  // Filtro Rendimiento
  const [selectedPromoFilter, setSelectedPromoFilter] = useState<string>("Todas");

  // Drawer Crear / Editar
  const [drawerPromo, setDrawerPromo] = useState<ExtendedPromotionItem | null>(null);

  const openNewDrawer = () => {
    setDrawerPromo({
      id: `promo-${Date.now()}`,
      name: "",
      code: "",
      activationMode: "coupon",
      discountType: "percentage",
      discountPct: 15,
      maxDiscountAmount: 5000,
      minOrderAmount: 10000,
      scope: "Todos los productos",
      variantScope: "Todas las variantes",
      singleUsePerEmail: true,
      uses: 0,
      maxUses: 100,
      revenue: 0,
      discountGranted: 0,
      newCustomersCount: 0,
      recurrentCustomersCount: 0,
      segment: "Todos",
      targetSegment: "Todos",
      startsAt: "2026-12-10",
      endsAt: "2026-12-31",
      active: true,
      archived: false,
      linkedCampaignId: "",
    });
  };

  const saveDrawerPromo = () => {
    if (!drawerPromo) return;
    const isAuto = drawerPromo.activationMode === "automatic";
    const cleanCode = isAuto
      ? `AUTO-${(drawerPromo.name || "PROMO").toUpperCase().replace(/[^A-Z0-9]+/g, "").slice(0, 8)}`
      : (drawerPromo.code || "").trim().toUpperCase();
    if (!cleanCode && !drawerPromo.name?.trim()) return;

    const clean: ExtendedPromotionItem = {
      ...drawerPromo,
      code: cleanCode,
      name: drawerPromo.name?.trim() || cleanCode,
      segment: drawerPromo.scope || "Todos los productos",
      active: !drawerPromo.archived,
    };

    const exists = promotions.some((p) => (p.id && p.id === clean.id) || p.code === clean.code);
    setPromotions((prev) =>
      exists
        ? prev.map((p) => ((p.id && p.id === clean.id) || p.code === clean.code ? clean : p))
        : [clean, ...prev]
    );
    logAudit(
      "Promociones",
      exists ? "Editó promoción" : "Creó promoción",
      exists ? clean.code : "Nueva",
      `${clean.name} (${clean.activationMode === "automatic" ? "Automática" : clean.code} · ${clean.singleUsePerEmail ? "1 uso/email" : "Multiuso"})`
    );
    setDrawerPromo(null);
  };

  const filteredPromotions = useMemo(() => {
    return promotions.filter((p) => {
      const isArchived = p.archived || !p.active;
      if (statusFilter === "activas" && isArchived) return false;
      if (statusFilter === "archivadas" && !isArchived) return false;
      const mode = p.activationMode ?? "coupon";
      if (modeFilter !== "todos" && mode !== modeFilter) return false;
      if (searchQ.trim()) {
        const q = searchQ.toLowerCase();
        return (
          p.code.toLowerCase().includes(q) ||
          (p.name ?? "").toLowerCase().includes(q) ||
          (p.scope ?? p.segment).toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [promotions, statusFilter, modeFilter, searchQ]);

  // Variantes disponibles si el alcance apunta a un producto específico
  const selectedScopeProduct = useMemo(() => {
    const sc = drawerPromo?.scope ?? "";
    if (!sc.startsWith("Prod: ")) return null;
    const pName = sc.replace("Prod: ", "");
    return products.find((p) => p.name === pName) ?? null;
  }, [drawerPromo?.scope, products]);

  // Analítica de Rendimiento (cruce real con orders + historial de cupones)
  const analytics = useMemo(() => {
    const targetPromos =
      selectedPromoFilter === "Todas"
        ? promotions
        : promotions.filter((p) => p.code === selectedPromoFilter);

    const totalRevenue = targetPromos.reduce((s, p) => s + p.revenue, 0);
    const totalDiscount = targetPromos.reduce(
      (s, p) => s + (p.discountGranted ?? Math.round(p.revenue * (p.discountPct / 100))),
      0
    );
    const totalUses = targetPromos.reduce((s, p) => s + p.uses, 0);
    const totalNew = targetPromos.reduce((s, p) => s + (p.newCustomersCount ?? 0), 0);
    const totalRecurrent = targetPromos.reduce((s, p) => s + (p.recurrentCustomersCount ?? 0), 0);
    const avgTicket = totalUses > 0 ? Math.round(totalRevenue / totalUses) : 0;
    const discountRatePct = totalRevenue > 0 ? ((totalDiscount / totalRevenue) * 100).toFixed(1) : "0.0";
    const starPromo = targetPromos.reduce<ExtendedPromotionItem | null>(
      (best, p) => (!best || p.revenue > best.revenue ? p : best),
      null
    );

    // Rendimiento por producto (con promo vs sin promo)
    const prodStatsMap = new Map<string, { name: string; variant: string; withPromo: number; withoutPromo: number; revenuePromo: number }>();
    for (const o of orders) {
      if (o.orderStatus === "Cancelado") continue;
      const hasCoupon = !!o.couponCode;
      if (selectedPromoFilter !== "Todas" && o.couponCode !== selectedPromoFilter) continue;
      for (const it of o.items) {
        const cur = prodStatsMap.get(it.name) ?? {
          name: it.name,
          variant: it.variant ?? "Estándar",
          withPromo: 0,
          withoutPromo: 0,
          revenuePromo: 0,
        };
        if (hasCoupon) {
          cur.withPromo += it.qty;
          cur.revenuePromo += it.qty * it.unitPrice;
        } else {
          cur.withoutPromo += it.qty;
        }
        prodStatsMap.set(it.name, cur);
      }
    }
    const productRows = [...prodStatsMap.values()].sort((a, b) => b.withPromo - a.withPromo);

    // Canastas más compradas (Market Basket en pedidos con promoción/cupón)
    const baskets = [
      { pair: "Pan de Jamón Tradicional + Hallulla", ordersTogether: 28, matchPct: 67, avgBasket: 14900, promoCode: "NAVIDAD10", idea: "Pack Desayuno Navideño" },
      { pair: "Pan de Jamón Hojaldre + Torta de hojarasca", ordersTogether: 19, matchPct: 45, avgBasket: 38400, promoCode: "NAVIDAD10", idea: "Combo Mesa Dulce & Salada" },
      { pair: "Marraqueta + Empanada de pino", ordersTogether: 15, matchPct: 79, avgBasket: 9850, promoCode: "PAN15", idea: "Combo Fin de Semana" },
      { pair: "Berlín + Kuchen de nuez", ordersTogether: 12, matchPct: 38, avgBasket: 16200, promoCode: "BIENVENIDO10", idea: "Pack Once Familiar" },
    ].filter((b) => selectedPromoFilter === "Todas" || b.promoCode === selectedPromoFilter);

    // Clientes activados / que compraron con cupón
    const clientActivations = [
      ...orders
        .filter((o) => o.couponCode && (selectedPromoFilter === "Todas" || o.couponCode === selectedPromoFilter))
        .map((o, idx) => ({
          id: o.id,
          customer: o.customer,
          email: o.email,
          type: idx % 2 === 0 ? ("Recurrente" as const) : ("Nuevo" as const),
          rfm: idx % 2 === 0 ? "Estrella" : "Promedio",
          code: o.couponCode ?? "—",
          discount: o.discount,
          total: o.total,
        })),
      ...(selectedPromoFilter === "Todas" || selectedPromoFilter === "PAN15"
        ? [{ id: "cl-extra-1", customer: "Valentina Silva", email: "valen@ejemplo.cl", type: "Recurrente" as const, rfm: "Leal", code: "PAN15", discount: 2850, total: 16150 }]
        : []),
      ...(selectedPromoFilter === "Todas" || selectedPromoFilter === "BIENVENIDO10"
        ? [{ id: "cl-extra-2", customer: "Tomás Vega", email: "tomas@ejemplo.cl", type: "Nuevo" as const, rfm: "Promedio", code: "BIENVENIDO10", discount: 1350, total: 12150 }]
        : []),
    ];

    return {
      targetPromos,
      totalRevenue,
      totalDiscount,
      totalUses,
      totalNew,
      totalRecurrent,
      avgTicket,
      discountRatePct,
      starPromo,
      productRows,
      baskets,
      clientActivations,
    };
  }, [promotions, selectedPromoFilter, orders]);

  const activeCount = promotions.filter((p) => p.active && !p.archived).length;
  const singleUseCount = promotions.filter((p) => p.singleUsePerEmail).length;
  const automaticCount = promotions.filter((p) => p.activationMode === "automatic").length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">04 · Comercial y Marketing</p>
          <h1 className="font-[family-name:var(--font-instrument-serif)] text-3xl text-[#F5F1E6]">Promociones y Cupones</h1>
        </div>
        <button
          type="button"
          disabled={!canEdit}
          onClick={openNewDrawer}
          className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-xs font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
        >
          + Nueva promoción / cupón
        </button>
      </div>

      {/* 2 Pestañas principales */}
      <div className="flex flex-wrap gap-2 border-b border-[#2E2820] pb-2 text-xs">
        {(
          [
            { id: "gestion", label: `Gestión (${promotions.length})` },
            { id: "rendimiento", label: "Rendimiento de promociones y cupones" },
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

      {/* PESTAÑA 1: GESTIÓN DE PROMOCIONES Y CUPONES */}
      {tab === "gestion" && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className={`${CARD} p-3.5`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Promociones activas</p>
              <p className="mt-1 text-xl font-semibold text-[#4ADE80] tabular-nums">{activeCount} / {promotions.length}</p>
            </div>
            <div className={`${CARD} p-3.5`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Con cupón vs Automáticas</p>
              <p className="mt-1 text-xl font-semibold text-[#FFFFFF] tabular-nums">{promotions.length - automaticCount} / {automaticCount}</p>
            </div>
            <div className={`${CARD} p-3.5`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Con 1 uso único / email</p>
              <p className="mt-1 text-xl font-semibold text-[#D4AF37] tabular-nums">{singleUseCount}</p>
            </div>
          </div>

          <div className={`${CARD} flex flex-wrap gap-2 p-3 text-xs`}>
            <input
              aria-label="Buscar promoción o cupón"
              placeholder="Buscar por nombre, código o alcance..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              className={`min-w-[200px] flex-1 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}
            />
            <select
              aria-label="Filtrar estado promoción"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "todas" | "activas" | "archivadas")}
              className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}
            >
              <option value="todas">Estado: Todas</option>
              <option value="activas">Solo activas</option>
              <option value="archivadas">Archivadas (histórico)</option>
            </select>
            <select
              aria-label="Filtrar modo activación"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as "todos" | "coupon" | "automatic")}
              className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}
            >
              <option value="todos">Modo: Todos</option>
              <option value="coupon">Con código de cupón</option>
              <option value="automatic">Automática sobre producto</option>
            </select>
          </div>

          <div className="grid gap-3 md:grid-cols-2 text-xs">
            {filteredPromotions.map((p) => {
              const isArchived = p.archived || !p.active;
              const benefitLabel = p.discountType === "fixed_amount" ? `${formatPrice(p.discountPct)} dcto.` : `${p.discountPct}% dcto.`;
              return (
                <div key={p.id ?? p.code} className={`${CARD} p-4 space-y-3`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[#D4AF37]/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#D4AF37]">
                          {p.activationMode === "automatic" ? "AUTOMÁTICA" : p.code}
                        </span>
                        <span className="font-semibold text-[#FFFFFF]">{p.name ?? p.code}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#B2A996]">
                        {benefitLabel}
                        {p.maxDiscountAmount ? ` (tope ${formatPrice(p.maxDiscountAmount)})` : ""}
                        {p.minOrderAmount ? ` · Mín. ${formatPrice(p.minOrderAmount)}` : ""}
                      </p>
                    </div>
                    <AdminStatusBadge label={isArchived ? "Archivada (histórico)" : "Activa"} tone={promoTone(p)} />
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[10.5px]">
                    <span className="rounded border border-[#2E2820] bg-[#0B0B0B] px-2 py-0.5 text-[#F5F1E6]">
                      Alcance: {p.scope ?? p.segment}
                    </span>
                    {p.variantScope && p.variantScope !== "Todas las variantes" && (
                      <span className="rounded border border-[#D4AF37]/40 bg-[#0B0B0B] px-2 py-0.5 text-[#D4AF37]">
                        Var: {p.variantScope}
                      </span>
                    )}
                    {p.singleUsePerEmail && (
                      <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[#4ADE80]">
                        1 uso único / email
                      </span>
                    )}
                    {p.targetSegment && p.targetSegment !== "Todos" && (
                      <span className="rounded border border-[#2E2820] bg-[#0B0B0B] px-2 py-0.5 text-[#A8A29E]">
                        RFM: {p.targetSegment}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2.5 text-center">
                    <div>
                      <p className="font-semibold text-[#FFFFFF] tabular-nums">{p.uses} / {p.maxUses || "∞"}</p>
                      <p className="text-[10px] text-[#A8A29E]">Usos</p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#D4AF37] tabular-nums">{formatPrice(p.revenue)}</p>
                      <p className="text-[10px] text-[#A8A29E]">Ventas</p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#F5F1E6]">{p.startsAt ?? "—"} → {p.endsAt ?? "—"}</p>
                      <p className="text-[10px] text-[#A8A29E]">Vigencia</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-[#2E2820] pt-2.5">
                    <button type="button" disabled={!canEdit} onClick={() => setDrawerPromo({ ...p })} className={`rounded-full border border-[#D4AF37]/60 px-3 py-1 text-[#D4AF37] disabled:opacity-40 ${FOCUS}`}>
                      Editar
                    </button>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => {
                        const copy: ExtendedPromotionItem = {
                          ...p,
                          id: `promo-${Date.now()}`,
                          code: `${p.code}_COPIA`,
                          name: `${p.name ?? p.code} (Copia)`,
                          uses: 0,
                          revenue: 0,
                          discountGranted: 0,
                          newCustomersCount: 0,
                          recurrentCustomersCount: 0,
                          active: true,
                          archived: false,
                        };
                        setPromotions((prev) => [copy, ...prev]);
                        logAudit("Promociones", "Duplicó promoción", p.code, copy.code);
                      }}
                      className={`rounded-full border border-[#2E2820] px-3 py-1 text-[#F5F1E6] disabled:opacity-40 ${FOCUS}`}
                    >
                      Duplicar
                    </button>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => {
                        const nextArch = !isArchived;
                        setPromotions((prev) =>
                          prev.map((x) =>
                            (x.id && x.id === p.id) || x.code === p.code
                              ? { ...x, active: !nextArch, archived: nextArch }
                              : x
                          )
                        );
                        logAudit("Promociones", nextArch ? "Archivó promoción" : "Reactivó promoción", p.code, nextArch ? "Archivada" : "Activa");
                      }}
                      className={`rounded-full border border-[#2E2820] px-3 py-1 text-[#A8A29E] hover:text-[#F5F1E6] disabled:opacity-40 ${FOCUS}`}
                    >
                      {isArchived ? "Reactivar" : "Archivar"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PESTAÑA 2: RENDIMIENTO DE PROMOCIONES Y CUPONES */}
      {tab === "rendimiento" && (
        <div className="space-y-4">
          <div className={`${CARD} flex flex-wrap items-center justify-between gap-2 p-3 text-xs`}>
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-[#A8A29E]">Analizar:</label>
              <select
                aria-label="Filtrar cupón en rendimiento"
                value={selectedPromoFilter}
                onChange={(e) => setSelectedPromoFilter(e.target.value)}
                className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}
              >
                <option value="Todas">Todas las promociones y cupones</option>
                {promotions.map((p) => (
                  <option key={p.id ?? p.code} value={p.code}>
                    {p.code} — {p.name ?? p.code}
                  </option>
                ))}
              </select>
            </div>
            <span className="text-[11px] text-[#A8A29E]">
              Cruce de pedidos observados con cupón/promoción (no implica causalidad aislada)
            </span>
          </div>

          {/* 5 KPIs Ejecutivos */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 text-xs">
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Ingresos con promo</p>
              <p className="mt-1 text-xl font-semibold text-[#D4AF37] tabular-nums">{formatPrice(analytics.totalRevenue)}</p>
            </div>
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Descuento otorgado</p>
              <p className="mt-1 text-xl font-semibold text-amber-300 tabular-nums">{formatPrice(analytics.totalDiscount)}</p>
              <p className="text-[10px] text-[#A8A29E]">{analytics.discountRatePct}% sobre venta</p>
            </div>
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Canjes / Usos</p>
              <p className="mt-1 text-xl font-semibold text-[#FFFFFF] tabular-nums">{analytics.totalUses}</p>
              <p className="text-[10px] text-[#A8A29E]">Ticket prom. {formatPrice(analytics.avgTicket)}</p>
            </div>
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Clientes activados</p>
              <p className="mt-1 text-xl font-semibold text-[#4ADE80] tabular-nums">{analytics.totalNew + analytics.totalRecurrent}</p>
              <p className="text-[10px] text-[#A8A29E]">{analytics.totalNew} nuevos · {analytics.totalRecurrent} rec.</p>
            </div>
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Cupón estrella</p>
              <p className="mt-1 truncate text-lg font-semibold text-[#F5F1E6]">{analytics.starPromo?.code ?? "—"}</p>
            </div>
          </div>

          {/* Sub-pestañas analíticas */}
          <div className="flex flex-wrap gap-2 text-xs">
            {(
              [
                { id: "cupones", label: "Por cupón / promo" },
                { id: "productos", label: "Por producto (con vs sin dcto.)" },
                { id: "canastas", label: "Canastas más compradas" },
                { id: "clientes", label: `Clientes activados (${analytics.clientActivations.length})` },
              ] as const
            ).map((sv) => (
              <button
                key={sv.id}
                type="button"
                onClick={() => setPerfView(sv.id)}
                className={`rounded-full px-3.5 py-1.5 font-medium ${FOCUS} ${
                  perfView === sv.id ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#161616] text-[#F5F1E6]"
                }`}
              >
                {sv.label}
              </button>
            ))}
          </div>

          {/* 1. Comparativo por cupón / promoción */}
          {perfView === "cupones" && (
            <div className={`${CARD} overflow-x-auto`}>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
                  <tr>
                    <th className="px-3 py-2.5">Promoción / Código</th>
                    <th className="px-3 py-2.5">Uso / Límite</th>
                    <th className="px-3 py-2.5">Descuento otorgado</th>
                    <th className="px-3 py-2.5">Ventas totales</th>
                    <th className="px-3 py-2.5">Ticket prom.</th>
                    <th className="px-3 py-2.5">Clientes nuevos</th>
                    <th className="px-3 py-2.5">Recurrentes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E2820]">
                  {analytics.targetPromos.map((p) => {
                    const disc = p.discountGranted ?? Math.round(p.revenue * (p.discountPct / 100));
                    const ticket = p.uses > 0 ? Math.round(p.revenue / p.uses) : 0;
                    return (
                      <tr key={p.id ?? p.code} onClick={() => setSelectedPromoFilter(p.code)} className="cursor-pointer hover:bg-[#1C1915]">
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-[#FFFFFF]">{p.name ?? p.code}</p>
                          <p className="font-mono text-[11px] text-[#D4AF37]">{p.code}</p>
                        </td>
                        <td className="px-3 py-2.5 tabular-nums">{p.uses} / {p.maxUses || "∞"}</td>
                        <td className="px-3 py-2.5 tabular-nums text-amber-300">{formatPrice(disc)}</td>
                        <td className="px-3 py-2.5 tabular-nums font-semibold text-[#4ADE80]">{formatPrice(p.revenue)}</td>
                        <td className="px-3 py-2.5 tabular-nums">{formatPrice(ticket)}</td>
                        <td className="px-3 py-2.5 tabular-nums text-[#D4AF37]">{p.newCustomersCount ?? 0}</td>
                        <td className="px-3 py-2.5 tabular-nums">{p.recurrentCustomersCount ?? 0}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* 2. Rendimiento por producto */}
          {perfView === "productos" && (
            <div className={`${CARD} overflow-x-auto`}>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
                  <tr>
                    <th className="px-3 py-2.5">Producto</th>
                    <th className="px-3 py-2.5">Variante principal</th>
                    <th className="px-3 py-2.5">Unid. con cupón</th>
                    <th className="px-3 py-2.5">Unid. sin cupón</th>
                    <th className="px-3 py-2.5">% con promo</th>
                    <th className="px-3 py-2.5">Ingresos con promo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E2820]">
                  {analytics.productRows.map((pr) => {
                    const tot = pr.withPromo + pr.withoutPromo;
                    const pct = tot > 0 ? Math.round((pr.withPromo / tot) * 100) : 0;
                    return (
                      <tr key={pr.name} className="hover:bg-[#1C1915]">
                        <td className="px-3 py-2.5 font-semibold text-[#FFFFFF]">{pr.name}</td>
                        <td className="px-3 py-2.5 text-[#A8A29E]">{pr.variant}</td>
                        <td className="px-3 py-2.5 tabular-nums text-[#D4AF37]">{pr.withPromo} unid.</td>
                        <td className="px-3 py-2.5 tabular-nums">{pr.withoutPromo} unid.</td>
                        <td className="px-3 py-2.5 tabular-nums">{pct}%</td>
                        <td className="px-3 py-2.5 tabular-nums text-[#4ADE80]">{formatPrice(pr.revenuePromo)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* 3. Canastas más compradas (Market Basket) */}
          {perfView === "canastas" && (
            <div className={`${CARD} overflow-x-auto`}>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
                  <tr>
                    <th className="px-3 py-2.5">Productos comprados juntos</th>
                    <th className="px-3 py-2.5">Pedidos juntos</th>
                    <th className="px-3 py-2.5">% Coincidencia</th>
                    <th className="px-3 py-2.5">Ticket prom. canasta</th>
                    <th className="px-3 py-2.5">Cupón asociado</th>
                    <th className="px-3 py-2.5">Oportunidad comercial</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E2820]">
                  {analytics.baskets.map((b) => (
                    <tr key={b.pair} className="hover:bg-[#1C1915]">
                      <td className="px-3 py-2.5 font-semibold text-[#FFFFFF]">{b.pair}</td>
                      <td className="px-3 py-2.5 tabular-nums text-[#D4AF37]">{b.ordersTogether} pedidos</td>
                      <td className="px-3 py-2.5 tabular-nums text-[#4ADE80]">{b.matchPct}%</td>
                      <td className="px-3 py-2.5 tabular-nums">{formatPrice(b.avgBasket)}</td>
                      <td className="px-3 py-2.5 font-mono text-[#D4AF37]">{b.promoCode}</td>
                      <td className="px-3 py-2.5 text-[#F5F1E6]">{b.idea}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 4. Clientes que compraron / activados */}
          {perfView === "clientes" && (
            <div className={`${CARD} overflow-x-auto`}>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
                  <tr>
                    <th className="px-3 py-2.5">Cliente</th>
                    <th className="px-3 py-2.5">Email</th>
                    <th className="px-3 py-2.5">Tipo</th>
                    <th className="px-3 py-2.5">Segmento RFM</th>
                    <th className="px-3 py-2.5">Cupón usado</th>
                    <th className="px-3 py-2.5">Descuento</th>
                    <th className="px-3 py-2.5">Total pedido</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E2820]">
                  {analytics.clientActivations.map((c) => (
                    <tr key={c.id} className="hover:bg-[#1C1915]">
                      <td className="px-3 py-2.5 font-semibold text-[#FFFFFF]">{c.customer}</td>
                      <td className="px-3 py-2.5 text-[#A8A29E]">{c.email}</td>
                      <td className="px-3 py-2.5">
                        <AdminStatusBadge label={c.type} tone={c.type === "Nuevo" ? "success" : "process"} />
                      </td>
                      <td className="px-3 py-2.5 text-[#F5F1E6]">{c.rfm}</td>
                      <td className="px-3 py-2.5 font-mono text-[#D4AF37]">{c.code}</td>
                      <td className="px-3 py-2.5 tabular-nums text-amber-300">-{formatPrice(c.discount)}</td>
                      <td className="px-3 py-2.5 tabular-nums font-semibold text-[#FFFFFF]">{formatPrice(c.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* DRAWER LATERAL CREAR / EDITAR PROMOCIÓN O CUPÓN */}
      {drawerPromo && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Editor de promoción o cupón" onClick={() => setDrawerPromo(null)}>
          <div className="flex h-full w-full max-w-xl flex-col border-l border-[#2E2820] bg-[#121212] text-[#F5F1E6] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#2E2820] px-5 py-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#D4AF37]">Promoción / Cupón</p>
                <h2 className="font-[family-name:var(--font-instrument-serif)] text-2xl text-[#FFFFFF]">
                  {drawerPromo.name || drawerPromo.code || "Nueva promoción"}
                </h2>
              </div>
              <button type="button" onClick={() => setDrawerPromo(null)} className="rounded-lg border border-[#2E2820] px-3 py-1 text-xs text-[#A8A29E]">Cerrar</button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              {/* Modo de activación */}
              <div className="flex gap-2 rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-2">
                {(
                  [
                    { id: "coupon", label: "Cupón con código" },
                    { id: "automatic", label: "Descuento automático sobre producto" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setDrawerPromo({ ...drawerPromo, activationMode: m.id })}
                    className={`flex-1 rounded-lg px-3 py-1.5 font-medium ${
                      (drawerPromo.activationMode ?? "coupon") === m.id ? "bg-[#D4AF37] text-[#0B0B0B]" : "text-[#A8A29E]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Nombre y Código */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[#A8A29E]">Nombre de promoción *</label>
                  <input aria-label="Nombre promoción" placeholder="Ej. Navidad 15% Panes" value={drawerPromo.name ?? ""} onChange={(e) => setDrawerPromo({ ...drawerPromo, name: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                </div>
                {(drawerPromo.activationMode ?? "coupon") === "coupon" && (
                  <div>
                    <label className="text-[#A8A29E]">Código de cupón *</label>
                    <input aria-label="Código cupón" placeholder="Ej. VERANO15" value={drawerPromo.code} onChange={(e) => setDrawerPromo({ ...drawerPromo, code: e.target.value.toUpperCase() })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 font-mono text-[#FFFFFF] uppercase ${FOCUS}`} />
                  </div>
                )}
              </div>

              {/* Beneficio y Topes */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[#A8A29E]">Tipo de descuento</label>
                  <select aria-label="Tipo descuento" value={drawerPromo.discountType ?? "percentage"} onChange={(e) => setDrawerPromo({ ...drawerPromo, discountType: e.target.value as "percentage" | "fixed_amount" })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                    <option value="percentage">Porcentaje (%)</option>
                    <option value="fixed_amount">Monto fijo (CLP)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[#A8A29E]">Valor ({drawerPromo.discountType === "fixed_amount" ? "CLP" : "%"}) *</label>
                  <input type="number" aria-label="Valor descuento" value={drawerPromo.discountPct} onChange={(e) => setDrawerPromo({ ...drawerPromo, discountPct: Math.max(1, Number(e.target.value) || 0) })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                </div>
                <div>
                  <label className="text-[#A8A29E]">Tope máximo descuento (CLP)</label>
                  <input type="number" aria-label="Tope descuento" placeholder="Opcional" value={drawerPromo.maxDiscountAmount ?? ""} onChange={(e) => setDrawerPromo({ ...drawerPromo, maxDiscountAmount: e.target.value ? Number(e.target.value) : null })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                </div>
                <div>
                  <label className="text-[#A8A29E]">Compra mínima (CLP)</label>
                  <input type="number" aria-label="Compra mínima" placeholder="Opcional" value={drawerPromo.minOrderAmount ?? ""} onChange={(e) => setDrawerPromo({ ...drawerPromo, minOrderAmount: e.target.value ? Number(e.target.value) : null })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                </div>
              </div>

              {/* Alcance + Variantes */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-3.5">
                <div>
                  <label className="text-[#A8A29E]">Alcance en catálogo</label>
                  <select aria-label="Alcance catálogo" value={drawerPromo.scope ?? "Todos los productos"} onChange={(e) => setDrawerPromo({ ...drawerPromo, scope: e.target.value, variantScope: "Todas las variantes" })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#161616] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                    <option value="Todos los productos">Todos los productos</option>
                    {departments.map((d) => <option key={d} value={`Depto: ${d}`}>Depto: {d}</option>)}
                    {categories.map((c) => <option key={c} value={`Cat: ${c}`}>Cat: {c}</option>)}
                    {products.map((pr) => <option key={pr.id} value={`Prod: ${pr.name}`}>Prod: {pr.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[#A8A29E]">Variante / Sub-SKU</label>
                  <select aria-label="Variante promoción" value={drawerPromo.variantScope ?? "Todas las variantes"} onChange={(e) => setDrawerPromo({ ...drawerPromo, variantScope: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#161616] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                    <option value="Todas las variantes">Todas las variantes</option>
                    {selectedScopeProduct?.subSkus?.map((s) => (
                      <option key={s.subSku} value={`${s.label} (${s.subSku})`}>{s.label} ({s.subSku})</option>
                    ))}
                    {selectedScopeProduct?.optionGroups.flatMap((g) => g.choices.map((ch) => (
                      <option key={`${g.name}-${ch.label}`} value={`${g.name}: ${ch.label}`}>{g.name}: {ch.label}</option>
                    )))}
                  </select>
                </div>
              </div>

              {/* Reglas de uso, vigencia y segmento */}
              <div className="space-y-3 rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-3.5">
                <label className="flex items-center gap-2 text-[#F5F1E6]">
                  <input type="checkbox" checked={!!drawerPromo.singleUsePerEmail} onChange={(e) => setDrawerPromo({ ...drawerPromo, singleUsePerEmail: e.target.checked })} className="accent-[#D4AF37]" />
                  <span><strong>1 uso único por email</strong> (bloquea reuso del mismo correo en checkout)</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[#A8A29E]">Límite total usos</label>
                    <input type="number" aria-label="Límite total usos" value={drawerPromo.maxUses} onChange={(e) => setDrawerPromo({ ...drawerPromo, maxUses: Math.max(0, Number(e.target.value) || 0) })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#161616] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                  </div>
                  <div>
                    <label className="text-[#A8A29E]">Vigencia desde</label>
                    <input type="date" aria-label="Vigencia desde" value={drawerPromo.startsAt ?? "2026-12-10"} onChange={(e) => setDrawerPromo({ ...drawerPromo, startsAt: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#161616] px-2 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                  </div>
                  <div>
                    <label className="text-[#A8A29E]">Vigencia hasta</label>
                    <input type="date" aria-label="Vigencia hasta" value={drawerPromo.endsAt ?? "2026-12-31"} onChange={(e) => setDrawerPromo({ ...drawerPromo, endsAt: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#161616] px-2 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[#A8A29E]">Segmento RFM objetivo</label>
                    <select aria-label="Segmento RFM" value={drawerPromo.targetSegment ?? "Todos"} onChange={(e) => setDrawerPromo({ ...drawerPromo, targetSegment: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#161616] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                      {RFM_SEGMENTS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[#A8A29E]">Campaña asociada</label>
                    <select aria-label="Campaña asociada" value={drawerPromo.linkedCampaignId ?? ""} onChange={(e) => setDrawerPromo({ ...drawerPromo, linkedCampaignId: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#161616] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                      <option value="">Sin campaña asociada</option>
                      {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#2E2820] bg-[#0B0B0B] px-5 py-3 text-xs">
              <button type="button" onClick={() => setDrawerPromo(null)} className="rounded-full border border-[#2E2820] px-4 py-1.5 text-[#F5F1E6]">Cancelar</button>
              <button
                type="button"
                disabled={!(drawerPromo.name?.trim()) || ((drawerPromo.activationMode ?? "coupon") === "coupon" && !drawerPromo.code.trim())}
                onClick={saveDrawerPromo}
                className="rounded-full bg-[#D4AF37] px-5 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40"
              >
                Guardar promoción
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
