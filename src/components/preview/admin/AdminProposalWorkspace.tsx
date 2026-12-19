"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminStatusBadge, orderStatusTone } from "@/components/preview/admin/AdminStatusBadge";
import {
  DEMO_BANNERS,
  DEMO_CATALOG_TAXONOMY,
  DEMO_CUSTOMER_RANKING,
  DEMO_PAYMENT_METHODS,
  DEMO_POINTS_REWARDS,
  DEMO_STORES,
  DEMO_SYSTEM_MODULES,
  INITIAL_ADMIN_COUPONS,
  INITIAL_ADMIN_ORDERS,
  INITIAL_ADMIN_PRODUCTS,
  ROLE_PERMISSION_MATRIX,
  RFM_SEGMENTS,
  STAFF_USERS,
  type AdminOrderItem,
  type AdminProductItem,
} from "@/lib/preview/admin-demo-data";
import { campaignDays, formatPrice } from "@/lib/preview/demo-data";

export type CmsProposalVariant = "obrador" | "atelier" | "reyos";
export type CmsSectionView =
  | "dashboard"
  | "pedidos"
  | "comandas"
  | "retiros"
  | "sucursales"
  | "productos"
  | "campanas"
  | "promociones"
  | "banners"
  | "clientes"
  | "canje"
  | "analitica"
  | "usuarios"
  | "auditoria";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";

const RANGES = [
  { id: "1h", label: "1 hora", sales: 24500, orders: 2, ticket: 12250, sla: "100%", delta: "+5%" },
  { id: "4h", label: "4 horas", sales: 68900, orders: 5, ticket: 13780, sla: "100%", delta: "+12%" },
  { id: "1d", label: "1 día", sales: 184500, orders: 14, ticket: 13179, sla: "96%", delta: "+18%" },
  { id: "7d", label: "7 días", sales: 1290400, orders: 96, ticket: 13441, sla: "94%", delta: "+24%" },
  { id: "15d", label: "15 días", sales: 2740100, orders: 204, ticket: 13432, sla: "95%", delta: "+27%" },
  { id: "30d", label: "30 días", sales: 5420800, orders: 412, ticket: 13157, sla: "95%", delta: "+31%" },
] as const;

const TOP_PRODUCTS = [
  { name: "Pan de Jamón", units: 142, amount: 639000, pct: 100 },
  { name: "Torta de hojarasca", units: 28, amount: 531720, pct: 83 },
  { name: "Marraqueta", units: 118, amount: 352820, pct: 55 },
  { name: "Hallulla", units: 94, amount: 281060, pct: 44 },
  { name: "Berlín", units: 76, amount: 189240, pct: 30 },
  { name: "Empanada de pino", units: 64, amount: 178560, pct: 28 },
];

const CATEGORY_SALES = [
  { name: "Panadería", amount: 633880, pct: 100 },
  { name: "Navidad (Pan de Jamón)", amount: 639000, pct: 98 },
  { name: "Pastelería", amount: 531720, pct: 83 },
  { name: "Dulces y Salados", amount: 367800, pct: 58 },
];

const INITIAL_REVIEWS = [
  { id: "r1", customer: "Camila R.", product: "Pan de Jamón", rating: 5, status: "Pendiente", comment: "Masa suave y excelente relleno." },
  { id: "r2", customer: "Matías F.", product: "Marraqueta", rating: 5, status: "Aprobada", comment: "Crujiente recién salida del horno." },
  { id: "r3", customer: "Valentina S.", product: "Torta de hojarasca", rating: 4, status: "Rechazada", comment: "Comentario de prueba moderado." },
];

const AUDIT_DEMO = [
  { time: "14:22", actor: "José Fonseca", action: "Actualizó cupo 24 dic (100 unid.)", module: "Campañas" },
  { time: "13:10", actor: "Carolina Méndez", action: "Marcó PDR-000123 Listo para retirar", module: "Pedidos" },
  { time: "11:05", actor: "Lucas Herrera", action: "Activó cupón NAVIDAD10", module: "Promociones" },
  { time: "09:48", actor: "Carolina Méndez", action: "Registró entrega BOL-00481 en Retiros", module: "Retiros" },
];

const SEVEN_AREAS: {
  num: string;
  group: string;
  items: { id: CmsSectionView; label: string; tag?: string }[];
}[] = [
  { num: "01", group: "Dashboard", items: [{ id: "dashboard", label: "Resumen ejecutivo" }] },
  {
    num: "02",
    group: "Operación",
    items: [
      { id: "pedidos", label: "Pedidos y Seguimiento", tag: "5" },
      { id: "comandas", label: "Comandas 80mm" },
      { id: "retiros", label: "Retiros por día" },
      { id: "sucursales", label: "Sucursales" },
    ],
  },
  { num: "03", group: "Catálogo", items: [{ id: "productos", label: "Productos y Taxonomía" }] },
  {
    num: "04",
    group: "Comercial y Marketing",
    items: [
      { id: "campanas", label: "Campañas" },
      { id: "promociones", label: "Promociones y Rendimiento" },
      { id: "banners", label: "Banners" },
    ],
  },
  {
    num: "05",
    group: "Clientes y Fidelización",
    items: [
      { id: "clientes", label: "Clientes, RFM y Ranking" },
      { id: "canje", label: "Canje de puntos" },
    ],
  },
  { num: "06", group: "Analítica", items: [{ id: "analitica", label: "Analítica comercial" }] },
  {
    num: "07",
    group: "Administración",
    items: [
      { id: "usuarios", label: "Usuarios y Permisos" },
      { id: "auditoria", label: "Auditoría y Ajustes" },
    ],
  },
];

