"use client";

import { useMemo, useState } from "react";
import { AdminStatusBadge } from "@/components/preview/admin/AdminStatusBadge";
import type { DemoClient, DemoReward, DemoSysSettings } from "@/components/preview/admin/Reyos2SecondaryModules";
import { formatPrice } from "@/lib/preview/demo-data";
import type { ExtendedCatalogProduct } from "@/lib/preview/reyos-store";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";
const CARD = "rounded-xl border border-[#2E2820] bg-[#161616]";

type FidTab = "resumen" | "catalogo" | "historial" | "reglas";

type LoyaltyLedgerRow = {
  id: string;
  at: string;
  clientName: string;
  clientEmail: string;
  kind: "Giftcard" | "Producto" | "Ajuste";
  itemLabel: string;
  code?: string;
  pointsDelta: number;
  valueClp: number;
};

const INITIAL_LEDGER: LoyaltyLedgerRow[] = [
  { id: "led-1", at: "Hoy 10:25", clientName: "Camila Rojas", clientEmail: "camila@ejemplo.cl", kind: "Giftcard", itemLabel: "Giftcard Pan de Rey $5.000", code: "GC-PDR-8492", pointsDelta: -500, valueClp: 5000 },
  { id: "led-2", at: "Hoy 09:10", clientName: "Matías Fuentes", clientEmail: "matias@ejemplo.cl", kind: "Producto", itemLabel: "Kuchen de nuez", pointsDelta: -850, valueClp: 9990 },
  { id: "led-3", at: "Ayer 17:40", clientName: "Fernanda Díaz", clientEmail: "fernanda@ejemplo.cl", kind: "Giftcard", itemLabel: "Giftcard Pan de Rey $10.000", code: "GC-PDR-7310", pointsDelta: -950, valueClp: 10000 },
  { id: "led-4", at: "Ayer 12:15", clientName: "Valentina Silva", clientEmail: "valen@ejemplo.cl", kind: "Producto", itemLabel: "Berlín", pointsDelta: -220, valueClp: 2490 },
  { id: "led-5", at: "08 dic 18:00", clientName: "Sofía Herrera", clientEmail: "sofia@ejemplo.cl", kind: "Producto", itemLabel: "Marraqueta", pointsDelta: -250, valueClp: 2990 },
];

