"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ReyosCampanasModule } from "@/components/preview/admin/ReyosCampanasModule";
import { ReyosCatalogoModule } from "@/components/preview/admin/ReyosCatalogoModule";
import { ReyosClientesModule } from "@/components/preview/admin/ReyosClientesModule";
import { ReyosConfiguracionModule } from "@/components/preview/admin/ReyosConfiguracionModule";
import { ReyosDashboardModule } from "@/components/preview/admin/ReyosDashboardModule";
import { ReyosFidelizacionModule } from "@/components/preview/admin/ReyosFidelizacionModule";
import { ReyosFinanzasModule } from "@/components/preview/admin/ReyosFinanzasModule";
import { ReyosPromocionesModule } from "@/components/preview/admin/ReyosPromocionesModule";
import { ReyosResenasModule } from "@/components/preview/admin/ReyosResenasModule";
import { ReyosSucursalesModule } from "@/components/preview/admin/ReyosSucursalesModule";
import { ReyosVigiaView } from "@/components/preview/admin/ReyosVigiaView";
import { canPerformAction, type CustomRoleDef, type ReyosRole } from "@/lib/preview/reyos-rbac";
import {
  bulkUploadImagesBySkuAction,
  setProductsActiveAction,
  saveCustomRoleAction,
  saveSystemSettingsAction,
  toggleSystemModuleAction,
  updateOrderStatusAction,
} from "@/lib/reyos/actions";
import {
  createInitialUnifiedState,
  loadReyosUnifiedState,
  makeAuditEntry,
  resetReyosUnifiedState,
  saveReyosUnifiedState,
  type ExtendedCatalogProduct,
  type ReyosUnifiedState,
} from "@/lib/preview/reyos-store";
import {
  Reyos2ComandasView,
  Reyos2OrderDetailModal,
  Reyos2PedidosView,
} from "@/components/preview/admin/Reyos2PedidosComandas";
import { Reyos2RetirosModule } from "@/components/preview/admin/Reyos2RetirosModule";
import {
  Reyos2SecondaryModules,
  type DemoAuditEntry,
  type DemoCampaign,
  type DemoClient,
  type DemoReview,
  type DemoReward,
  type DemoStaffUser,
  type DemoStoreBlock,
  type DemoStoreItem,
  type Reyos2SecondaryView,
} from "@/components/preview/admin/Reyos2SecondaryModules";
import {
  DEMO_CATALOG_TAXONOMY,
  type AdminCouponItem,
  type AdminProductItem,
} from "@/lib/preview/admin-demo-data";
import { type Reyos2Order } from "@/lib/preview/reyos2-demo-data";
import { formatPrice } from "@/lib/preview/demo-data";

type Reyos2View =
  | "dashboard"
  | "retiros"
  | "pedidos"
  | "vigia_impresion"
  | "comandas"
  | "catalogo"
  | "usuarios_roles"
  | "auditoria"
  | Reyos2SecondaryView;

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";
const CARD = "rounded-xl border border-[#2E2820] bg-[#161616]";
const CAT_CARD = "rounded-2xl border border-[#A3835B]/45 bg-[#161616]";

const NAV_DOMAINS: { num: string; label: string; items: { id: Reyos2View; label: string; badge?: string; requiresModule?: string }[] }[] = [
  { num: "01", label: "Seguimiento y control", items: [{ id: "dashboard", label: "Dashboard" }] },
  {
    num: "02",
    label: "Operación",
    items: [
      { id: "pedidos", label: "Pedidos", badge: "7" },
      { id: "vigia_impresion", label: "Vigía de impresión" },
      { id: "retiros", label: "Retiros por día", badge: "Navidad" },
      { id: "comandas", label: "Comandas 80mm" },
    ],
  },
  { num: "03", label: "Producto y categorías", items: [{ id: "catalogo", label: "Productos" }] },
  {
    num: "04",
    label: "Comercial y Marketing",
    items: [
      { id: "campanas", label: "Campañas" },
      { id: "promociones", label: "Promociones" },
    ],
  },
  {
    num: "05",
    label: "Clientes y Fidelización",
    items: [
      { id: "clientes_rfm", label: "Clientes" },
      { id: "fidelizacion", label: "Canje de puntos" },
      { id: "resenas", label: "Reseñas" },
    ],
  },
  {
    num: "06",
    label: "Finanzas",
    items: [
      { id: "finanzas", label: "Análisis de ventas" },
      { id: "cierre_diario", label: "Venta diaria y Cierre" },
    ],
  },
  {
    num: "07",
    label: "Configuración",
    items: [
      { id: "sucursales", label: "Sucursales" },
      { id: "usuarios_roles", label: "Usuarios y Roles" },
      { id: "sistema_auditoria", label: "Configuración" },
      { id: "auditoria", label: "Auditoría" },
    ],
  },
];