export function AdminProposalWorkspace({ variant }: { variant: CmsProposalVariant }) {
  const [view, setView] = useState<CmsSectionView>("dashboard");
  const [rangeId, setRangeId] = useState<(typeof RANGES)[number]["id"]>("7d");
  const [topMode, setTopMode] = useState<"grafico" | "tabla">("grafico");
  const [topLimit, setTopLimit] = useState<5 | 10 | 15>(5);
  const [topMetric, setTopMetric] = useState<"monto" | "unidades">("monto");
  const [ordersMode, setOrdersMode] = useState<"tabla" | "kanban">("tabla");
  const [catalogTab, setCatalogTab] = useState<"productos" | "taxonomia">("productos");
  const [promoTab, setPromoTab] = useState<"cupones" | "rendimiento">("cupones");
  const [clientsTab, setClientsTab] = useState<"rfm" | "ranking" | "resenas">("rfm");
  const [selectedRfm, setSelectedRfm] = useState<string>("Campeones (Frecuentes)");
  const [adminTab, setAdminTab] = useState<"auditoria" | "ajustes">("auditoria");
  const [auditFilter, setAuditFilter] = useState<string>("Todos");
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderItem | null>(null);
  const [pickupCodeInput, setPickupCodeInput] = useState("");
  const [pickupCodeError, setPickupCodeError] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<AdminProductItem | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [orders, setOrders] = useState(INITIAL_ADMIN_ORDERS);
  const [products, setProducts] = useState(INITIAL_ADMIN_PRODUCTS);
  const [reviews, setReviews] = useState(INITIAL_REVIEWS);
  const [sysModules, setSysModules] = useState(DEMO_SYSTEM_MODULES);
  const [sharedDays, setSharedDays] = useState(campaignDays);
  const [emptyDemo, setEmptyDemo] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setSelectedOrder(null);
        setPickupCodeInput("");
        setPickupCodeError(null);
        setEditingProduct(null);
        setIsNewProduct(false);
        setBulkOpen(false);
        setMobileMenu(false);
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const activeRange = RANGES.find((r) => r.id === rangeId) ?? RANGES[3];
  const isAtelier = variant === "atelier";
  const isReyos = variant === "reyos";
  const isObrador = variant === "obrador";

  const titleCls = isAtelier
    ? "font-[family-name:var(--font-instrument-serif)] text-[1.95rem] md:text-[2.35rem] leading-none tracking-[-0.01em] text-[#F5F1E6]"
    : "text-[1.45rem] md:text-[1.7rem] font-semibold tracking-[-0.02em] text-[#FFFFFF]";

  const cardSurface = isAtelier
    ? "rounded-2xl border border-[#A3835B]/45 bg-[#161616]"
    : isReyos
      ? "rounded-xl border border-[#2E2820] bg-[#161616]"
      : "rounded-lg border border-[#2E2820] bg-[#161616]";

  const cardPad = isAtelier ? "p-6" : isObrador ? "p-4" : "p-5";
  const totalReserved = emptyDemo ? 0 : sharedDays.reduce((s, d) => s + (100 - d.left), 0);

  const meta = {
    obrador: { name: "A · Obrador Control", sub: "Operación primero · Alta densidad" },
    atelier: { name: "B · Royal Atelier", sub: "Editorial premium · Marca y campaña" },
    reyos: { name: "C · ReyOS Command Center", sub: "Modular · 7 dominios escalables" },
  }[variant];

  const advanceOrderStatus = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId || o.status === "Cancelado" || o.status === "Entregado") return o;
        const next: Record<string, AdminOrderItem["status"]> = {
          Pagado: "En preparación",
          "En preparación": "Listo para retirar",
          "Listo para retirar": "Entregado",
        };
        const updated = { ...o, status: next[o.status] ?? o.status };
        if (selectedOrder?.id === o.id) setSelectedOrder(updated);
        return updated;
      }),
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="border-b border-[#2E2820] px-5 py-4">
        <Link href="/preview/admin" className={`flex flex-col items-start gap-2 rounded-lg ${FOCUS_RING}`}>
          <Image src="/logo.png" alt="Pan de Rey" width={160} height={160} className="h-20 w-auto object-contain" priority />
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">Pan de Rey CMS</p>
            <p className="text-[13px] font-semibold text-[#FFFFFF]">{meta.name}</p>
          </div>
        </Link>
      </div>

      <nav aria-label="Navegación CMS 7 áreas" className="flex-1 space-y-3 overflow-y-auto px-3 py-4">
        {SEVEN_AREAS.map((g) => (
          <div key={g.group}>
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#B2A996]">
              {isReyos ? `${g.num} · ` : ""}
              {g.group}
            </p>
            <div className="space-y-0.5">
              {g.items.map((item) => {
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setView(item.id);
                      setMobileMenu(false);
                    }}
                    aria-current={active ? "page" : undefined}
                    className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-[12.5px] transition-colors ${FOCUS_RING} ${
                      isAtelier ? "rounded-full" : "rounded-lg"
                    } ${
                      active
                        ? isObrador
                          ? "border-l-2 border-[#D4AF37] bg-[#D4AF37]/15 font-semibold text-[#D4AF37]"
                          : "bg-[#D4AF37] font-semibold text-[#0B0B0B]"
                        : "text-[#F5F1E6] hover:bg-[#1C1915]"
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                    {item.tag && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                          active && !isObrador ? "bg-[#0B0B0B] text-[#D4AF37]" : "bg-[#2E2820] text-[#D4AF37]"
                        }`}
                      >
                        {item.tag}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[#2E2820] p-3">
        <p className="px-1 pb-1.5 text-[10px] uppercase tracking-wider text-[#B2A996]">Cambiar alternativa</p>
        <div className="flex gap-1.5">
          {(["obrador", "atelier", "reyos"] as const).map((v) => (
            <Link
              key={v}
              href={`/preview/admin/${v}`}
              className={`flex-1 rounded-full border py-1 text-center text-[11px] font-semibold capitalize transition-colors ${FOCUS_RING} ${
                variant === v
                  ? "border-[#D4AF37] bg-[#D4AF37] text-[#0B0B0B]"
                  : "border-[#2E2820] text-[#F5F1E6] hover:border-[#D4AF37]/50"
              }`}
            >
              {v}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#0B0B0B] text-[#FFFFFF]">
      <aside className="hidden w-64 shrink-0 border-r border-[#2E2820] bg-[#12100D] lg:block">{sidebarContent}</aside>

      {mobileMenu && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button type="button" aria-label="Cerrar menú" className="fixed inset-0 bg-black/75" onClick={() => setMobileMenu(false)} />
          <aside className="relative z-10 w-72 border-r border-[#2E2820] bg-[#12100D]">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#2E2820] bg-[#0B0B0B]/95 px-4 py-3 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              aria-label="Abrir menú"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#2E2820] text-[#F5F1E6] hover:border-[#D4AF37]/50 lg:hidden ${FOCUS_RING}`}
            >
              ☰
            </button>
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">{meta.sub}</span>
            <span className="rounded-full border border-dashed border-[#A3835B]/45 px-2.5 py-0.5 text-[10.5px] text-[#B2A996]">Demostración aislada</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isReyos && (
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className={`rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1 text-[11px] text-[#B2A996] hover:border-[#D4AF37]/50 ${FOCUS_RING}`}
              >
                Buscar · Ctrl K
              </button>
            )}
            <button
              type="button"
              onClick={() => setEmptyDemo((v) => !v)}
              aria-pressed={emptyDemo}
              className={`rounded-full border px-3 py-1 text-[11px] transition-colors ${FOCUS_RING} ${
                emptyDemo ? "border-[#D4AF37] bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "border-[#2E2820] text-[#B2A996] hover:border-[#D4AF37]/50"
              }`}
            >
              {emptyDemo ? "Estado $0 activo" : "Probar estado $0"}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 p-4 md:p-8">
          {/* 1. DASHBOARD */}
          {view === "dashboard" && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">01 · Dashboard ejecutivo</p>
                  <h1 className={titleCls}>Hola, Admin Review</h1>
                </div>
                <div className="flex flex-wrap gap-1 rounded-full border border-[#2E2820] bg-[#161616] p-1" role="group" aria-label="Rango temporal">
                  {RANGES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRangeId(r.id)}
                      aria-pressed={rangeId === r.id}
                      className={`rounded-full px-3 py-1 text-[12px] transition-colors ${FOCUS_RING} ${
                        rangeId === r.id ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "text-[#B2A996] hover:text-[#FFFFFF]"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                {[
                  { label: "VENTAS HOY", value: emptyDemo ? "$0" : formatPrice(184500), accent: true },
                  { label: `VENTAS (${activeRange.label.toUpperCase()})`, value: emptyDemo ? "$0" : formatPrice(activeRange.sales), sub: emptyDemo ? "Sin período anterior" : `${activeRange.delta} vs anterior`, accent: true },
                  { label: `PEDIDOS (${activeRange.label.toUpperCase()})`, value: emptyDemo ? "0" : String(activeRange.orders) },
                  { label: "TICKET PROMEDIO", value: emptyDemo ? "—" : formatPrice(activeRange.ticket) },
                  { label: "PEDIDOS ACTIVOS", value: emptyDemo ? "0" : String(orders.filter((o) => o.status !== "Entregado" && o.status !== "Cancelado").length) },
                  { label: "A TIEMPO (30 DÍAS)", value: emptyDemo ? "—" : activeRange.sla },
                ].map((k) => (
                  <div key={k.label} className={`${cardSurface} p-4`}>
                    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#B2A996]">{k.label}</p>
                    <p className={`pdr-num mt-2 text-[1.25rem] xl:text-[1.35rem] font-semibold leading-none ${k.accent ? "text-[#D4AF37]" : "text-[#FFFFFF]"}`}>{k.value}</p>
                    {k.sub && <p className="mt-1.5 text-[11px] text-[#B2A996]">{k.sub}</p>}
                  </div>
                ))}
              </div>

              <div className="grid gap-5 lg:grid-cols-12">
                <div className={`${cardSurface} ${cardPad} lg:col-span-6`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">Campaña sincronizada (Comercial ↔ Retiros)</p>
                      <h2 className="mt-1 text-[16px] font-semibold text-[#FFFFFF]">Pan de Jamón Navidad 2026</h2>
                    </div>
                    <AdminStatusBadge label="Recibiendo pedidos" tone="success" />
                  </div>
                  <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#24201A]">
                    <div className="h-full rounded-full bg-[#D4AF37]" style={{ width: `${Math.round((totalReserved / 900) * 100)}%` }} />
                  </div>
                  <p className="mt-2 text-[12px] text-[#B2A996]">
                    <strong className="pdr-num text-[#FFFFFF]">{totalReserved}</strong> de 900 unidades ({Math.round((totalReserved / 900) * 100)}% del cupo)
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" onClick={() => setView("retiros")} className={`rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[11.5px] text-[#D4AF37] hover:bg-[#D4AF37]/10 ${FOCUS_RING}`}>
                      Ir a Retiros →
                    </button>
                    <button type="button" onClick={() => setView("campanas")} className={`rounded-full border border-[#2E2820] px-3 py-1 text-[11.5px] text-[#F5F1E6] hover:border-[#D4AF37]/50 ${FOCUS_RING}`}>
                      Configurar cupos →
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:col-span-6">
                  {[
                    { label: "PAGADO (POR PREPARAR)", count: emptyDemo ? 0 : orders.filter((o) => o.status === "Pagado").length, tone: "warning" as const },
                    { label: "EN PREPARACIÓN", count: emptyDemo ? 0 : orders.filter((o) => o.status === "En preparación").length, tone: "process" as const },
                    { label: "LISTOS / ENTREGADOS", count: emptyDemo ? 0 : orders.filter((o) => o.status === "Listo para retirar" || o.status === "Entregado").length, tone: "success" as const },
                    { label: "CANCELADOS", count: emptyDemo ? 0 : orders.filter((o) => o.status === "Cancelado").length, tone: "error" as const },
                  ].map((s) => (
                    <div key={s.label} className={`${cardSurface} flex flex-col justify-between p-4`}>
                      <AdminStatusBadge label={s.label} tone={s.tone} />
                      <p className="pdr-num mt-3 text-[1.75rem] font-semibold text-[#FFFFFF]">{s.count}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* 2. PEDIDOS (TABLA + KANBAN + TARJETAS MÓVILES + DETALLE) */}
          {view === "pedidos" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">02 · Operación · Pedidos y Seguimiento</p>
                  <h1 className={titleCls}>Pedidos del día</h1>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex rounded-full border border-[#2E2820] bg-[#161616] p-1" role="tablist" aria-label="Vista de pedidos">
                    {(["tabla", "kanban"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        role="tab"
                        aria-selected={ordersMode === m}
                        onClick={() => setOrdersMode(m)}
                        className={`rounded-full px-3.5 py-1 text-[12px] capitalize ${FOCUS_RING} ${
                          ordersMode === m ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "text-[#B2A996] hover:text-[#FFFFFF]"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setView("comandas")}
                    className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-[12px] font-semibold text-[#0B0B0B] hover:bg-[#E2BF4D] ${FOCUS_RING}`}
                  >
                    Comanda de Mesón 80mm →
                  </button>
                  <button
                    type="button"
                    disabled
                    title="El Cierre diario requiere definición funcional independiente antes de implementarse"
                    className="rounded-full border border-[#2E2820] px-3 py-1.5 text-[11.5px] text-[#B2A996] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Cierre diario (por definir)
                  </button>
                </div>
              </div>

              {ordersMode === "tabla" ? (
                <>
                  {/* Móvil (< md): tarjetas accionables sin scroll horizontal */}
                  <div className="space-y-3 md:hidden">
                    {orders.map((o) => (
                      <div key={o.id} className={`${cardSurface} space-y-3 p-4`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[14px] font-semibold text-[#FFFFFF]">{o.orderNumber}</p>
                            <p className="text-[12.5px] text-[#F5F1E6]">{o.customer} · {o.pickupTime}</p>
                          </div>
                          <span className="pdr-num text-[14px] font-semibold text-[#D4AF37]">{formatPrice(o.total)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <AdminStatusBadge label={o.status} tone={orderStatusTone(o.status)} />
                          <div className="flex gap-2">
                            <button type="button" onClick={() => setSelectedOrder(o)} className={`rounded-full border border-[#2E2820] px-3 py-1 text-[12px] text-[#F5F1E6] ${FOCUS_RING}`}>
                              Ver detalle
                            </button>
                            <button
                              type="button"
                              disabled={o.status === "Entregado" || o.status === "Cancelado"}
                              onClick={() => advanceOrderStatus(o.id)}
                              className={`rounded-full bg-[#D4AF37] px-3 py-1 text-[12px] font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS_RING}`}
                            >
                              Avanzar
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop (>= md): tabla estructurada */}
                  <div className={`${cardSurface} hidden overflow-x-auto md:block`}>
                    <table className="w-full min-w-[700px] text-left text-[13px]">
                      <thead className="border-b border-[#2E2820] text-[10.5px] uppercase tracking-wider text-[#B2A996]">
                        <tr>
                          <th className="px-4 py-3">Pedido</th>
                          <th className="px-4 py-3">Cliente</th>
                          <th className="px-4 py-3">Estado</th>
                          <th className="px-4 py-3">Retiro</th>
                          <th className="px-4 py-3">Total</th>
                          <th className="px-4 py-3 text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#2E2820]">
                        {orders.map((o) => (
                          <tr key={o.id} className="hover:bg-[#1C1915]">
                            <td className="px-4 py-3 font-semibold text-[#FFFFFF]">{o.orderNumber}</td>
                            <td className="px-4 py-3 text-[#F5F1E6]">{o.customer}</td>
                            <td className="px-4 py-3">
                              <AdminStatusBadge label={o.status} tone={orderStatusTone(o.status)} />
                            </td>
                            <td className="px-4 py-3 text-[#B2A996]">{o.pickupDate} · {o.pickupTime}</td>
                            <td className="pdr-num px-4 py-3 font-semibold text-[#FFFFFF]">{formatPrice(o.total)}</td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex gap-2">
                                <button type="button" onClick={() => setSelectedOrder(o)} className={`rounded-full border border-[#2E2820] px-3 py-1 text-[11.5px] text-[#F5F1E6] hover:border-[#D4AF37] ${FOCUS_RING}`}>
                                  Ver detalle
                                </button>
                                <button
                                  type="button"
                                  disabled={o.status === "Entregado" || o.status === "Cancelado"}
                                  onClick={() => advanceOrderStatus(o.id)}
                                  className={`rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[11.5px] text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B0B0B] disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS_RING}`}
                                >
                                  Avanzar
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                  {(["Pagado", "En preparación", "Listo para retirar", "Entregado", "Cancelado"] as const).map((col) => {
                    const colOrders = orders.filter((o) => o.status === col);
                    return (
                      <div key={col} className={`${cardSurface} p-3.5`}>
                        <div className="mb-3 flex items-center justify-between">
                          <AdminStatusBadge label={col} tone={orderStatusTone(col)} />
                          <span className="pdr-num text-[12px] text-[#B2A996]">{colOrders.length}</span>
                        </div>
                        <div className="space-y-2.5">
                          {colOrders.map((o) => (
                            <button key={o.id} type="button" onClick={() => setSelectedOrder(o)} className={`w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3 text-left hover:border-[#D4AF37]/60 ${FOCUS_RING}`}>
                              <div className="flex items-center justify-between text-[12px] font-semibold text-[#FFFFFF]">
                                <span>{o.orderNumber}</span>
                                <span className="pdr-num text-[#D4AF37]">{formatPrice(o.total)}</span>
                              </div>
                              <p className="mt-1 text-[12px] text-[#B2A996]">{o.customer}</p>
                              <p className="mt-0.5 text-[11px] text-[#B2A996]">{o.pickupTime}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 3. COMANDAS 80MM */}
          {view === "comandas" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">02 · Operación · Impresión térmica</p>
                  <h1 className={titleCls}>Comanda de Mesón (80mm)</h1>
                </div>
                <span className="rounded-full border border-[#2E2820] px-3 py-1 text-[11.5px] text-[#B2A996]">
                  Separado de Cierre diario (definición funcional pendiente)
                </span>
              </div>
              <div className="grid gap-5 lg:grid-cols-12">
                <div className={`${cardSurface} ${cardPad} lg:col-span-7 space-y-2.5`}>
                  <h2 className="text-[15px] font-semibold text-[#FFFFFF]">Cola de impresión de cocina</h2>
                  {orders.filter((o) => o.status !== "Cancelado").map((o) => (
                    <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
                      <div>
                        <p className="text-[13px] font-semibold text-[#FFFFFF]">{o.orderNumber} · {o.customer}</p>
                        <p className="text-[11.5px] text-[#B2A996]">{o.store} · Retiro {o.pickupTime}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <AdminStatusBadge label={o.printed ? "Impresa" : "Pendiente"} tone={o.printed ? "success" : "warning"} />
                        <button
                          type="button"
                          onClick={() => setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, printed: true } : x)))}
                          className={`rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[11.5px] text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B0B0B] ${FOCUS_RING}`}
                        >
                          {o.printed ? "Reimprimir" : "Imprimir 80mm"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className={`${cardSurface} ${cardPad} lg:col-span-5`}>
                  <p className="text-[11px] uppercase tracking-wider text-[#B2A996]">Vista previa ticket térmico 80mm</p>
                  <div className="mx-auto mt-3 max-w-[300px] rounded-md bg-[#F5F1E6] p-4 font-mono text-[12px] text-[#0B0B0B]">
                    <p className="text-center font-bold">PAN DE REY · OBRADOR</p>
                    <p className="text-center text-[11px]">San Diego 699 · Santiago</p>
                    <hr className="my-2 border-dashed border-[#0B0B0B]" />
                    <p className="font-bold">COMANDA: {orders[0].orderNumber}</p>
                    <p>Cliente: {orders[0].customer}</p>
                    <p>Retiro: {orders[0].pickupDate} · {orders[0].pickupTime}</p>
                    <hr className="my-2 border-dashed border-[#0B0B0B]" />
                    {orders[0].items.map((it, i) => (
                      <div key={i} className="flex justify-between">
                        <span>{it.qty}x {it.name}</span>
                        <span>{formatPrice(it.qty * it.unitPrice)}</span>
                      </div>
                    ))}
                    <hr className="my-2 border-dashed border-[#0B0B0B]" />
                    <div className="flex justify-between font-bold">
                      <span>TOTAL</span>
                      <span>{formatPrice(orders[0].total)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. RETIROS POR DÍA */}
          {view === "retiros" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">02 · Operación · Retiros de campaña</p>
                  <h1 className={titleCls}>Retiros por día (Pan de Jamón)</h1>
                </div>
                <button type="button" onClick={() => setView("campanas")} className={`rounded-full border border-[#D4AF37]/50 px-4 py-1.5 text-[12px] text-[#D4AF37] hover:bg-[#D4AF37]/10 ${FOCUS_RING}`}>
                  Ver agenda en Campañas →
                </button>
              </div>
              <div className="grid gap-4 lg:grid-cols-12">
                <div className={`${cardSurface} ${cardPad} lg:col-span-5`}>
                  <h2 className="text-[15px] font-semibold text-[#FFFFFF]">Cupos compartidos por fecha</h2>
                  <div className="mt-3 space-y-2.5">
                    {sharedDays.slice(0, 5).map((d) => (
                      <div key={d.id} className="flex items-center justify-between rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[12.5px]">
                        <span className="text-[#F5F1E6]">{d.dow} {d.day} dic</span>
                        <span className="pdr-num text-[#D4AF37]">{100 - d.left} / 100 reservados</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className={`${cardSurface} ${cardPad} lg:col-span-7`}>
                  <h2 className="text-[15px] font-semibold text-[#FFFFFF]">Entregas de campaña del día</h2>
                  <div className="mt-3 space-y-2.5">
                    {orders.filter((o) => o.isCampaignPickup).map((o) => (
                      <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
                        <div>
                          <p className="text-[13px] font-semibold text-[#FFFFFF]">{o.orderNumber} · {o.customer}</p>
                          <p className="text-[11.5px] text-[#B2A996]">Código retiro #{o.pickupCode} · {o.receiptNumber ?? "Sin boleta"}</p>
                        </div>
                        <AdminStatusBadge label={o.status} tone={orderStatusTone(o.status)} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 5. SUCURSALES */}
          {view === "sucursales" && (
            <div className="space-y-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">02 · Operación · Sucursales</p>
                <h1 className={titleCls}>Sucursales y Horarios de Retiro</h1>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {DEMO_STORES.map((st) => (
                  <div key={st.id} className={`${cardSurface} ${cardPad} space-y-2`}>
                    <div className="flex items-center justify-between">
                      <h2 className="text-[16px] font-semibold text-[#FFFFFF]">{st.name}</h2>
                      <AdminStatusBadge label={st.active ? "Operativa" : "Inactiva"} tone={st.active ? "success" : "warning"} />
                    </div>
                    <p className="text-[13px] text-[#F5F1E6]">{st.address}</p>
                    <p className="text-[12px] text-[#B2A996]">{st.hours}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. CATÁLOGO (PRODUCTOS + EDITOR + DEPARTAMENTOS/CATEGORÍAS/COLECCIONES) */}
          {view === "productos" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">03 · Catálogo</p>
                  <h1 className={titleCls}>Productos, Editor y Taxonomía</h1>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex rounded-full border border-[#2E2820] bg-[#161616] p-1" role="tablist">
                    {([["productos", "Productos"], ["taxonomia", "Deptos, Categorías y Colecciones"]] as const).map(([k, lbl]) => (
                      <button key={k} type="button" role="tab" aria-selected={catalogTab === k} onClick={() => setCatalogTab(k)} className={`rounded-full px-3 py-1 text-[11.5px] ${FOCUS_RING} ${catalogTab === k ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "text-[#B2A996]"}`}>{lbl}</button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setBulkOpen(true)}
                    className={`rounded-full border border-[#D4AF37]/50 px-3.5 py-1.5 text-[12px] text-[#D4AF37] hover:bg-[#D4AF37]/10 ${FOCUS_RING}`}
                  >
                    Carga masiva (.xlsx / .csv)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewProduct(true);
                      setEditingProduct({
                        id: `p-${Date.now()}`,
                        sku: "PAN-NUE-008",
                        name: "",
                        department: "Panadería",
                        category: "Panes",
                        price: 3500,
                        isActive: true,
                        isAvailable: true,
                        photos: ["/preview/marraqueta.jpg"],
                        optionGroups: [],
                      });
                    }}
                    className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-[12px] font-semibold text-[#0B0B0B] hover:bg-[#E2BF4D] ${FOCUS_RING}`}
                  >
                    + Nuevo producto
                  </button>
                </div>
              </div>

              {catalogTab === "productos" ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {products.map((p) => (
                    <div key={p.id} className={`${cardSurface} overflow-hidden`}>
                      <div className="relative aspect-[4/3] w-full bg-[#1C1915]">
                        <Image src={p.photos[0]} alt={p.name} fill sizes="280px" className="object-cover" />
                      </div>
                      <div className="space-y-2.5 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[14px] font-semibold text-[#FFFFFF]">{p.name}</p>
                            <p className="text-[11px] text-[#B2A996]">{p.department} → {p.category}</p>
                            <p className="pdr-num text-[12px] font-semibold text-[#D4AF37]">{formatPrice(p.price)}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <AdminStatusBadge label={p.isActive ? "Activo" : "Inactivo"} tone={p.isActive ? "success" : "warning"} />
                            <AdminStatusBadge label={p.isAvailable ? "Disponible" : "Agotado"} tone={p.isAvailable ? "success" : "error"} />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button type="button" onClick={() => { setIsNewProduct(false); setEditingProduct(p); }} className={`flex-1 rounded-full border border-[#2E2820] py-1 text-[11.5px] text-[#F5F1E6] hover:border-[#D4AF37] ${FOCUS_RING}`}>
                            Editar ({p.photos.length} fotos)
                          </button>
                          <button type="button" onClick={() => setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, isActive: !x.isActive } : x)))} className={`rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[11.5px] text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B0B0B] ${FOCUS_RING}`}>
                            {p.isActive ? "Desactivar" : "Activar"}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-3">
                  {[
                    { title: "Departamentos", items: DEMO_CATALOG_TAXONOMY.departments },
                    { title: "Categorías", items: DEMO_CATALOG_TAXONOMY.categories },
                    { title: "Colecciones", items: DEMO_CATALOG_TAXONOMY.collections },
                  ].map((col) => (
                    <div key={col.title} className={`${cardSurface} ${cardPad}`}>
                      <h2 className="text-[15px] font-semibold text-[#FFFFFF]">{col.title}</h2>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {col.items.map((it) => (
                          <span key={it} className="rounded-full border border-[#2E2820] bg-[#0B0B0B] px-3 py-1 text-[12px] text-[#F5F1E6]">{it}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 7. CAMPAÑAS */}
          {view === "campanas" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">04 · Comercial y Marketing · Campañas</p>
                  <h1 className={titleCls}>Agenda Pan de Jamón Navidad 2026</h1>
                </div>
                <button type="button" onClick={() => setView("retiros")} className={`rounded-full border border-[#D4AF37]/50 px-4 py-1.5 text-[12px] text-[#D4AF37] hover:bg-[#D4AF37]/10 ${FOCUS_RING}`}>
                  Ver Retiros vinculados →
                </button>
              </div>
              <div className={`${cardSurface} ${cardPad} grid gap-3 sm:grid-cols-2 lg:grid-cols-3`}>
                {sharedDays.slice(0, 6).map((d) => (
                  <div key={d.id} className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-[13.5px] font-semibold text-[#FFFFFF]">{d.dow} {d.day} dic</p>
                      <AdminStatusBadge label={d.left > 20 ? "Cupo OK" : "Últimos"} tone={d.left > 20 ? "success" : "warning"} />
                    </div>
                    <p className="pdr-num mt-2 text-[12px] text-[#B2A996]">{100 - d.left} vendidos · {d.left} disponibles</p>
                    <button type="button" onClick={() => setSharedDays((prev) => prev.map((x) => (x.id === d.id ? { ...x, left: Math.max(0, x.left - 5) } : x)))} className={`mt-3 rounded-full border border-[#2E2820] px-3 py-1 text-[11px] text-[#F5F1E6] hover:border-[#D4AF37] ${FOCUS_RING}`}>
                      Simular +5 reservas
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. PROMOCIONES Y RENDIMIENTO */}
          {view === "promociones" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">04 · Comercial y Marketing · Promociones</p>
                  <h1 className={titleCls}>Cupones y Rendimiento de ofertas</h1>
                </div>
                <div className="flex rounded-full border border-[#2E2820] bg-[#161616] p-1" role="tablist">
                  {(["cupones", "rendimiento"] as const).map((t) => (
                    <button key={t} type="button" role="tab" aria-selected={promoTab === t} onClick={() => setPromoTab(t)} className={`rounded-full px-3.5 py-1 text-[12px] capitalize ${FOCUS_RING} ${promoTab === t ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "text-[#B2A996] hover:text-[#FFFFFF]"}`}>
                      {t === "rendimiento" ? "Rendimiento (ex Análisis)" : "Cupones"}
                    </button>
                  ))}
                </div>
              </div>
              <div className={`${cardSurface} ${cardPad}`}>
                {promoTab === "cupones" ? (
                  <div className="space-y-2.5">
                    {INITIAL_ADMIN_COUPONS.map((c) => (
                      <div key={c.code} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3.5">
                        <div>
                          <p className="text-[13.5px] font-semibold text-[#D4AF37]">{c.code} · {c.discountPct}% dcto.</p>
                          <p className="text-[12px] text-[#B2A996]">Segmento: {c.segment} · {c.uses}/{c.maxUses} usos</p>
                        </div>
                        <AdminStatusBadge label={c.active ? "Activo" : "Pausado"} tone={c.active ? "success" : "warning"} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-3">
                    {INITIAL_ADMIN_COUPONS.map((c) => (
                      <div key={c.code} className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4">
                        <p className="text-[12px] font-semibold text-[#D4AF37]">{c.code}</p>
                        <p className="pdr-num mt-1 text-[1.4rem] font-semibold text-[#FFFFFF]">{formatPrice(c.revenue)}</p>
                        <p className="mt-1 text-[11.5px] text-[#B2A996]">{c.uses} conversiones atribuidas</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 9. BANNERS */}
          {view === "banners" && (
            <div className="space-y-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">04 · Comercial y Marketing · Banners</p>
                <h1 className={titleCls}>Banners de Portada y Tienda</h1>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {DEMO_BANNERS.map((b) => (
                  <div key={b.id} className={`${cardSurface} ${cardPad} space-y-2`}>
                    <div className="flex items-center justify-between">
                      <h2 className="text-[15px] font-semibold text-[#FFFFFF]">{b.title}</h2>
                      <AdminStatusBadge label={b.active ? "Activo" : "Oculto"} tone={b.active ? "success" : "warning"} />
                    </div>
                    <p className="text-[12.5px] text-[#B2A996]">Ubicación: {b.placement} · Enlazado a {b.linkedTo}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 10. CLIENTES, RFM, RANKING Y RESEÑAS */}
          {view === "clientes" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">05 · Clientes y Fidelización</p>
                  <h1 className={titleCls}>Clientes, RFM, Ranking y Reseñas</h1>
                </div>
                <div className="flex rounded-full border border-[#2E2820] bg-[#161616] p-1" role="tablist">
                  {([["rfm", "Segmentos RFM"], ["ranking", "Ranking"], ["resenas", "Reseñas"]] as const).map(([k, lbl]) => (
                    <button key={k} type="button" role="tab" aria-selected={clientsTab === k} onClick={() => setClientsTab(k)} className={`rounded-full px-3 py-1 text-[11.5px] ${FOCUS_RING} ${clientsTab === k ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "text-[#B2A996]"}`}>{lbl}</button>
                  ))}
                </div>
              </div>

              {clientsTab === "rfm" && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {RFM_SEGMENTS.map((seg) => (
                    <button
                      key={seg.name}
                      type="button"
                      onClick={() => setSelectedRfm(seg.name)}
                      className={`${cardSurface} p-4 text-left transition-colors ${FOCUS_RING} ${selectedRfm === seg.name ? "ring-1 ring-[#D4AF37]" : ""}`}
                    >
                      <p className="text-[12px] text-[#B2A996]">{seg.name}</p>
                      <p className="pdr-num mt-1 text-[1.5rem] font-semibold text-[#FFFFFF]">{seg.count}</p>
                      <p className="mt-1 text-[11.5px] text-[#D4AF37]">Ticket prom. {formatPrice(seg.avgTicket)}</p>
                    </button>
                  ))}
                </div>
              )}

              {clientsTab === "ranking" && (
                <div className={`${cardSurface} ${cardPad} space-y-2.5`}>
                  {DEMO_CUSTOMER_RANKING.map((c) => (
                    <div key={c.rank} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
                      <div>
                        <p className="text-[13.5px] font-semibold text-[#FFFFFF]">#{c.rank} · {c.name}</p>
                        <p className="text-[12px] text-[#B2A996]">{c.orders} pedidos · {c.points} pts · Segmento {c.segment}</p>
                      </div>
                      <span className="pdr-num text-[14px] font-semibold text-[#D4AF37]">{formatPrice(c.totalSpent)}</span>
                    </div>
                  ))}
                </div>
              )}

              {clientsTab === "resenas" && (
                <div className={`${cardSurface} ${cardPad} space-y-2.5`}>
                  {reviews.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
                      <div>
                        <p className="text-[13px] font-semibold text-[#FFFFFF]">{r.customer} · {r.product} ({r.rating}★)</p>
                        <p className="text-[12px] text-[#B2A996]">{r.comment}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <AdminStatusBadge label={r.status} tone={r.status === "Aprobada" ? "success" : r.status === "Pendiente" ? "warning" : "error"} />
                        <button type="button" onClick={() => setReviews((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: "Aprobada" } : x)))} className={`rounded-full border border-[#2E2820] px-2.5 py-0.5 text-[11px] text-[#4ADE80] ${FOCUS_RING}`}>Aprobar</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 11. CANJE DE PUNTOS */}
          {view === "canje" && (
            <div className="space-y-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">05 · Clientes y Fidelización · Pan de Rey Club</p>
                <h1 className={titleCls}>Canje de puntos</h1>
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                {DEMO_POINTS_REWARDS.map((rw) => (
                  <div key={rw.sku} className={`${cardSurface} ${cardPad} space-y-2`}>
                    <div className="flex items-center justify-between">
                      <p className="text-[14px] font-semibold text-[#FFFFFF]">{rw.product}</p>
                      <AdminStatusBadge label={rw.active ? "Habilitado" : "Pausado"} tone={rw.active ? "success" : "warning"} />
                    </div>
                    <p className="pdr-num text-[1.4rem] font-semibold text-[#D4AF37]">{rw.pointsCost} pts</p>
                    <p className="text-[12px] text-[#B2A996]">{rw.redeemedCount} canjes registrados · SKU {rw.sku}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 12. ANALÍTICA (PRODUCTOS, CATEGORÍAS Y MÉTODOS DE PAGO) */}
          {view === "analitica" && (
            <div className="space-y-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">06 · Analítica</p>
                <h1 className={titleCls}>Top productos, categorías y métodos de pago</h1>
              </div>
              <div className="grid gap-5 lg:grid-cols-12">
                <div className={`${cardSurface} ${cardPad} lg:col-span-6`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#B2A996]">Top {topLimit} productos</h2>
                    <div className="flex flex-wrap gap-1.5">
                      {(["grafico", "tabla"] as const).map((m) => (
                        <button key={m} type="button" onClick={() => setTopMode(m)} className={`rounded-full px-2.5 py-0.5 text-[11px] capitalize ${FOCUS_RING} ${topMode === m ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "border border-[#2E2820] text-[#B2A996]"}`}>{m}</button>
                      ))}
                      {([5, 10, 15] as const).map((n) => (
                        <button key={n} type="button" onClick={() => setTopLimit(n)} className={`rounded-full px-2 py-0.5 text-[11px] ${FOCUS_RING} ${topLimit === n ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "border border-[#2E2820] text-[#B2A996]"}`}>{n}</button>
                      ))}
                      {(["monto", "unidades"] as const).map((met) => (
                        <button key={met} type="button" onClick={() => setTopMetric(met)} className={`rounded-full px-2.5 py-0.5 text-[11px] ${FOCUS_RING} ${topMetric === met ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "border border-[#2E2820] text-[#B2A996]"}`}>{met === "monto" ? "$" : "Unid."}</button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4 space-y-3">
                    {TOP_PRODUCTS.slice(0, topLimit).map((p) => (
                      <div key={p.name}>
                        <div className="flex justify-between text-[12.5px]">
                          <span className="text-[#F5F1E6]">{p.name}</span>
                          <span className="pdr-num font-semibold text-[#D4AF37]">{topMetric === "monto" ? formatPrice(p.amount) : `${p.units} unid.`}</span>
                        </div>
                        <div className="mt-1 h-2 w-full rounded-full bg-[#24201A]">
                          <div className="h-full rounded-full bg-[#D4AF37]" style={{ width: `${p.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-5 lg:col-span-6">
                  <div className={`${cardSurface} ${cardPad}`}>
                    <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#B2A996]">Ventas por categoría</h2>
                    <div className="mt-4 space-y-3">
                      {CATEGORY_SALES.map((c) => (
                        <div key={c.name}>
                          <div className="flex justify-between text-[12.5px]">
                            <span className="text-[#F5F1E6]">{c.name}</span>
                            <span className="pdr-num font-semibold text-[#FFFFFF]">{formatPrice(c.amount)}</span>
                          </div>
                          <div className="mt-1 h-2 w-full rounded-full bg-[#24201A]">
                            <div className="h-full rounded-full bg-[#A3835B]" style={{ width: `${c.pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className={`${cardSurface} ${cardPad}`}>
                    <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#B2A996]">Métodos de pago</h2>
                    <div className="mt-3 space-y-2.5">
                      {DEMO_PAYMENT_METHODS.map((pm) => (
                        <div key={pm.method} className="flex items-center justify-between text-[12.5px]">
                          <span className="text-[#F5F1E6]">{pm.method} ({pm.share}%)</span>
                          <span className="pdr-num font-semibold text-[#D4AF37]">{formatPrice(pm.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 13. USUARIOS Y PERMISOS */}
          {view === "usuarios" && (
            <div className="space-y-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">07 · Administración · RBAC</p>
                <h1 className={titleCls}>Usuarios y Matriz de Permisos</h1>
              </div>
              <div className="grid gap-5 lg:grid-cols-12">
                <div className={`${cardSurface} ${cardPad} lg:col-span-5 space-y-2.5`}>
                  <h2 className="text-[15px] font-semibold text-[#FFFFFF]">Cuentas de equipo</h2>
                  {STAFF_USERS.map((u) => (
                    <div key={u.email} className="flex items-center justify-between rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
                      <div>
                        <p className="text-[13px] font-semibold text-[#FFFFFF]">{u.name}</p>
                        <p className="text-[11.5px] text-[#B2A996]">{u.email} · {u.store}</p>
                      </div>
                      <AdminStatusBadge label={u.role} tone="gold" />
                    </div>
                  ))}
                </div>
                <div className={`${cardSurface} overflow-x-auto lg:col-span-7`}>
                  <table className="w-full min-w-[460px] text-left text-[12.5px]">
                    <thead className="border-b border-[#2E2820] text-[10.5px] uppercase tracking-wider text-[#B2A996]">
                      <tr>
                        <th className="px-4 py-3">Área CMS</th>
                        <th className="px-3 py-3 text-center">Admin</th>
                        <th className="px-3 py-3 text-center">Operaciones</th>
                        <th className="px-3 py-3 text-center">Marketing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2E2820]">
                      {ROLE_PERMISSION_MATRIX.map((r) => (
                        <tr key={r.area}>
                          <td className="px-4 py-2.5 text-[#F5F1E6]">{r.area}</td>
                          <td className="px-3 py-2.5 text-center">{r.admin ? "✓" : "—"}</td>
                          <td className="px-3 py-2.5 text-center">{r.operaciones ? "✓" : "—"}</td>
                          <td className="px-3 py-2.5 text-center">{r.marketing ? "✓" : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 14. AUDITORÍA Y AJUSTES DEL SISTEMA */}
          {view === "auditoria" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">07 · Administración · Trazabilidad y Sistema</p>
                  <h1 className={titleCls}>Auditoría y Ajustes del sistema</h1>
                </div>
                <div className="flex rounded-full border border-[#2E2820] bg-[#161616] p-1" role="tablist">
                  {([["auditoria", "Auditoría"], ["ajustes", "Ajustes del sistema"]] as const).map(([k, lbl]) => (
                    <button key={k} type="button" role="tab" aria-selected={adminTab === k} onClick={() => setAdminTab(k)} className={`rounded-full px-3 py-1 text-[11.5px] ${FOCUS_RING} ${adminTab === k ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "text-[#B2A996]"}`}>{lbl}</button>
                  ))}
                </div>
              </div>

              {adminTab === "auditoria" ? (
                <div className={`${cardSurface} ${cardPad} space-y-3`}>
                  <div className="flex flex-wrap gap-1.5">
                    {["Todos", "Campañas", "Pedidos", "Retiros", "Promociones"].map((m) => (
                      <button key={m} type="button" onClick={() => setAuditFilter(m)} className={`rounded-full px-3 py-1 text-[11.5px] ${FOCUS_RING} ${auditFilter === m ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "border border-[#2E2820] text-[#B2A996]"}`}>{m}</button>
                    ))}
                  </div>
                  <div className="space-y-2">
                    {AUDIT_DEMO.filter((a) => auditFilter === "Todos" || a.module === auditFilter).map((a) => (
                      <div key={`${a.time}-${a.action}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
                        <div>
                          <p className="text-[13px] font-semibold text-[#FFFFFF]">{a.action}</p>
                          <p className="text-[11.5px] text-[#B2A996]">{a.actor} · {a.module}</p>
                        </div>
                        <span className="pdr-num text-[12px] text-[#D4AF37]">{a.time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className={`${cardSurface} ${cardPad} space-y-2.5`}>
                  {sysModules.map((mod) => (
                    <div key={mod.key} className="flex items-center justify-between rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
                      <span className="text-[13px] text-[#F5F1E6]">{mod.label}</span>
                      <button
                        type="button"
                        onClick={() => setSysModules((prev) => prev.map((x) => (x.key === mod.key ? { ...x, enabled: !x.enabled } : x)))}
                        className={`rounded-full px-3 py-1 text-[11.5px] ${FOCUS_RING}`}
                      >
                        <AdminStatusBadge label={mod.enabled ? "Activo" : "Apagado"} tone={mod.enabled ? "success" : "warning"} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* MODAL DETALLE DE PEDIDO + VALIDACIÓN DE CÓDIGO EN MESÓN */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-labelledby="order-detail-title">
          <div className={`${cardSurface} w-full max-w-lg p-6 shadow-2xl`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#D4AF37]">Detalle de pedido</p>
                <h2 id="order-detail-title" className="text-[18px] font-semibold text-[#FFFFFF]">{selectedOrder.orderNumber} · {selectedOrder.customer}</h2>
              </div>
              <button type="button" onClick={() => { setSelectedOrder(null); setPickupCodeInput(""); setPickupCodeError(null); }} aria-label="Cerrar detalle" className={`rounded-full border border-[#2E2820] px-2.5 py-1 text-[12px] text-[#B2A996] hover:text-[#FFFFFF] ${FOCUS_RING}`}>✕</button>
            </div>
            <div className="mt-4 space-y-2 border-y border-[#2E2820] py-3 text-[13px]">
              {selectedOrder.items.map((it, idx) => (
                <div key={idx} className="flex justify-between">
                  <span className="text-[#F5F1E6]">{it.qty} × {it.name} {it.variant ? `(${it.variant})` : ""}</span>
                  <span className="pdr-num text-[#FFFFFF]">{formatPrice(it.qty * it.unitPrice)}</span>
                </div>
              ))}
            </div>

            {selectedOrder.status === "Listo para retirar" && (
              <div className="mt-4 rounded-lg border border-[#D4AF37]/40 bg-[#0B0B0B] p-3.5 space-y-2">
                <label htmlFor="pickup-code-meson" className="block text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                  Validación de código de cliente en mesón (Demo: {selectedOrder.pickupCode})
                </label>
                <div className="flex gap-2">
                  <input
                    id="pickup-code-meson"
                    placeholder="Código de retiro (6 dígitos)"
                    value={pickupCodeInput}
                    onChange={(e) => { setPickupCodeInput(e.target.value); setPickupCodeError(null); }}
                    className={`flex-1 rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-[13px] text-[#FFFFFF] ${FOCUS_RING}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (pickupCodeInput.trim() !== selectedOrder.pickupCode) {
                        setPickupCodeError(`Código incorrecto. Esperado en demo: ${selectedOrder.pickupCode}`);
                        return;
                      }
                      setPickupCodeError(null);
                      setPickupCodeInput("");
                      advanceOrderStatus(selectedOrder.id);
                    }}
                    className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-[12px] font-semibold text-[#0B0B0B] ${FOCUS_RING}`}
                  >
                    Confirmar entrega
                  </button>
                </div>
                {pickupCodeError && <p className="text-[11.5px] text-[#F87171]">{pickupCodeError}</p>}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <AdminStatusBadge label={selectedOrder.status} tone={orderStatusTone(selectedOrder.status)} />
              <div className="flex gap-2">
                <button type="button" onClick={() => { setSelectedOrder(null); setView("comandas"); }} className={`rounded-full border border-[#D4AF37]/50 px-3.5 py-1.5 text-[12px] text-[#D4AF37] ${FOCUS_RING}`}>
                  Imprimir comanda mesón
                </button>
                {selectedOrder.status !== "Listo para retirar" && (
                  <button type="button" disabled={selectedOrder.status === "Entregado" || selectedOrder.status === "Cancelado"} onClick={() => advanceOrderStatus(selectedOrder.id)} className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-[12px] font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS_RING}`}>
                    Avanzar estado
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CREAR / EDITAR PRODUCTO (CON DEPARTAMENTO, CATEGORÍA, ACTIVO Y VARIANTES) */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-labelledby="prod-editor-title">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (isNewProduct) {
                setProducts((prev) => [{ ...editingProduct, name: editingProduct.name.trim() || "Nuevo producto Pan de Rey" }, ...prev]);
              } else {
                setProducts((prev) => prev.map((p) => (p.id === editingProduct.id ? editingProduct : p)));
              }
              setEditingProduct(null);
              setIsNewProduct(false);
            }}
            className={`${cardSurface} w-full max-w-xl space-y-4 p-6 shadow-2xl`}
          >
            <div className="flex items-start justify-between">
              <h2 id="prod-editor-title" className="text-[18px] font-semibold text-[#FFFFFF]">
                {isNewProduct ? "Crear nuevo producto" : `Editor de producto · ${editingProduct.sku}`}
              </h2>
              <button type="button" onClick={() => { setEditingProduct(null); setIsNewProduct(false); }} aria-label="Cerrar editor" className={`rounded-full border border-[#2E2820] px-2.5 py-1 text-[12px] text-[#B2A996] ${FOCUS_RING}`}>✕</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="prod-name" className="text-[11px] uppercase tracking-wider text-[#B2A996]">Nombre</label>
                <input id="prod-name" required value={editingProduct.name} placeholder="Ej. Pan Amasado" onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[13px] text-[#FFFFFF] ${FOCUS_RING}`} />
              </div>
              <div>
                <label htmlFor="prod-price" className="text-[11px] uppercase tracking-wider text-[#B2A996]">Precio CLP</label>
                <input id="prod-price" type="number" value={editingProduct.price} onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) || 0 })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[13px] text-[#FFFFFF] ${FOCUS_RING}`} />
              </div>
              <div>
                <label htmlFor="prod-dept" className="text-[11px] uppercase tracking-wider text-[#B2A996]">Departamento</label>
                <select id="prod-dept" value={editingProduct.department} onChange={(e) => setEditingProduct({ ...editingProduct, department: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[13px] text-[#FFFFFF] ${FOCUS_RING}`}>
                  {DEMO_CATALOG_TAXONOMY.departments.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="prod-cat" className="text-[11px] uppercase tracking-wider text-[#B2A996]">Categoría</label>
                <select id="prod-cat" value={editingProduct.category} onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[13px] text-[#FFFFFF] ${FOCUS_RING}`}>
                  {DEMO_CATALOG_TAXONOMY.categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-[13px] text-[#F5F1E6]">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={editingProduct.isActive} onChange={(e) => setEditingProduct({ ...editingProduct, isActive: e.target.checked })} className="accent-[#D4AF37]" />
                <span>Producto activo en catálogo</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={editingProduct.isAvailable} onChange={(e) => setEditingProduct({ ...editingProduct, isAvailable: e.target.checked })} className="accent-[#D4AF37]" />
                <span>Disponible para venta hoy</span>
              </label>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#B2A996]">Galería ({editingProduct.photos.length} fotos)</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {editingProduct.photos.map((ph, i) => (
                  <Image key={i} src={ph} alt={`${editingProduct.name || "Producto"} ${i + 1}`} width={56} height={56} className="h-14 w-14 rounded-lg border border-[#2E2820] object-cover" />
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#B2A996]">Variantes configuradas ({editingProduct.optionGroups.length})</p>
              <div className="mt-2 space-y-2">
                {editingProduct.optionGroups.length === 0 ? (
                  <p className="text-[12px] text-[#B2A996]">Producto simple sin grupos de variantes.</p>
                ) : (
                  editingProduct.optionGroups.map((og) => (
                    <div key={og.name} className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2.5 text-[12px]">
                      <span className="font-semibold text-[#D4AF37]">{og.name}:</span>{" "}
                      <span className="text-[#F5F1E6]">{og.choices.map((c) => c.label).join(" · ")}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => { setEditingProduct(null); setIsNewProduct(false); }} className={`rounded-full border border-[#2E2820] px-4 py-1.5 text-[12px] text-[#F5F1E6] ${FOCUS_RING}`}>Cancelar</button>
              <button type="submit" className={`rounded-full bg-[#D4AF37] px-5 py-1.5 text-[12px] font-semibold text-[#0B0B0B] ${FOCUS_RING}`}>
                {isNewProduct ? "Crear producto" : "Guardar cambios"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL CARGA MASIVA DE PRODUCTOS */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-labelledby="bulk-import-title">
          <div className={`${cardSurface} w-full max-w-lg space-y-4 p-6 shadow-2xl`}>
            <div className="flex items-start justify-between">
              <h2 id="bulk-import-title" className="text-[18px] font-semibold text-[#FFFFFF]">Carga masiva de productos (.xlsx / .csv)</h2>
              <button type="button" onClick={() => setBulkOpen(false)} aria-label="Cerrar carga masiva" className={`rounded-full border border-[#2E2820] px-2.5 py-1 text-[12px] text-[#B2A996] ${FOCUS_RING}`}>✕</button>
            </div>
            <p className="text-[13px] text-[#B2A996]">Columnas soportadas sin stock: <code className="text-[#D4AF37]">sku, nombre, departamento, categoria, precio, activo</code>.</p>
            <div className="rounded-lg border border-dashed border-[#D4AF37]/40 bg-[#0B0B0B] p-4 text-[12px] text-[#F5F1E6]">
              Plantilla demo lista: <strong>plantilla_productos_panderey.xlsx</strong>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBulkOpen(false)} className={`rounded-full border border-[#2E2820] px-4 py-1.5 text-[12px] text-[#F5F1E6] ${FOCUS_RING}`}>Cerrar</button>
              <button
                type="button"
                onClick={() => {
                  setProducts((prev) => [
                    { id: `bulk-${Date.now()}`, sku: "PAN-AMA-009", name: "Pan Amasado (Carga masiva)", department: "Panadería", category: "Panes", price: 3200, isActive: true, isAvailable: true, photos: ["/preview/hallulla.jpg"], optionGroups: [] },
                    ...prev,
                  ]);
                  setBulkOpen(false);
                }}
                className={`rounded-full bg-[#D4AF37] px-5 py-1.5 text-[12px] font-semibold text-[#0B0B0B] ${FOCUS_RING}`}
              >
                Simular importación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COMMAND PALETTE REYOS (CTRL+K) */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 pt-20 p-4" role="dialog" aria-modal="true" aria-label="Navegación rápida">
          <div className={`${cardSurface} w-full max-w-md p-4 shadow-2xl`}>
            <p className="px-2 pb-2 text-[11px] uppercase tracking-wider text-[#D4AF37]">Ir a módulo (ESC para cerrar)</p>
            <div className="max-h-72 space-y-1 overflow-y-auto">
              {SEVEN_AREAS.flatMap((g) => g.items).map((it) => (
                <button key={it.id} type="button" onClick={() => { setView(it.id); setCmdOpen(false); }} className={`flex w-full justify-between rounded-lg px-3 py-2 text-left text-[13px] text-[#F5F1E6] hover:bg-[#1C1915] ${FOCUS_RING}`}>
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