export function ReyosFidelizacionModule({
  rewards,
  setRewards,
  products,
  setProducts,
  clients,
  setClients,
  sysSettings,
  setSysSettings,
  canEdit,
  logAudit,
}: {
  rewards: DemoReward[];
  setRewards: React.Dispatch<React.SetStateAction<DemoReward[]>>;
  products: ExtendedCatalogProduct[];
  setProducts: React.Dispatch<React.SetStateAction<ExtendedCatalogProduct[]>>;
  clients: DemoClient[];
  setClients: React.Dispatch<React.SetStateAction<DemoClient[]>>;
  sysSettings: DemoSysSettings;
  setSysSettings: React.Dispatch<React.SetStateAction<DemoSysSettings & Record<string, unknown>>>;
  canEdit: boolean;
  logAudit: (module: string, action: string, prev: string, next: string, reason?: string) => void;
}) {
  const [tab, setTab] = useState<FidTab>("resumen");
  const [ledger, setLedger] = useState<LoyaltyLedgerRow[]>(INITIAL_LEDGER);
  const [ledgerFilter, setLedgerFilter] = useState<"Todos" | "Giftcard" | "Producto" | "Ajuste">("Todos");

  // Edición de puntos por producto (Catálogo Canjeable)
  const [draftProdPoints, setDraftProdPoints] = useState<Record<string, string>>({});
  const [prodFilterQ, setProdFilterQ] = useState("");

  // Modal Nueva Giftcard / Recompensa
  const [newOpen, setNewOpen] = useState(false);
  const [rKind, setRKind] = useState<"giftcard" | "product">("giftcard");
  const [rName, setRName] = useState("");
  const [rValueClp, setRValueClp] = useState(5000);
  const [rCostPts, setRCostPts] = useState(500);
  const [rValidityDays, setRValidityDays] = useState(90);

  // Modal Simular / Registrar Canje Manual
  const [redeemOpen, setRedeemOpen] = useState(false);
  const [redeemClientId, setRedeemClientId] = useState(clients[0]?.id ?? "");
  const [redeemTargetSku, setRedeemTargetSku] = useState(rewards[0]?.sku ?? "");

  // Reglas locales demo adicionales
  const [expiryDays, setExpiryDays] = useState(180);
  const [minFirstRedeem, setMinFirstRedeem] = useState(200);
  const [allowOnCampaigns, setAllowOnCampaigns] = useState(false);

  const analytics = useMemo(() => {
    const regClients = clients.filter((c) => c.isRegistered !== false);
    const totalPointsCirculating = regClients.reduce((s, c) => s + c.points, 0);
    const totalRedeemedCount = rewards.reduce((s, r) => s + r.redeemedCount, 0);
    const totalPointsRedeemed = rewards.reduce((s, r) => s + r.redeemedCount * r.pointsCost, 0);
    const issuedTotal = totalPointsCirculating + totalPointsRedeemed;
    const redemptionRate = issuedTotal > 0 ? Math.round((totalPointsRedeemed / issuedTotal) * 100) : 0;

    const activeRewards = rewards.filter((r) => r.active);
    const minCostActive = activeRewards.length > 0 ? Math.min(...activeRewards.map((r) => r.pointsCost)) : 200;
    const readyToRedeemClients = regClients.filter((c) => c.points >= minCostActive).length;

    const sortedRewards = [...rewards].sort((a, b) => b.redeemedCount - a.redeemedCount);
    const topReward = sortedRewards[0] ?? null;

    const topClientsByPoints = [...regClients].sort((a, b) => b.points - a.points);
    const balanceBrackets = [
      { label: "0–200 pts", count: regClients.filter((c) => c.points <= 200).length },
      { label: "201–500 pts", count: regClients.filter((c) => c.points > 200 && c.points <= 500).length },
      { label: "501–1.000 pts", count: regClients.filter((c) => c.points > 500 && c.points <= 1000).length },
      { label: "+1.000 pts (VIP)", count: regClients.filter((c) => c.points > 1000).length },
    ];

    return {
      totalPointsCirculating,
      totalRedeemedCount,
      totalPointsRedeemed,
      redemptionRate,
      readyToRedeemClients,
      regCount: regClients.length,
      minCostActive,
      sortedRewards,
      topReward,
      topClientsByPoints,
      balanceBrackets,
    };
  }, [clients, rewards]);

  // Opciones combinadas para canje manual (Giftcards + Recompensas + Productos canjeables)
  const redeemableOptions = useMemo(() => {
    const rwOpts = rewards
      .filter((r) => r.active)
      .map((r) => ({
        key: r.sku,
        label: `${r.product} (${r.pointsCost} pts)`,
        name: r.product,
        cost: r.pointsCost,
        kind: (r.kind === "giftcard" ? "Giftcard" : "Producto") as "Giftcard" | "Producto",
        valueClp: r.valueClp ?? r.pointsCost * sysSettings.clpPerPoint,
      }));
    const prodOpts = products
      .filter((p) => p.isActive && (p.pointsCost ?? 0) > 0 && !rwOpts.some((x) => x.name === p.name))
      .map((p) => ({
        key: `prod-${p.id}`,
        label: `${p.name} (${p.pointsCost} pts)`,
        name: p.name,
        cost: p.pointsCost ?? 0,
        kind: "Producto" as const,
        valueClp: p.price,
      }));
    return [...rwOpts, ...prodOpts];
  }, [rewards, products, sysSettings.clpPerPoint]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!prodFilterQ.trim()) return true;
      const q = prodFilterQ.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    });
  }, [products, prodFilterQ]);

  const filteredLedger = useMemo(() => {
    return ledger.filter((row) => ledgerFilter === "Todos" || row.kind === ledgerFilter);
  }, [ledger, ledgerFilter]);

  const handleSaveProductPoints = (p: ExtendedCatalogProduct) => {
    const raw = draftProdPoints[p.id] ?? (p.pointsCost != null ? String(p.pointsCost) : "");
    const nextCost = raw.trim() === "" ? null : Math.max(1, Number(raw) || 1);
    setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, pointsCost: nextCost } : x)));
    logAudit(
      "Canje de puntos",
      "Asignó puntos a producto",
      `${p.name}: ${p.pointsCost ?? "No canjeable"}`,
      `${p.name}: ${nextCost ?? "No canjeable"}`
    );
  };

  const handleCreateReward = () => {
    if (!rName.trim() || rCostPts <= 0) return;
    const newRw: DemoReward = {
      sku: rKind === "giftcard" ? `GC-${Date.now().toString().slice(-4)}` : `REW-${Date.now().toString().slice(-4)}`,
      product: rName.trim(),
      pointsCost: rCostPts,
      redeemedCount: 0,
      active: true,
      kind: rKind,
      valueClp: rKind === "giftcard" ? rValueClp : undefined,
      validityDays: rKind === "giftcard" ? rValidityDays : undefined,
    };
    setRewards((prev) => [newRw, ...prev]);
    logAudit("Canje de puntos", rKind === "giftcard" ? "Creó Giftcard" : "Creó recompensa", "Nueva", `${newRw.product} (${newRw.pointsCost} pts)`);
    setRName("");
    setNewOpen(false);
  };

  const handleConfirmManualRedeem = () => {
    const cl = clients.find((c) => c.id === redeemClientId);
    const opt = redeemableOptions.find((o) => o.key === redeemTargetSku) ?? redeemableOptions[0];
    if (!cl || !opt || cl.points < opt.cost) return;

    setClients((prev) => prev.map((c) => (c.id === cl.id ? { ...c, points: Math.max(0, c.points - opt.cost) } : c)));
    setRewards((prev) => prev.map((r) => (r.sku === opt.key ? { ...r, redeemedCount: r.redeemedCount + 1 } : r)));

    const gcCode = opt.kind === "Giftcard" ? `GC-PDR-${Math.floor(1000 + Math.random() * 9000)}` : undefined;
    setLedger((prev) => [
      {
        id: `led-${Date.now()}`,
        at: "Ahora",
        clientName: cl.name,
        clientEmail: cl.email,
        kind: opt.kind,
        itemLabel: opt.name,
        code: gcCode,
        pointsDelta: -opt.cost,
        valueClp: opt.valueClp,
      },
      ...prev,
    ]);
    logAudit("Canje de puntos", "Registró canje", `${cl.name} (${cl.points} pts)`, `${opt.name} (-${opt.cost} pts)`);
    setRedeemOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">05 · Clientes y Fidelización · Pan de Rey Club</p>
          <h1 className="font-[family-name:var(--font-instrument-serif)] text-3xl text-[#F5F1E6]">Canje de puntos y Giftcards</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!canEdit || redeemableOptions.length === 0}
            onClick={() => {
              setRedeemClientId(analytics.topClientsByPoints[0]?.id ?? "");
              setRedeemTargetSku(redeemableOptions[0]?.key ?? "");
              setRedeemOpen(true);
            }}
            className={`rounded-full border border-[#D4AF37]/60 px-3.5 py-1.5 text-xs text-[#D4AF37] disabled:opacity-40 ${FOCUS}`}
          >
            Simular canje
          </button>
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => setNewOpen(true)}
            className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-xs font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
          >
            + Nueva Giftcard / Recompensa
          </button>
        </div>
      </div>

      {/* 4 Pestañas */}
      <div className="flex flex-wrap gap-2 border-b border-[#2E2820] pb-2 text-xs">
        {(
          [
            { id: "resumen", label: "Resumen y Analítica" },
            { id: "catalogo", label: `Catálogo de Canjes (${rewards.length + products.filter((p) => (p.pointsCost ?? 0) > 0).length})` },
            { id: "historial", label: `Historial de Canjes (${ledger.length})` },
            { id: "reglas", label: "Reglas y Vencimientos" },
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

      {/* PESTAÑA 1: RESUMEN Y ANALÍTICA DE CANJES */}
      {tab === "resumen" && (
        <div className="space-y-5">
          {/* 5 KPIs Ejecutivos */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 text-xs">
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Puntos en circulación</p>
              <p className="mt-1 text-xl font-semibold text-[#D4AF37] tabular-nums">{analytics.totalPointsCirculating.toLocaleString("es-CL")} pts</p>
              <p className="text-[10px] text-[#A8A29E]">Pasivo ~{formatPrice(analytics.totalPointsCirculating * sysSettings.clpPerPoint)}</p>
            </div>
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Canjes realizados</p>
              <p className="mt-1 text-xl font-semibold text-[#FFFFFF] tabular-nums">{analytics.totalRedeemedCount}</p>
              <p className="text-[10px] text-[#A8A29E]">{analytics.totalPointsRedeemed.toLocaleString("es-CL")} pts consumidos</p>
            </div>
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Tasa de redención</p>
              <p className="mt-1 text-xl font-semibold text-[#4ADE80] tabular-nums">{analytics.redemptionRate}%</p>
              <p className="text-[10px] text-[#A8A29E]">Saludable: 35%–75%</p>
            </div>
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Listos para canjear</p>
              <p className="mt-1 text-xl font-semibold text-[#FFFFFF] tabular-nums">{analytics.readyToRedeemClients} / {analytics.regCount}</p>
              <p className="text-[10px] text-[#A8A29E]">Tienen ≥ {analytics.minCostActive} pts</p>
            </div>
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Canje más recurrente</p>
              <p className="mt-1 truncate text-base font-semibold text-[#D4AF37]" title={analytics.topReward?.product}>{analytics.topReward?.product ?? "—"}</p>
              <p className="text-[10px] text-[#A8A29E]">{analytics.topReward?.redeemedCount ?? 0} canjes</p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-12 text-xs">
            {/* Canjes más recurrentes (Productos y Giftcards) */}
            <div className={`${CARD} min-w-0 p-4 lg:col-span-5 space-y-3`}>
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">Canjes más recurrentes (Productos y Giftcards)</p>
                <span className="text-[10px] text-[#A8A29E]">{analytics.totalRedeemedCount} totales</span>
              </div>
              <div className="space-y-2.5">
                {analytics.sortedRewards.map((rw) => {
                  const pct = analytics.totalRedeemedCount > 0 ? Math.round((rw.redeemedCount / analytics.totalRedeemedCount) * 100) : 0;
                  return (
                    <div key={rw.sku} className="space-y-1 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <AdminStatusBadge label={rw.kind === "giftcard" ? "Giftcard" : "Producto"} tone={rw.kind === "giftcard" ? "gold" : "process"} />
                          <span className="truncate font-semibold text-[#FFFFFF]">{rw.product}</span>
                        </div>
                        <span className="shrink-0 font-semibold text-[#D4AF37] tabular-nums">{rw.redeemedCount} ({pct}%)</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#161616] overflow-hidden">
                        <div className="h-full bg-[#D4AF37]" style={{ width: `${Math.max(4, pct)}%` }} />
                      </div>
                      <p className="text-[10.5px] text-[#A8A29E]">
                        Costo: {rw.pointsCost} pts · Total: {(rw.redeemedCount * rw.pointsCost).toLocaleString("es-CL")} pts
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Análisis por Clientes (Quiénes tienen más puntos + Segmentación por saldo) */}
            <div className={`${CARD} min-w-0 p-4 lg:col-span-7 space-y-3`}>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">Análisis por Clientes: Ranking de Puntos y Segmentación por Saldo</p>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {analytics.balanceBrackets.map((br) => (
                  <div key={br.label} className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2.5 text-center">
                    <p className="text-base font-semibold text-[#FFFFFF] tabular-nums">{br.count}</p>
                    <p className="text-[10px] text-[#A8A29E]">{br.label}</p>
                  </div>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
                    <tr>
                      <th className="px-2.5 py-2">#</th>
                      <th className="px-2.5 py-2">Cliente</th>
                      <th className="px-2.5 py-2">Segmento</th>
                      <th className="px-2.5 py-2">Saldo puntos</th>
                      <th className="px-2.5 py-2">Estado canje</th>
                      <th className="px-2.5 py-2 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2E2820]">
                    {analytics.topClientsByPoints.map((cl, idx) => {
                      const canRedeem = cl.points >= analytics.minCostActive;
                      return (
                        <tr key={cl.id} className="hover:bg-[#1C1915]">
                          <td className="px-2.5 py-2 font-semibold text-[#D4AF37]">{idx + 1}</td>
                          <td className="px-2.5 py-2">
                            <p className="font-semibold text-[#FFFFFF]">{cl.name}</p>
                            <p className="text-[10.5px] text-[#A8A29E]">{cl.orders} pedidos · {formatPrice(cl.totalSpent)}</p>
                          </td>
                          <td className="px-2.5 py-2"><AdminStatusBadge label={cl.segment} tone="gold" /></td>
                          <td className="px-2.5 py-2 font-semibold text-[#D4AF37] tabular-nums">{cl.points.toLocaleString("es-CL")} pts</td>
                          <td className="px-2.5 py-2">
                            <AdminStatusBadge label={canRedeem ? "Listo para canjear" : "Acumulando"} tone={canRedeem ? "success" : "process"} />
                          </td>
                          <td className="px-2.5 py-2 text-right">
                            <button
                              type="button"
                              disabled={!canEdit || !canRedeem}
                              onClick={() => {
                                setRedeemClientId(cl.id);
                                setRedeemTargetSku(redeemableOptions[0]?.key ?? "");
                                setRedeemOpen(true);
                              }}
                              className={`rounded-full border border-[#D4AF37]/50 px-2.5 py-0.5 text-[11px] text-[#D4AF37] disabled:opacity-40 ${FOCUS}`}
                            >
                              Canjear
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA 2: CATÁLOGO DE CANJES (GIFTCARDS + PRODUCTOS CANJEABLES) */}
      {tab === "catalogo" && (
        <div className="space-y-5 text-xs">
          {/* Sub-bloque A: Giftcards y Recompensas */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">Giftcards y Recompensas del Club</p>
              <button type="button" disabled={!canEdit} onClick={() => setNewOpen(true)} className={`rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[11px] text-[#D4AF37] disabled:opacity-40 ${FOCUS}`}>
                + Agregar Giftcard / Recompensa
              </button>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {rewards.map((rw) => (
                <div key={rw.sku} className={`${CARD} p-4 space-y-2.5`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <AdminStatusBadge label={rw.kind === "giftcard" ? "Giftcard" : "Producto"} tone={rw.kind === "giftcard" ? "gold" : "process"} />
                      <p className="mt-1.5 text-sm font-semibold text-[#FFFFFF]">{rw.product}</p>
                      <p className="text-[11px] text-[#A8A29E]">
                        SKU {rw.sku} {rw.valueClp ? `· Valor ${formatPrice(rw.valueClp)}` : ""} {rw.validityDays ? `· Vig. ${rw.validityDays}d` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => {
                        setRewards((prev) => prev.map((x) => (x.sku === rw.sku ? { ...x, active: !x.active } : x)));
                        logAudit("Canje de puntos", "Alternó recompensa", rw.product, rw.active ? "Pausada" : "Activa");
                      }}
                    >
                      <AdminStatusBadge label={rw.active ? "Activa" : "Pausada"} tone={rw.active ? "success" : "warning"} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#2E2820] pt-2">
                    <span className="text-base font-semibold text-[#D4AF37] tabular-nums">{rw.pointsCost} pts</span>
                    <span className="text-[#A8A29E]">{rw.redeemedCount} canjes</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sub-bloque B: Productos del Catálogo Canjeables (conexión con Productos) */}
          <div className={`${CARD} p-4 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">Productos del Catálogo Canjeables por Puntos</p>
                <p className="text-[#A8A29E]">Asigna el monto de puntos a cualquier producto activo (dejar vacío = No canjeable).</p>
              </div>
              <input
                aria-label="Buscar producto canjeable"
                placeholder="Buscar producto o SKU..."
                value={prodFilterQ}
                onChange={(e) => setProdFilterQ(e.target.value)}
                className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
                  <tr>
                    <th className="px-3 py-2.5">SKU</th>
                    <th className="px-3 py-2.5">Producto</th>
                    <th className="px-3 py-2.5">Precio CLP</th>
                    <th className="px-3 py-2.5">Costo en puntos</th>
                    <th className="px-3 py-2.5">Valor por punto</th>
                    <th className="px-3 py-2.5 text-right">Estado / Guardar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E2820]">
                  {filteredProducts.map((p) => {
                    const draftVal = draftProdPoints[p.id] ?? (p.pointsCost != null ? String(p.pointsCost) : "");
                    const numericCost = draftVal.trim() ? Number(draftVal) : 0;
                    const clpPerPt = numericCost > 0 ? Math.round(p.price / numericCost) : 0;
                    return (
                      <tr key={p.id} className="hover:bg-[#1C1915]">
                        <td className="px-3 py-2.5 font-mono text-[#D4AF37]">{p.sku}</td>
                        <td className="px-3 py-2.5 font-semibold text-[#FFFFFF]">{p.name}</td>
                        <td className="px-3 py-2.5 tabular-nums">{formatPrice(p.price)}</td>
                        <td className="px-3 py-2.5">
                          <input
                            type="number"
                            min={0}
                            aria-label={`Puntos ${p.name}`}
                            placeholder="No canjeable"
                            value={draftVal}
                            onChange={(e) => setDraftProdPoints((prev) => ({ ...prev, [p.id]: e.target.value }))}
                            className={`w-32 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1 text-[#FFFFFF] ${FOCUS}`}
                          />
                        </td>
                        <td className="px-3 py-2.5 tabular-nums text-[#A8A29E]">
                          {clpPerPt > 0 ? `${formatPrice(clpPerPt)} / pto` : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <AdminStatusBadge label={p.pointsCost ? "Canjeable" : "No canjeable"} tone={p.pointsCost ? "success" : "process"} />
                            <button
                              type="button"
                              disabled={!canEdit}
                              onClick={() => handleSaveProductPoints(p)}
                              className={`rounded-full bg-[#D4AF37] px-3 py-1 font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
                            >
                              Guardar
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA 3: HISTORIAL DE CANJES Y MOVIMIENTOS */}
      {tab === "historial" && (
        <div className="space-y-4 text-xs">
          <div className={`${CARD} flex flex-wrap items-center justify-between gap-2 p-3`}>
            <div className="flex flex-wrap gap-1.5">
              {(["Todos", "Giftcard", "Producto", "Ajuste"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setLedgerFilter(f)}
                  className={`rounded-full px-3 py-1 font-medium ${FOCUS} ${
                    ledgerFilter === f ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#0B0B0B] text-[#F5F1E6]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={!canEdit || redeemableOptions.length === 0}
              onClick={() => setRedeemOpen(true)}
              className={`rounded-full bg-[#D4AF37] px-3.5 py-1 font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
            >
              + Registrar canje manual
            </button>
          </div>

          <div className={`${CARD} overflow-x-auto`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
                <tr>
                  <th className="px-3 py-2.5">Fecha</th>
                  <th className="px-3 py-2.5">Cliente</th>
                  <th className="px-3 py-2.5">Tipo</th>
                  <th className="px-3 py-2.5">Recompensa / Giftcard</th>
                  <th className="px-3 py-2.5">Puntos</th>
                  <th className="px-3 py-2.5 text-right">Valor CLP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E2820]">
                {filteredLedger.map((row) => (
                  <tr key={row.id} className="hover:bg-[#1C1915]">
                    <td className="px-3 py-2.5 text-[#A8A29E]">{row.at}</td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#FFFFFF]">{row.clientName}</p>
                      <p className="text-[10.5px] text-[#A8A29E]">{row.clientEmail}</p>
                    </td>
                    <td className="px-3 py-2.5"><AdminStatusBadge label={row.kind} tone={row.kind === "Giftcard" ? "gold" : "process"} /></td>
                    <td className="px-3 py-2.5">
                      <p className="text-[#F5F1E6]">{row.itemLabel}</p>
                      {row.code && <p className="font-mono text-[10.5px] text-[#D4AF37]">Código: {row.code}</p>}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-amber-300 tabular-nums">{row.pointsDelta} pts</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#4ADE80]">{formatPrice(row.valueClp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PESTAÑA 4: REGLAS Y VENCIMIENTOS */}
      {tab === "reglas" && (
        <div className={`${CARD} p-5 space-y-4 text-xs max-w-3xl`}>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">Reglas de Acumulación, Canje y Vencimiento</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[#A8A29E]">CLP por cada 1 punto acumulado</label>
              <input
                type="number"
                aria-label="CLP por punto acumulado"
                value={sysSettings.pointsPerClp}
                onChange={(e) => setSysSettings((prev) => ({ ...prev, pointsPerClp: Math.max(1, Number(e.target.value) || 1) }))}
                className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}
              />
            </div>
            <div>
              <label className="text-[#A8A29E]">Valor referencial de 1 punto en CLP</label>
              <input
                type="number"
                aria-label="Valor CLP por punto"
                value={sysSettings.clpPerPoint}
                onChange={(e) => setSysSettings((prev) => ({ ...prev, clpPerPoint: Math.max(1, Number(e.target.value) || 1) }))}
                className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}
              />
            </div>
            <div>
              <label className="text-[#A8A29E]">Vencimiento de puntos por inactividad (días)</label>
              <input
                type="number"
                aria-label="Días vencimiento puntos"
                value={expiryDays}
                onChange={(e) => setExpiryDays(Math.max(30, Number(e.target.value) || 180))}
                className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}
              />
            </div>
            <div>
              <label className="text-[#A8A29E]">Mínimo de puntos para primer canje</label>
              <input
                type="number"
                aria-label="Mínimo primer canje"
                value={minFirstRedeem}
                onChange={(e) => setMinFirstRedeem(Math.max(0, Number(e.target.value) || 0))}
                className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-[#F5F1E6]">
            <input type="checkbox" checked={allowOnCampaigns} onChange={(e) => setAllowOnCampaigns(e.target.checked)} className="accent-[#D4AF37]" />
            <span>Permitir canjear puntos en productos de Campañas (Navidad / Temporada)</span>
          </label>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!canEdit}
              onClick={() => logAudit("Canje de puntos", "Actualizó reglas Club", "Parámetros", `${sysSettings.pointsPerClp} CLP/pto · Venc. ${expiryDays}d`)}
              className={`rounded-full bg-[#D4AF37] px-5 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
            >
              Guardar reglas del programa
            </button>
          </div>
        </div>
      )}

      {/* MODAL NUEVA GIFTCARD / RECOMPENSA */}
      {newOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Nueva Giftcard o Recompensa">
          <div className={`${CARD} w-full max-w-md space-y-3 p-5 text-xs`}>
            <h2 className="text-base font-semibold text-[#FFFFFF]">Nueva Giftcard o Recompensa</h2>
            <div className="flex gap-2 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-1">
              {(
                [
                  { id: "giftcard", label: "Giftcard (Vale CLP)" },
                  { id: "product", label: "Producto especial" },
                ] as const
              ).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setRKind(k.id)}
                  className={`flex-1 rounded-md py-1.5 font-medium ${rKind === k.id ? "bg-[#D4AF37] text-[#0B0B0B]" : "text-[#A8A29E]"}`}
                >
                  {k.label}
                </button>
              ))}
            </div>

            <div>
              <label className="text-[#A8A29E]">Nombre *</label>
              <input
                aria-label="Nombre recompensa o giftcard"
                placeholder={rKind === "giftcard" ? "Ej. Giftcard Pan de Rey $15.000" : "Ej. Caja Degustación"}
                value={rName}
                onChange={(e) => setRName(e.target.value)}
                className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {rKind === "giftcard" && (
                <div>
                  <label className="text-[#A8A29E]">Valor facial (CLP) *</label>
                  <input type="number" aria-label="Valor CLP giftcard" value={rValueClp} onChange={(e) => setRValueClp(Math.max(1000, Number(e.target.value) || 1000))} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                </div>
              )}
              <div>
                <label className="text-[#A8A29E]">Costo en puntos *</label>
                <input type="number" aria-label="Costo en puntos" value={rCostPts} onChange={(e) => setRCostPts(Math.max(10, Number(e.target.value) || 10))} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
              </div>
              {rKind === "giftcard" && (
                <div>
                  <label className="text-[#A8A29E]">Vigencia (días)</label>
                  <input type="number" aria-label="Vigencia giftcard días" value={rValidityDays} onChange={(e) => setRValidityDays(Math.max(7, Number(e.target.value) || 90))} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setNewOpen(false)} className={`rounded-full border border-[#2E2820] px-4 py-1 text-[#F5F1E6] ${FOCUS}`}>Cancelar</button>
              <button type="button" disabled={!rName.trim()} onClick={handleCreateReward} className={`rounded-full bg-[#D4AF37] px-4 py-1 font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}>
                Crear {rKind === "giftcard" ? "Giftcard" : "recompensa"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL SIMULAR / REGISTRAR CANJE */}
      {redeemOpen && (() => {
        const selClient = analytics.topClientsByPoints.find((c) => c.id === redeemClientId) ?? analytics.topClientsByPoints[0];
        const selOpt = redeemableOptions.find((o) => o.key === redeemTargetSku) ?? redeemableOptions[0];
        const insufficient = !selClient || !selOpt || selClient.points < selOpt.cost;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Registrar canje de puntos">
            <div className={`${CARD} w-full max-w-md space-y-3 p-5 text-xs`}>
              <h2 className="text-base font-semibold text-[#FFFFFF]">Registrar canje de puntos</h2>
              <div>
                <label className="text-[#A8A29E]">Cliente registrado *</label>
                <select aria-label="Cliente canje" value={redeemClientId} onChange={(e) => setRedeemClientId(e.target.value)} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                  {analytics.topClientsByPoints.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.points} pts)</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[#A8A29E]">Giftcard o Producto canjeable *</label>
                <select aria-label="Recompensa canje" value={redeemTargetSku} onChange={(e) => setRedeemTargetSku(e.target.value)} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
                  {redeemableOptions.map((o) => (
                    <option key={o.key} value={o.key}>{o.label}</option>
                  ))}
                </select>
              </div>
              {insufficient && selClient && selOpt && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
                  Saldo insuficiente: <strong>{selClient.name}</strong> tiene {selClient.points} pts y requiere {selOpt.cost} pts.
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setRedeemOpen(false)} className={`rounded-full border border-[#2E2820] px-4 py-1 text-[#F5F1E6] ${FOCUS}`}>Cancelar</button>
                <button type="button" disabled={insufficient} onClick={handleConfirmManualRedeem} className={`rounded-full bg-[#D4AF37] px-4 py-1 font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}>
                  Confirmar canje
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