export function Reyos2Workspace({
  initialServerState,
  staffDisplayName,
}: {
  initialServerState?: ReyosUnifiedState;
  staffDisplayName?: string;
} = {}) {
  const isSupabaseMode = Boolean(initialServerState);
  const [view, setView] = useState<Reyos2View>("dashboard");
  const [rolePreview, setRolePreview] = useState<ReyosRole>(initialServerState?.rolePreview ?? "Superadmin");
  const [uiState, setUiState] = useState<"normal" | "empty" | "loading" | "error" | "denied" | "success">("normal");
  const [retirosNavFilter, setRetirosNavFilter] = useState<{ date: "2026-12-22" | "2026-12-23" | "2026-12-24"; origin: "Todos" | "Campaña" | "Venta normal" } | null>(null);
  const [hydrated, setHydrated] = useState(isSupabaseMode);

  // Estado compartido (en /preview usa localStorage; en /admin usa datos reales de Supabase)
  const initialSeed = initialServerState ?? createInitialUnifiedState();
  const [orders, setOrders] = useState<Reyos2Order[]>(initialSeed.orders);
  const [days, setDays] = useState(initialSeed.days);
  const [reservations, setReservations] = useState(initialSeed.reservations);
  const [selectedOrder, setSelectedOrder] = useState<Reyos2Order | null>(null);
  const [products, setProducts] = useState<ExtendedCatalogProduct[]>(initialSeed.products);
  const [departments, setDepartments] = useState<string[]>(initialSeed.departments);
  const [categories, setCategories] = useState<string[]>(initialSeed.categories);
  const [collections, setCollections] = useState<string[]>(initialSeed.collections);
  const [editingProd, setEditingProd] = useState<AdminProductItem | null>(null);
  const [newVariantGroup, setNewVariantGroup] = useState<"Relleno" | "Cobertura" | "Adicional">("Relleno");
  const [newVariantChoice, setNewVariantChoice] = useState("");
  const [bulkStep, setBulkStep] = useState<0 | 1 | 2 | 3>(0);

  const [campaigns, setCampaigns] = useState<DemoCampaign[]>(initialSeed.campaigns);
  const [promotions, setPromotions] = useState<(AdminCouponItem & { scope?: string; linkedCampaignId?: string })[]>(initialSeed.promotions);
  const [storeBlocks, setStoreBlocks] = useState<DemoStoreBlock[]>(initialSeed.storeBlocks);
  const [clients, setClients] = useState<DemoClient[]>(initialSeed.clients);
  const [rewards, setRewards] = useState<DemoReward[]>(initialSeed.rewards);
  const [reviews, setReviews] = useState<DemoReview[]>(initialSeed.reviews);
  const [closures, setClosures] = useState(initialSeed.closures);
  const [staffUsers, setStaffUsers] = useState<DemoStaffUser[]>(initialSeed.staffUsers);
  const [customRoles, setCustomRoles] = useState<CustomRoleDef[]>(initialSeed.customRoles ?? []);
  const [stores, setStores] = useState<DemoStoreItem[]>(initialSeed.stores);
  const [sysModules, setSysModules] = useState(initialSeed.sysModules);
  const [sysSettings, setSysSettings] = useState(initialSeed.sysSettings);
  const [auditLog, setAuditLog] = useState<DemoAuditEntry[]>(initialSeed.auditLog);
  const [activeDynamicMod, setActiveDynamicMod] = useState<string | null>(null);
  const [globalQuery, setGlobalQuery] = useState("");

  const [mobileMenu, setMobileMenu] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  const logAudit = (module: string, action: string, detail: string) => {
    setAuditLog((prev) => [makeAuditEntry(rolePreview, module, action, "—", detail), ...prev]);
  };

  const logStructuredAudit = (module: string, action: string, prevVal: string, nextVal: string, reason?: string) => {
    setAuditLog((prev) => [makeAuditEntry(rolePreview, module, action, prevVal, nextVal, reason), ...prev]);
  };

  // Hidratar desde localStorage al montar (solo en modo /preview)
  useEffect(() => {
    if (isSupabaseMode) return;
    const t = window.setTimeout(() => {
      const saved = loadReyosUnifiedState();
      setRolePreview(saved.rolePreview);
      setOrders(saved.orders);
      setDays(saved.days);
      setReservations(saved.reservations);
      setProducts(saved.products);
      setDepartments(saved.departments);
      setCategories(saved.categories);
      setCollections(saved.collections);
      setCampaigns(saved.campaigns);
      setPromotions(saved.promotions);
      setStoreBlocks(saved.storeBlocks);
      setClients(saved.clients);
      setRewards(saved.rewards);
      setReviews(saved.reviews);
      setClosures(saved.closures);
      setStaffUsers(saved.staffUsers);
      setCustomRoles(saved.customRoles ?? initialSeed.customRoles ?? []);
      setStores(saved.stores);
      setSysModules(saved.sysModules);
      setSysSettings(saved.sysSettings);
      setAuditLog(saved.auditLog);
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  // Persistir automáticamente cada cambio en el almacén único (solo en modo /preview)
  useEffect(() => {
    if (isSupabaseMode || !hydrated) return;
    saveReyosUnifiedState({
      ...initialSeed,
      rolePreview,
      orders,
      days,
      reservations,
      products,
      departments,
      categories,
      collections,
      campaigns,
      promotions,
      storeBlocks,
      clients,
      rewards,
      reviews,
      closures,
      staffUsers,
      customRoles,
      stores,
      sysModules,
      sysSettings: { ...initialSeed.sysSettings, ...sysSettings },
      auditLog,
    });
  });

  // Reconciliación automática Pedidos ↔ Retiros ↔ Auditoría (+ Supabase en modo producción)
  const setOrdersReconciled: React.Dispatch<React.SetStateAction<Reyos2Order[]>> = (updater) => {
    setOrders((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (isSupabaseMode) {
        const statusToDb = (s: Reyos2Order["orderStatus"]) =>
          s === "En preparación"
            ? ("preparing" as const)
            : s === "Listo para retirar"
              ? ("ready_for_pickup" as const)
              : s === "Entregado"
                ? ("delivered" as const)
                : s === "Cancelado"
                  ? ("cancelled" as const)
                  : null;
        for (const n of next) {
          const old = prev.find((p) => p.id === n.id);
          if (old && old.orderStatus !== n.orderStatus && n.id.includes("-") && n.id.length > 20) {
            const dbNext = statusToDb(n.orderStatus);
            if (dbNext) void updateOrderStatusAction({ orderId: n.id, nextStatus: dbNext });
          }
        }
      }
      setReservations((prevRes) =>
        prevRes.map((r) => {
          const match = next.find((o) => o.id === r.orderId || o.orderNumber === r.orderNumber);
          if (!match) return r;
          return {
            ...r,
            paymentStatus: match.paymentStatus,
            orderStatus: match.orderStatus,
            paidAmount: match.paidAmount,
            reservationStatus: match.orderStatus === "Cancelado" ? "Cancelada" : match.paymentStatus === "Aprobado" ? "Activa" : r.reservationStatus,
          };
        })
      );
      return next;
    });
  };

  const handleResetDemo = () => {
    const fresh = resetReyosUnifiedState();
    setRolePreview(fresh.rolePreview);
    setOrders(fresh.orders);
    setDays(fresh.days);
    setReservations(fresh.reservations);
    setProducts(fresh.products);
    setDepartments(fresh.departments);
    setCategories(fresh.categories);
    setCollections(fresh.collections);
    setCampaigns(fresh.campaigns);
    setPromotions(fresh.promotions);
    setStoreBlocks(fresh.storeBlocks);
    setClients(fresh.clients);
    setRewards(fresh.rewards);
    setReviews(fresh.reviews);
    setClosures(fresh.closures);
    setStaffUsers(fresh.staffUsers);
    setCustomRoles(fresh.customRoles ?? []);
    setStores(fresh.stores);
    setSysModules(fresh.sysModules);
    setSysSettings(fresh.sysSettings);
    setAuditLog(fresh.auditLog);
    setActiveDynamicMod(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setSelectedOrder(null);
        setEditingProd(null);
        setBulkStep(0);
        setMobileMenu(false);
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openOrderById = (orderId: string) => {
    const found = orders.find((o) => o.id === orderId) ?? orders[0];
    setSelectedOrder(found);
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="border-b border-[#2E2820] px-5 py-4">
        <Link href={isSupabaseMode ? "/admin" : "/preview/admin"} className={`flex flex-col items-start gap-1.5 rounded-lg ${FOCUS}`}>
          <Image src="/logo.png" alt="Pan de Rey" width={160} height={160} className="h-20 w-auto object-contain" priority />
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              {isSupabaseMode ? "Pan de Rey · CMS" : "ReyOS 2.1 · Mockup Integral"}
            </p>
            <p className="text-[12.5px] font-semibold text-[#FFFFFF]">
              {isSupabaseMode ? "Conectado a Supabase" : "Plataforma CMS Coherente"}
            </p>
          </div>
        </Link>
      </div>
      <nav aria-label="Dominios ReyOS 2.1" className="flex-1 space-y-3 overflow-y-auto px-3 py-4">
        {NAV_DOMAINS.map((dom) => (
          <div key={dom.num}>
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#B2A996]">{dom.num} · {dom.label}</p>
            <div className="space-y-0.5">
              {dom.items.map((it) => {
                const active = !activeDynamicMod && view === it.id;
                const badgeVal = it.id === "pedidos" ? String(orders.length) : it.id === "retiros" ? String(campaigns.length) : it.badge;
                return (
                  <button key={it.id} type="button" onClick={() => { setView(it.id); setActiveDynamicMod(null); setMobileMenu(false); }} className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-[12.5px] transition-colors ${FOCUS} ${active ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "text-[#F5F1E6] hover:bg-[#1C1915]"}`}>
                    <span className="truncate">{it.label}</span>
                    {badgeVal && <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${active ? "bg-[#0B0B0B] text-[#D4AF37]" : "bg-[#2E2820] text-[#D4AF37]"}`}>{badgeVal}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {sysModules.some((m) => m.enabled) && (
          <div>
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">08 · Módulos Activados</p>
            <div className="space-y-0.5">
              {sysModules
                .filter((m) => m.enabled)
                .map((m) => {
                  const active = activeDynamicMod === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => { setActiveDynamicMod(m.key); setMobileMenu(false); }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-[12.5px] transition-colors ${FOCUS} ${active ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "text-[#F5F1E6] hover:bg-[#1C1915]"}`}
                    >
                      <span className="truncate">{m.label.split(" (")[0]}</span>
                      <span className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${active ? "bg-[#0B0B0B] text-[#D4AF37]" : "bg-[#11311E] text-[#4ADE80]"}`}>ON</span>
                    </button>
                  );
                })}
            </div>
          </div>
        )}
      </nav>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#0B0B0B] text-[#FFFFFF]">
      <aside className="hidden w-64 shrink-0 border-r border-[#2E2820] bg-[#12100D] lg:block">{sidebar}</aside>

      {mobileMenu && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button type="button" aria-label="Cerrar menú" className="fixed inset-0 bg-black/75" onClick={() => setMobileMenu(false)} />
          <aside className="relative z-10 w-72 border-r border-[#2E2820] bg-[#12100D]">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-[#2E2820] bg-[#0B0B0B]/95 px-4 py-3 backdrop-blur md:px-8">
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setMobileMenu(true)} aria-label="Abrir menú" className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#2E2820] text-[#F5F1E6] lg:hidden ${FOCUS}`}>☰</button>
            <span className="rounded-full border border-dashed border-[#A3835B]/45 px-2.5 py-0.5 text-[10.5px] text-[#B2A996]">
              {isSupabaseMode ? `Pan de Rey · Supabase · SLA ${sysSettings.orderPrepSlaMinutes}m` : `ReyOS 2.1 · Demostración Conectada · SLA ${sysSettings.orderPrepSlaMinutes}m`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setCmdOpen(true)} className={`rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1 text-[11px] text-[#B2A996] hover:border-[#D4AF37]/50 ${FOCUS}`}>Buscar · Ctrl K</button>
            {isSupabaseMode ? (
              <>
                <span className="rounded-full border border-[#D4AF37]/40 bg-[#161616] px-3 py-1 text-[11px] text-[#F5F1E6]">
                  {staffDisplayName ?? "Staff"} · <strong className="text-[#D4AF37]">{rolePreview}</strong>
                </span>
                <Link href="/" className={`rounded-full border border-[#2E2820] bg-[#161616] px-3 py-1 text-[11px] text-[#B2A996] hover:text-[#FFFFFF] ${FOCUS}`}>
                  Ver tienda →
                </Link>
              </>
            ) : (
              <>
                <button type="button" onClick={handleResetDemo} className={`rounded-full border border-[#D4AF37]/50 bg-[#161616] px-3 py-1 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B0B0B] ${FOCUS}`}>Restablecer demo</button>
                <select aria-label="Simular rol" value={rolePreview} onChange={(e) => setRolePreview(e.target.value as typeof rolePreview)} className={`rounded-full border border-[#2E2820] bg-[#161616] px-3 py-1 text-[11px] text-[#F5F1E6] ${FOCUS}`}>
                  <option value="Superadmin">Rol: Superadmin</option>
                  <option value="Gerente">Rol: Gerente</option>
                  <option value="Operaciones">Rol: Operaciones</option>
                  <option value="Marketing">Rol: Marketing</option>
                </select>
                <select aria-label="Estado UX" value={uiState} onChange={(e) => setUiState(e.target.value as typeof uiState)} className={`rounded-full border border-[#2E2820] bg-[#161616] px-3 py-1 text-[11px] text-[#D4AF37] ${FOCUS}`}>
                  <option value="normal">UX: Con datos</option>
                  <option value="empty">UX: Vacío ($0)</option>
                  <option value="loading">UX: Cargando</option>
                  <option value="error">UX: Error</option>
                  <option value="denied">UX: Permisos insuficientes</option>
                  <option value="success">UX: Éxito / Confirmación</option>
                </select>
              </>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 p-4 md:p-8">
          {uiState === "denied" && <div className="rounded-xl border border-[#EF4444]/45 bg-[#EF4444]/10 p-4 text-[13px] text-[#F87171]"><strong>Permisos insuficientes (403):</strong> El rol ({rolePreview}) no tiene autorización para esta operación.</div>}
          {uiState === "success" && <div className="rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/10 p-4 text-[13px] text-[#4ADE80]"><strong>Confirmación:</strong> Operación registrada en el estado compartido y auditoría.</div>}

          {!activeDynamicMod && !canPerformAction(rolePreview, view, "read") && (
            <div role="alert" className="rounded-xl border border-[#EF4444]/45 bg-[#EF4444]/10 p-5 text-[13px] text-[#F87171]">
              <strong>Acceso bloqueado por RBAC (403):</strong> El rol <strong>{rolePreview}</strong> no tiene autorización para acceder al módulo <strong>{view}</strong>.
            </div>
          )}

          {/* 01 — DASHBOARD (3 niveles: Alertas+KPIs, Evolución/Desgloses/Top, Pulso operativo) */}
          {!activeDynamicMod && canPerformAction(rolePreview, view, "read") && view === "dashboard" && (
            <ReyosDashboardModule
              rolePreview={rolePreview}
              orders={uiState === "empty" ? [] : orders}
              products={products}
              campaignReservedUnits={reservations.filter((r) => r.reservationStatus === "Activa" || r.reservationStatus === "Pendiente de pago").reduce((s, r) => s + r.units, 0)}
              campaignTotalQuota={days.reduce((s, d) => s + d.originalQuota + d.authorizedExtra, 0)}
              onNavigate={(target) => setView(target)}
              onSelectOrder={(o) => setSelectedOrder(o)}
            />
          )}

          {/* 02 — OPERACIÓN */}
          {!activeDynamicMod && canPerformAction(rolePreview, view, "read") && view === "retiros" && (
            <Reyos2RetirosModule
              key={`${retirosNavFilter?.date ?? "2026-12-22"}-${retirosNavFilter?.origin ?? "Todos"}`}
              days={days}
              reservations={reservations}
              setReservations={setReservations}
              initialDate={retirosNavFilter?.date}
              initialOriginFilter={retirosNavFilter?.origin}
              onOpenOrder={openOrderById}
            />
          )}
          {!activeDynamicMod && canPerformAction(rolePreview, view, "read") && view === "pedidos" && <Reyos2PedidosView orders={orders} setOrders={setOrdersReconciled} onSelectOrder={setSelectedOrder} onOpenVigia={() => setView("vigia_impresion")} rolePreview={rolePreview} />}
          {!activeDynamicMod && canPerformAction(rolePreview, view, "read") && view === "vigia_impresion" && (
            <ReyosVigiaView
              orders={orders}
              onSelectOrder={setSelectedOrder}
              onGoComandas={() => setView("comandas")}
              onBackPedidos={() => setView("pedidos")}
            />
          )}
          {!activeDynamicMod && canPerformAction(rolePreview, view, "read") && view === "comandas" && (
            <Reyos2ComandasView
              orders={orders}
              setOrders={setOrdersReconciled}
              config={{
                comandaHeaderText: sysSettings.comandaHeaderText,
                comandaFooterText: sysSettings.comandaFooterText,
                comandaShowPickupCode: sysSettings.comandaShowPickupCode,
                comandaShowObservations: sysSettings.comandaShowObservations,
                paperWidth: sysSettings.paperWidth,
                defaultPrintCopies: sysSettings.defaultPrintCopies,
                autoPrintOnPaid: sysSettings.autoPrintOnPaid,
              }}
              onChangeConfig={(patch) => setSysSettings((prev) => ({ ...prev, ...patch }))}
            />
          )}

          {/* 03 — CATÁLOGO (Drawer 1 vista + SKU/sub-SKU automático + Taxonomía + Carga Masiva Dry-Run) */}
          {!activeDynamicMod && canPerformAction(rolePreview, view, "read") && view === "catalogo" && (
            <ReyosCatalogoModule
              products={products}
              setProducts={setProducts}
              departments={departments}
              setDepartments={setDepartments}
              categories={categories}
              setCategories={setCategories}
              collections={collections}
              setCollections={setCollections}
              campaigns={campaigns.map((c) => ({ id: c.id, name: c.name }))}
              canEdit={canPerformAction(rolePreview, "catalogo", "update")}
              logAudit={logStructuredAudit}
              onBulkUploadImages={isSupabaseMode ? (fd) => bulkUploadImagesBySkuAction(fd) : undefined}
              onSetProductsActive={isSupabaseMode ? (ids, isActive) => setProductsActiveAction({ productIds: ids, isActive }) : undefined}
            />
          )}

          {/* 04 — CAMPAÑAS (CRUD completo + Detalle por día + Rendimiento) */}
          {!activeDynamicMod && canPerformAction(rolePreview, view, "read") && view === "campanas" && (
            <ReyosCampanasModule
              campaigns={campaigns}
              setCampaigns={setCampaigns}
              products={products}
              stores={stores}
              days={days}
              setDays={setDays}
              reservations={reservations}
              setReservations={setReservations}
              campaignProducts={products
                .filter((p) => p.isCampaign || p.department.toLowerCase().includes("navidad") || p.name.toLowerCase().includes("jamón") || p.isActive)
                .map((p) => p.name)}
              canEdit={canPerformAction(rolePreview, "campanas", "update")}
              onGoToRetiros={(date) => {
                setRetirosNavFilter({ date, origin: "Campaña" });
                setView("retiros");
              }}
              logAudit={logStructuredAudit}
            />
          )}

          {/* 04 — PROMOCIONES Y CUPONES (Gestión + Rendimiento + Canastas) */}
          {canPerformAction(rolePreview, view, "read") && view === "promociones" && (
            <ReyosPromocionesModule
              promotions={promotions}
              setPromotions={setPromotions}
              products={products}
              departments={departments}
              categories={categories}
              campaigns={campaigns}
              orders={orders}
              canEdit={canPerformAction(rolePreview, "promociones", "update")}
              logAudit={logStructuredAudit}
            />
          )}

          {/* 05 — CLIENTES, CRM, RFM, LTV Y CRECIMIENTO */}
          {canPerformAction(rolePreview, view, "read") && view === "clientes_rfm" && (
            <ReyosClientesModule
              clients={clients}
              setClients={setClients}
              orders={orders}
              departments={departments}
              categories={categories}
              canEdit={canPerformAction(rolePreview, "clientes_rfm", "update")}
              logAudit={logStructuredAudit}
            />
          )}

          {/* 05 — CANJE DE PUNTOS, GIFTCARDS Y ANALÍTICA DE FIDELIZACIÓN */}
          {canPerformAction(rolePreview, view, "read") && view === "fidelizacion" && (
            <ReyosFidelizacionModule
              rewards={rewards}
              setRewards={setRewards}
              products={products}
              setProducts={setProducts}
              clients={clients}
              setClients={setClients}
              sysSettings={sysSettings}
              setSysSettings={(updater) => setSysSettings((prev) => ({ ...prev, ...(typeof updater === "function" ? updater(prev) : updater) }))}
              canEdit={canPerformAction(rolePreview, "fidelizacion", "update")}
              logAudit={logStructuredAudit}
            />
          )}

          {/* 05 — RESEÑAS, MODERACIÓN Y PRUEBA SOCIAL */}
          {canPerformAction(rolePreview, view, "read") && view === "resenas" && (
            <ReyosResenasModule
              reviews={reviews}
              setReviews={setReviews}
              rolePreview={rolePreview}
              canEdit={canPerformAction(rolePreview, "resenas", "approve")}
              logAudit={logStructuredAudit}
            />
          )}

          {/* 06 — FINANZAS: ANÁLISIS DE VENTAS Y VENTA DIARIA / CIERRE DEL DÍA */}
          {canPerformAction(rolePreview, view, "read") && (view === "finanzas" || view === "cierre_diario") && (
            <ReyosFinanzasModule
              mode={view}
              orders={orders}
              closures={closures}
              setClosures={setClosures}
              rolePreview={rolePreview}
              canEdit={canPerformAction(rolePreview, view, "create")}
              logAudit={logStructuredAudit}
            />
          )}

          {/* 07 — SUCURSALES, HORARIOS FLEXIBLES Y OPERACIÓN */}
          {canPerformAction(rolePreview, view, "read") && view === "sucursales" && (
            <ReyosSucursalesModule
              stores={stores}
              setStores={setStores}
              deliveryEnabled={!!sysModules.find((m) => m.key === "delivery")?.enabled}
              canEdit={canPerformAction(rolePreview, "sucursales", "update")}
              logAudit={logStructuredAudit}
            />
          )}

          {/* 07 — CONFIGURACIÓN, USUARIOS Y ROLES Y AUDITORÍA (SEPARADOS COMO EN EL PUBLICADO) */}
          {!activeDynamicMod &&
            canPerformAction(rolePreview, view, "read") &&
            (view === "sistema_auditoria" || view === "usuarios_roles" || view === "auditoria") && (
              <ReyosConfiguracionModule
                mode={view === "usuarios_roles" ? "usuarios_roles" : view === "auditoria" ? "auditoria" : "configuracion"}
                rolePreview={rolePreview}
                staffUsers={staffUsers}
                setStaffUsers={setStaffUsers}
                customRoles={customRoles}
                setCustomRoles={setCustomRoles}
                sysModules={sysModules}
                setSysModules={setSysModules}
                sysSettings={sysSettings}
                setSysSettings={(updater) => setSysSettings((prev) => ({ ...prev, ...(typeof updater === "function" ? updater(prev) : updater) }))}
                auditLog={auditLog}
                logAudit={logStructuredAudit}
                onGoSucursales={() => setView("sucursales")}
                onPersistRole={isSupabaseMode ? (payload) => void saveCustomRoleAction(payload) : undefined}
                onPersistModule={isSupabaseMode ? (moduleKey, enabled) => void toggleSystemModuleAction({ moduleKey, enabled }) : undefined}
                onPersistSettings={
                  isSupabaseMode
                    ? (s) =>
                        void saveSystemSettingsAction({
                          orderPrepSlaMinutes: s.orderPrepSlaMinutes,
                          maxDeliveryIssueWaitMinutes: s.maxDeliveryIssueWaitMinutes,
                          pointsPerClp: s.pointsPerClp,
                          clpPerPoint: s.clpPerPoint,
                          returnRequestDays: s.returnRequestDays,
                          debitRefundDays: s.debitRefundDays,
                          maxResolutionDays: s.maxResolutionDays,
                        })
                    : undefined
                }
              />
            )}

          {/* 08 — VISTA FUNCIONAL DE MÓDULO ACTIVADO DINÁMICAMENTE */}
          {activeDynamicMod && (
            <section className="space-y-4 rounded-2xl border border-[#2E2820] bg-[#161616] p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#2E2820] pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">08 · Módulo Activado Dinámicamente</p>
                  <h2 className="mt-1 text-2xl font-bold text-white">
                    {sysModules.find((m) => m.key === activeDynamicMod)?.label ?? activeDynamicMod}
                  </h2>
                  <p className="mt-1 text-sm text-[#B2A996]">
                    {activeDynamicMod === "inventory" && "Control de stock en tiempo real por SKU y Sub-SKU, alertas de stock mínimo y reposición diaria."}
                    {activeDynamicMod === "delivery" && "Despacho a domicilio con zonas de cobertura por comuna, cálculo automático de tarifa y seguimiento de repartidor."}
                    {activeDynamicMod === "invoicing" && "Emisión automática de boleta y factura electrónica vía Defontana SII con folios y registro tributario."}
                    {activeDynamicMod === "bank_transfer" && "Validación de comprobantes de transferencia bancaria antes de habilitar la preparación en obrador."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { setActiveDynamicMod(null); setView("sistema_auditoria"); }}
                  className="rounded-lg border border-[#D4AF37]/50 bg-[#0B0B0B] px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#1C1915]"
                >
                  Configurar en Módulos del Sistema
                </button>
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#B2A996]">Estado operativo</p>
                  <p className="mt-1 text-lg font-bold text-[#4ADE80]">Habilitado en Menú</p>
                  <p className="mt-1 text-xs text-[#8C8474]">Visible en el sidebar mientras permanezca activo.</p>
                </div>
                <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#B2A996]">Registros vinculados (Demo)</p>
                  <p className="mt-1 text-lg font-bold text-white">
                    {activeDynamicMod === "inventory" ? `${products.length} productos / SKUs` : `${orders.length} pedidos en curso`}
                  </p>
                  <p className="mt-1 text-xs text-[#8C8474]">Sincronizado con el almacén único de ReyOS.</p>
                </div>
                <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#B2A996]">Modo</p>
                  <p className="mt-1 text-lg font-bold text-[#D4AF37]">Vista previa funcional</p>
                  <p className="mt-1 text-xs text-[#8C8474]">Al desactivarlo desde Configuración desaparece del menú.</p>
                </div>
              </div>
            </section>
          )}

          {/* 04–07 MÓDULOS CONECTADOS */}
          {!activeDynamicMod && canPerformAction(rolePreview, view, "read") && view !== "dashboard" && view !== "retiros" && view !== "pedidos" && view !== "vigia_impresion" && view !== "comandas" && view !== "catalogo" && view !== "campanas" && view !== "promociones" && view !== "clientes_rfm" && view !== "fidelizacion" && view !== "resenas" && view !== "finanzas" && view !== "cierre_diario" && view !== "sucursales" && view !== "sistema_auditoria" && view !== "usuarios_roles" && view !== "auditoria" && (
            <Reyos2SecondaryModules
              view={view}
              rolePreview={rolePreview}
              products={products}
              orders={orders}
              campaigns={campaigns}
              setCampaigns={setCampaigns}
              promotions={promotions}
              setPromotions={setPromotions}
              storeBlocks={storeBlocks}
              setStoreBlocks={setStoreBlocks}
              clients={clients}
              setClients={setClients}
              rewards={rewards}
              setRewards={setRewards}
              reviews={reviews}
              setReviews={setReviews}
              closures={closures}
              setClosures={setClosures}
              staffUsers={staffUsers}
              setStaffUsers={setStaffUsers}
              stores={stores}
              setStores={setStores}
              sysModules={sysModules}
              setSysModules={setSysModules}
              sysSettings={sysSettings}
              setSysSettings={(next) => setSysSettings((prev) => ({ ...prev, ...(typeof next === "function" ? next(prev) : next) }))}
              auditLog={auditLog}
              logAudit={logAudit}
            />
          )}
        </main>
      </div>

      {selectedOrder && (
        <Reyos2OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onUpdateOrder={(updated) => {
            setOrders((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
            setSelectedOrder(updated);
            logAudit("Pedidos", `Actualizó ${updated.orderNumber}`, `${updated.paymentStatus} / ${updated.orderStatus}`);
          }}
          rolePreview={rolePreview}
        />
      )}

      {editingProd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-labelledby="r2-prod-title">
          <div className={`${CAT_CARD} max-h-[90vh] w-full max-w-xl overflow-y-auto space-y-4 p-6 shadow-2xl`}>
            <div className="flex items-start justify-between"><h2 id="r2-prod-title" className="text-[18px] font-semibold text-[#FFFFFF]">Editor de Producto · {editingProd.sku}</h2><button type="button" onClick={() => setEditingProd(null)} className={`rounded-full border border-[#2E2820] px-2.5 py-1 text-[12px] text-[#B2A996] ${FOCUS}`}>✕</button></div>
            <div className="grid gap-3 sm:grid-cols-2 text-[12.5px]">
              <div><label className="text-[11px] uppercase text-[#B2A996]">Nombre</label><input placeholder="Nombre del producto" value={editingProd.name} onChange={(e) => setEditingProd({ ...editingProd, name: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} /></div>
              <div><label className="text-[11px] uppercase text-[#B2A996]">Precio CLP</label><input type="number" value={editingProd.price} onChange={(e) => setEditingProd({ ...editingProd, price: Number(e.target.value) || 0 })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} /></div>
              <div><label className="text-[11px] uppercase text-[#B2A996]">Departamento</label><select value={editingProd.department} onChange={(e) => setEditingProd({ ...editingProd, department: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}>{DEMO_CATALOG_TAXONOMY.departments.map((d) => <option key={d} value={d}>{d}</option>)}</select></div>
              <div><label className="text-[11px] uppercase text-[#B2A996]">Categoría</label><select value={editingProd.category} onChange={(e) => setEditingProd({ ...editingProd, category: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}>{DEMO_CATALOG_TAXONOMY.categories.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
            </div>
            <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3.5 space-y-2.5 text-[12px]">
              <p className="font-semibold text-[#D4AF37]">Asociar Variantes (Relleno / Cobertura / Adicional)</p>
              <div className="flex flex-wrap gap-2">
                <select value={newVariantGroup} onChange={(e) => setNewVariantGroup(e.target.value as typeof newVariantGroup)} className={`rounded-lg border border-[#2E2820] bg-[#161616] px-2.5 py-1 text-[#FFFFFF] ${FOCUS}`}><option value="Relleno">Relleno</option><option value="Cobertura">Cobertura</option><option value="Adicional">Adicional</option></select>
                <input placeholder="Ej. Manjar nuez / Merengue..." value={newVariantChoice} onChange={(e) => setNewVariantChoice(e.target.value)} className={`flex-1 rounded-lg border border-[#2E2820] bg-[#161616] px-2.5 py-1 text-[#FFFFFF] ${FOCUS}`} />
                <button type="button" disabled={!newVariantChoice.trim()} onClick={() => { const existing = editingProd.optionGroups.find((g) => g.name === newVariantGroup); const nextGroups = existing ? editingProd.optionGroups.map((g) => (g.name === newVariantGroup ? { ...g, choices: [...g.choices, { label: newVariantChoice.trim() }] } : g)) : [...editingProd.optionGroups, { name: newVariantGroup, choices: [{ label: newVariantChoice.trim() }] }]; setEditingProd({ ...editingProd, optionGroups: nextGroups }); setNewVariantChoice(""); }} className={`rounded-full bg-[#D4AF37] px-3 py-1 font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}>+ Agregar</button>
              </div>
              {editingProd.optionGroups.map((og) => <div key={og.name} className="text-[#F5F1E6]"><strong className="text-[#D4AF37]">{og.name}:</strong> {og.choices.map((c) => c.label).join(" · ")}</div>)}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingProd(null)} className={`rounded-full border border-[#2E2820] px-4 py-1.5 text-[12px] text-[#F5F1E6] ${FOCUS}`}>Cancelar</button>
              <button type="button" onClick={() => { const finalProd = { ...editingProd, name: editingProd.name.trim() || "Nuevo producto Pan de Rey" }; setProducts((prev) => (prev.some((x) => x.id === finalProd.id) ? prev.map((x) => (x.id === finalProd.id ? finalProd : x)) : [finalProd, ...prev])); logAudit("Catálogo", "Guardó producto", `${finalProd.name} (${finalProd.department} → ${finalProd.category})`); setEditingProd(null); }} className={`rounded-full bg-[#D4AF37] px-5 py-1.5 text-[12px] font-semibold text-[#0B0B0B] ${FOCUS}`}>Guardar producto</button>
            </div>
          </div>
        </div>
      )}

      {bulkStep > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-labelledby="r2-bulk-title">
          <div className={`${CAT_CARD} w-full max-w-lg space-y-4 p-6 shadow-2xl`}>
            <div className="flex items-start justify-between"><h2 id="r2-bulk-title" className="text-[18px] font-semibold text-[#FFFFFF]">Carga Masiva Guiada · Paso {bulkStep} de 3</h2><button type="button" onClick={() => setBulkStep(0)} className={`rounded-full border border-[#2E2820] px-2.5 py-1 text-[12px] text-[#B2A996] ${FOCUS}`}>✕</button></div>
            <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-4 text-[13px] text-[#F5F1E6]">
              {bulkStep === 1 && <p>1. Plantilla sin UUIDs: <code className="text-[#D4AF37]">sku, nombre, departamento, categoria, precio, relleno, cobertura</code>.</p>}
              {bulkStep === 2 && <p>2. Validación previa: <strong>1 producto válido listo para importar (Pan Amasado)</strong>.</p>}
              {bulkStep === 3 && <p>3. Confirmación lista. Se agregará al catálogo y quedará registrado en Auditoría.</p>}
            </div>
            <div className="flex justify-end gap-2">
              {bulkStep < 3 ? <button type="button" onClick={() => setBulkStep((bulkStep + 1) as 2 | 3)} className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-[12px] font-semibold text-[#0B0B0B] ${FOCUS}`}>Siguiente paso →</button> : <button type="button" onClick={() => { setProducts((prev) => [{ id: `bulk-${Date.now()}`, sku: "PAN-AMA-009", name: "Pan Amasado (Importado)", department: "Panadería", category: "Panes", price: 3200, isActive: true, isAvailable: true, photos: ["/preview/hallulla.jpg"], optionGroups: [] }, ...prev]); logAudit("Catálogo", "Carga masiva", "Importó Pan Amasado (PAN-AMA-009)"); setBulkStep(0); }} className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-[12px] font-semibold text-[#0B0B0B] ${FOCUS}`}>Confirmar e importar</button>}
            </div>
          </div>
        </div>
      )}

      {cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 pt-20 p-4" role="dialog" aria-modal="true" aria-label="Buscador global">
          <div className={`${CARD} w-full max-w-lg p-4 shadow-2xl space-y-3`}>
            <input
              type="search"
              autoFocus
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Buscar pedido (PDR-...), código de retiro, cliente o módulo..."
              className={`w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-xs text-[#F5F1E6] ${FOCUS}`}
            />
            <div className="max-h-72 space-y-1 overflow-y-auto">
              {globalQuery.trim().length > 0 &&
                orders
                  .filter((o) =>
                    `${o.orderNumber} ${o.pickupCode} ${o.customer} ${o.phone}`.toLowerCase().includes(globalQuery.trim().toLowerCase())
                  )
                  .slice(0, 5)
                  .map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => {
                        setSelectedOrder(o);
                        setCmdOpen(false);
                        setGlobalQuery("");
                      }}
                      className={`flex w-full justify-between rounded-lg border border-[#D4AF37]/30 bg-[#0B0B0B] px-3 py-2 text-left text-[12px] text-[#F5F1E6] hover:bg-[#1C1915] ${FOCUS}`}
                    >
                      <span>{o.orderNumber} · {o.customer} ({o.pickupCode})</span>
                      <span className="text-[#D4AF37]">Abrir pedido →</span>
                    </button>
                  ))}
              {NAV_DOMAINS.flatMap((d) => d.items)
                .filter((it) => !globalQuery.trim() || it.label.toLowerCase().includes(globalQuery.trim().toLowerCase()))
                .map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => {
                      setView(it.id);
                      setCmdOpen(false);
                      setGlobalQuery("");
                    }}
                    className={`flex w-full justify-between rounded-lg px-3 py-2 text-left text-[13px] text-[#F5F1E6] hover:bg-[#1C1915] ${FOCUS}`}
                  >
                    <span>{it.label}</span>
                    <span className="text-[#D4AF37]">→</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
