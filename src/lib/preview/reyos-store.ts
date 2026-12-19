import {
  DEMO_CATALOG_TAXONOMY,
  DEMO_POINTS_REWARDS,
  DEMO_STORES,
  INITIAL_ADMIN_COUPONS,
  INITIAL_ADMIN_PRODUCTS,
  STAFF_USERS,
  type AdminCouponItem,
  type AdminProductItem,
} from "@/lib/preview/admin-demo-data";
import {
  REYOS2_CAMPAIGN_DAYS_202,
  REYOS2_DAILY_CLOSURES,
  REYOS2_ORDERS,
  REYOS2_RESERVATIONS,
  REYOS2_STORE_BLOCKS,
  type CampaignDayConfig,
  type Reyos2Order,
  type Reyos2Reservation,
} from "@/lib/preview/reyos2-demo-data";
import type { SubSkuItem } from "@/lib/preview/reyos-catalog-utils";
import type { CustomRoleDef, ReyosRole } from "@/lib/preview/reyos-rbac";
import type {
  DemoAuditEntry,
  DemoCampaign,
  DemoClient,
  DemoReview,
  DemoReward,
  DemoStaffUser,
  DemoStoreBlock,
  DemoStoreItem,
  DemoSysSettings,
} from "@/components/preview/admin/Reyos2SecondaryModules";

export const REYOS_UNIFIED_STORAGE_KEY = "reyos_unified_demo_v3";

export interface ExtendedCatalogProduct extends AdminProductItem {
  shortDesc?: string;
  fullDesc?: string;
  productType?: "Simple" | "Con variantes" | "Por encargo" | "Campaña";
  collections?: string[];
  campaignIds?: string[];
  occasions?: string[];
  variants?: { id: string; name: string; sku: string; price: number; available: boolean }[];
  subSkus?: SubSkuItem[];
  additionals?: { id: string; name: string; price: number; available: boolean }[];
  prepMinutes?: number;
  seoTitle?: string;
  seoDesc?: string;
  slug?: string;
  publishStatus?: "Publicado" | "Borrador";
  pointsCost?: number | null;
}

export type ExtendedPromotionItem = AdminCouponItem & {
  id?: string;
  name?: string;
  activationMode?: "coupon" | "automatic";
  discountType?: "percentage" | "fixed_amount";
  maxDiscountAmount?: number | null;
  minOrderAmount?: number | null;
  scope?: string;
  variantScope?: string;
  singleUsePerEmail?: boolean;
  startsAt?: string;
  endsAt?: string;
  targetSegment?: string;
  linkedCampaignId?: string;
  discountGranted?: number;
  newCustomersCount?: number;
  recurrentCustomersCount?: number;
  archived?: boolean;
};

export interface ReyosUnifiedState {
  version: number;
  rolePreview: ReyosRole;
  orders: Reyos2Order[];
  days: CampaignDayConfig[];
  reservations: Reyos2Reservation[];
  products: ExtendedCatalogProduct[];
  departments: string[];
  categories: string[];
  collections: string[];
  campaigns: DemoCampaign[];
  promotions: ExtendedPromotionItem[];
  storeBlocks: DemoStoreBlock[];
  clients: DemoClient[];
  rewards: DemoReward[];
  reviews: DemoReview[];
  closures: typeof REYOS2_DAILY_CLOSURES;
  staffUsers: DemoStaffUser[];
  customRoles?: CustomRoleDef[];
  stores: DemoStoreItem[];
  sysModules: { key: string; label: string; enabled: boolean }[];
  sysSettings: DemoSysSettings & {
    defaultPrintCopies: number;
    autoPrintOnPaid: boolean;
    paperWidth: "80mm" | "58mm";
    slaWarningMinutes: number;
    unpaidReservationHoldHours: number;
    returnRequestDays: number;
    debitRefundDays: number;
    maxResolutionDays: number;
    termsSection7: string;
    termsLastPublishedAt: string;
    stageSlas?: { key: string; label: string; value: number; unit: "min" | "hrs" }[];
    printProfiles?: { moduleKey: string; label: string; paperWidth: "80mm" | "58mm"; defaultCopies: number }[];
    defontanaStatus: "Conectado" | "Sin conexión";
    bankAccountInfo: string;
    comandaHeaderText: string;
    comandaFooterText: string;
    comandaShowPickupCode: boolean;
    comandaShowObservations: boolean;
  };
  auditLog: DemoAuditEntry[];
}

export function createInitialUnifiedState(): ReyosUnifiedState {
  return {
    version: 3,
    rolePreview: "Superadmin",
    orders: REYOS2_ORDERS,
    days: REYOS2_CAMPAIGN_DAYS_202,
    reservations: REYOS2_RESERVATIONS,
    products: INITIAL_ADMIN_PRODUCTS.map((p) => ({
      ...p,
      productType: p.optionGroups.length > 0 ? "Con variantes" : p.isCampaign ? "Campaña" : "Simple",
      collections: p.isCampaign ? ["Navidad 2026"] : ["Clásicos Pan de Rey"],
      occasions: p.isCampaign ? ["Navidad"] : [],
      variants: [{ id: `v-${p.id}`, name: "Estándar", sku: `${p.sku}-STD`, price: p.price, available: p.isAvailable }],
      additionals: [{ id: `add-${p.id}`, name: "Caja regalo dorada", price: 1500, available: true }],
      prepMinutes: 35,
      slug: p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      publishStatus: p.isActive ? "Publicado" : "Borrador",
      pointsCost: p.name === "Marraqueta" || p.name === "Hallulla" ? 250 : p.name === "Berlín" ? 220 : p.name === "Kuchen de nuez" ? 850 : null,
    })),
    departments: [...DEMO_CATALOG_TAXONOMY.departments],
    categories: [...DEMO_CATALOG_TAXONOMY.categories],
    collections: [...DEMO_CATALOG_TAXONOMY.collections],
    campaigns: [
      {
        id: "camp-nav-2026",
        name: "Pan de Jamón Navidad 2026",
        startDate: "2026-12-15",
        endDate: "2026-12-24",
        status: "Activa",
        productNames: ["Pan de Jamón"],
        totalQuota: 46,
        reservedCount: REYOS2_RESERVATIONS.filter((r) => r.reservationStatus === "Activa" || r.reservationStatus === "Pendiente de pago").reduce((s, r) => s + r.units, 0),
        linkedPromoCode: "NAVIDAD10",
      },
    ],
    promotions: INITIAL_ADMIN_COUPONS.map((c, i) => ({
      ...c,
      id: `promo-${i + 1}`,
      name: c.code === "NAVIDAD10" ? "Especial Navidad 10%" : c.code === "PAN15" ? "Fidelidad Panes 15%" : "Bienvenida 10%",
      activationMode: "coupon",
      discountType: "percentage",
      maxDiscountAmount: c.code === "PAN15" ? 5000 : null,
      minOrderAmount: c.code === "NAVIDAD10" ? 10000 : null,
      scope: c.code === "PAN15" ? "Cat: Panes" : "Todos los productos",
      variantScope: c.code === "NAVIDAD10" ? "Kilo · Tradicional" : "Todas las variantes",
      singleUsePerEmail: c.code === "BIENVENIDO10",
      startsAt: "2026-12-01",
      endsAt: "2026-12-31",
      targetSegment: c.segment === "Nuevos" ? "Promedio" : c.segment === "Clientes Frecuentes" ? "Estrella" : "Todos",
      linkedCampaignId: c.code === "NAVIDAD10" ? "camp-nav-2026" : undefined,
      discountGranted: Math.round(c.revenue * (c.discountPct / 100)),
      newCustomersCount: c.code === "BIENVENIDO10" ? 52 : c.code === "NAVIDAD10" ? 14 : 3,
      recurrentCustomersCount: c.code === "BIENVENIDO10" ? 12 : c.code === "NAVIDAD10" ? 28 : 16,
      archived: !c.active,
    })),
    storeBlocks: REYOS2_STORE_BLOCKS,
    clients: [
      { id: "c1", name: "Camila Rojas", email: "camila@ejemplo.cl", phone: "+56 9 8765 4321", orders: 14, totalSpent: 248900, points: 1240, segment: "Estrella", isRegistered: true, registeredAt: "2026-06-14", daysSinceLastOrder: 3, favoriteDepartment: "Temporada Navidad", favoriteCategory: "Navidad", avgFrequencyDays: 12, acquisitionChannel: "Campaña Navidad", rfmScore: "R5·F5·M5", crmNote: "Prefiere Pan de Jamón Hojaldre" },
      { id: "c2", name: "Matías Fuentes", email: "matias@ejemplo.cl", phone: "+56 9 9123 4567", orders: 11, totalSpent: 194500, points: 970, segment: "Estrella", isRegistered: true, registeredAt: "2026-07-02", daysSinceLastOrder: 6, favoriteDepartment: "Pastelería", favoriteCategory: "Pastelería", avgFrequencyDays: 14, acquisitionChannel: "Web Orgánico", rfmScore: "R5·F5·M5" },
      { id: "c3", name: "Valentina Silva", email: "valen@ejemplo.cl", phone: "+56 9 7788 1122", orders: 7, totalSpent: 112000, points: 560, segment: "Leal", isRegistered: true, registeredAt: "2026-08-19", daysSinceLastOrder: 11, favoriteDepartment: "Panadería", favoriteCategory: "Panes", avgFrequencyDays: 18, acquisitionChannel: "Instagram", rfmScore: "R4·F4·M4" },
      { id: "c4", name: "Carolina Pérez", email: "carolina@ejemplo.cl", phone: "+56 9 6543 2109", orders: 5, totalSpent: 84500, points: 420, segment: "Leal", isRegistered: true, registeredAt: "2026-09-05", daysSinceLastOrder: 19, favoriteDepartment: "Temporada Navidad", favoriteCategory: "Navidad", avgFrequencyDays: 21, acquisitionChannel: "Campaña Navidad", rfmScore: "R4·F3·M4" },
      { id: "c5", name: "Diego Morales", email: "diego@ejemplo.cl", phone: "+56 9 7721 1900", orders: 2, totalSpent: 26900, points: 130, segment: "Promedio", isRegistered: true, registeredAt: "2026-11-28", daysSinceLastOrder: 8, favoriteDepartment: "Panadería", favoriteCategory: "Panes", avgFrequencyDays: 28, acquisitionChannel: "Cupón Bienvenida", rfmScore: "R4·F2·M2" },
      { id: "c6", name: "Pedro Castro", email: "pedro@ejemplo.cl", phone: "+56 9 5112 3344", orders: 4, totalSpent: 98000, points: 0, segment: "Promedio", isRegistered: false, daysSinceLastOrder: 14, favoriteDepartment: "Temporada Navidad", favoriteCategory: "Navidad", avgFrequencyDays: 30, acquisitionChannel: "Tienda Física", rfmScore: "R3·F3·M3", crmNote: "Compra corporativa sin registro" },
      { id: "c7", name: "Sofía Herrera", email: "sofia@ejemplo.cl", phone: "+56 9 8899 0011", orders: 6, totalSpent: 129000, points: 645, segment: "Dormido", isRegistered: true, registeredAt: "2026-05-10", daysSinceLastOrder: 48, favoriteDepartment: "Pastelería", favoriteCategory: "Pastelería", avgFrequencyDays: 16, acquisitionChannel: "Web Orgánico", rfmScore: "R2·F4·M4" },
      { id: "c8", name: "Tomás Vega", email: "tomas@ejemplo.cl", phone: "+56 9 4455 6677", orders: 1, totalSpent: 13500, points: 0, segment: "Perdido", isRegistered: false, daysSinceLastOrder: 96, favoriteDepartment: "Panadería", favoriteCategory: "Salados", avgFrequencyDays: 96, acquisitionChannel: "Tienda Física", rfmScore: "R1·F1·M1" },
      { id: "c9", name: "Fernanda Díaz", email: "fernanda@ejemplo.cl", phone: "+56 9 7123 8899", orders: 9, totalSpent: 168000, points: 840, segment: "Estrella", isRegistered: true, registeredAt: "2026-06-28", daysSinceLastOrder: 5, favoriteDepartment: "Temporada Navidad", favoriteCategory: "Navidad", avgFrequencyDays: 14, acquisitionChannel: "Campaña Navidad", rfmScore: "R5·F4·M5" },
      { id: "c10", name: "Ignacio Riquelme", email: "ignacio@ejemplo.cl", phone: "+56 9 6234 5511", orders: 4, totalSpent: 71200, points: 355, segment: "Leal", isRegistered: true, registeredAt: "2026-09-18", daysSinceLastOrder: 24, favoriteDepartment: "Panadería", favoriteCategory: "Panes", avgFrequencyDays: 15, acquisitionChannel: "Instagram", rfmScore: "R3·F3·M3" },
      { id: "c11", name: "Paula Contreras", email: "paula@ejemplo.cl", phone: "+56 9 5345 1122", orders: 3, totalSpent: 54900, points: 270, segment: "Promedio", isRegistered: true, registeredAt: "2026-10-12", daysSinceLastOrder: 18, favoriteDepartment: "Pastelería", favoriteCategory: "Dulces", avgFrequencyDays: 22, acquisitionChannel: "Cupón Bienvenida", rfmScore: "R3·F2·M3" },
      { id: "c12", name: "Rodrigo Núñez", email: "rodrigo@ejemplo.cl", phone: "+56 9 4987 2211", orders: 2, totalSpent: 39800, points: 0, segment: "Promedio", isRegistered: false, daysSinceLastOrder: 12, favoriteDepartment: "Temporada Navidad", favoriteCategory: "Navidad", avgFrequencyDays: 25, acquisitionChannel: "Tienda Física", rfmScore: "R3·F2·M2" },
    ],
    rewards: [
      ...DEMO_POINTS_REWARDS.map((r) => ({ ...r, kind: "product" as const })),
      { sku: "GC-5000", product: "Giftcard Pan de Rey $5.000", pointsCost: 500, redeemedCount: 28, active: true, kind: "giftcard" as const, valueClp: 5000, validityDays: 90 },
      { sku: "GC-10000", product: "Giftcard Pan de Rey $10.000", pointsCost: 950, redeemedCount: 14, active: true, kind: "giftcard" as const, valueClp: 10000, validityDays: 90 },
    ],
    reviews: [
      { id: "rev1", customer: "Camila Rojas", product: "Pan de Jamón", status: "Pendiente", modBy: "—", text: "Excelente relleno y masa suave, llegó tibio al retiro.", rating: 5, orderNumber: "PDR-000128", verifiedPurchase: true, createdAt: "Hoy 10:15", featuredInStore: false },
      { id: "rev2", customer: "Matías Fuentes", product: "Marraqueta", status: "Aprobada", modBy: "Lucas H. · Hoy 09:10", text: "Crujiente recién salida del horno, la mejor de San Diego.", rating: 5, orderNumber: "PDR-000127", verifiedPurchase: true, createdAt: "Hoy 08:40", featuredInStore: true, replyText: "¡Gracias Matías! Qué alegría que la disfrutaras recién horneada.", repliedAt: "Hoy 09:15" },
      { id: "rev3", customer: "Valentina Silva", product: "Torta de hojarasca", status: "Rechazada", modBy: "Lucas H. · Ayer 18:20", text: "Comentario fuera de política.", rating: 1, orderNumber: "PDR-000125", verifiedPurchase: true, createdAt: "Ayer 17:50", featuredInStore: false, rejectReason: "Lenguaje inapropiado" },
      { id: "rev4", customer: "Fernanda Díaz", product: "Pan de Jamón", status: "Aprobada", modBy: "Lucas H. · Ayer 15:00", text: "Muy buen equilibrio entre jamón, aceitunas y pasas. Lo volvería a encargar.", rating: 5, orderNumber: "PDR-000120", verifiedPurchase: true, createdAt: "Ayer 14:10", featuredInStore: true },
      { id: "rev5", customer: "Sofía Herrera", product: "Kuchen de nuez", status: "Pendiente", modBy: "—", text: "Rico sabor, aunque la base estaba un poco más tostada de lo habitual.", rating: 3, orderNumber: "PDR-000118", verifiedPurchase: true, createdAt: "08 dic 19:20", featuredInStore: false },
      { id: "rev6", customer: "Diego Morales", product: "Hallulla", status: "Aprobada", modBy: "Carolina M. · 08 dic", text: "Buena textura y tamaño parejo para el desayuno.", rating: 4, orderNumber: "PDR-000126", verifiedPurchase: true, createdAt: "08 dic 11:00", featuredInStore: false },
    ],
    closures: REYOS2_DAILY_CLOSURES,
    staffUsers: STAFF_USERS,
    customRoles: [
      {
        id: "role-meson",
        name: "Supervisor de Mesón",
        description: "Opera pedidos y retiros completo; catálogo parcial (solo disponibilidad); sin acceso a Configuración ni Finanzas.",
        permissions: {
          Dashboard: "Parcial",
          Pedidos: "Completo",
          Retiros: "Completo",
          Productos: "Parcial",
          Campañas: "Parcial",
          Promociones: "Sin acceso",
          Clientes: "Parcial",
          Finanzas: "Sin acceso",
          Configuración: "Sin acceso",
        },
      },
    ],
    stores: DEMO_STORES.map((s, idx) => ({
      id: s.id,
      name: s.name,
      address: s.address,
      phone: "+56 9 8765 000" + idx,
      hours: s.hours,
      minOrder: 0,
      maxPerSlot: 20,
      active: s.active,
    })),
    sysModules: [
      { key: "inventory", label: "Inventario / Stock", enabled: false },
      { key: "delivery", label: "Delivery (Despacho a domicilio)", enabled: false },
      { key: "invoicing", label: "Boletas / Defontana", enabled: false },
      { key: "bank_transfer", label: "Transferencia Bancaria", enabled: false },
    ],
    sysSettings: {
      orderPrepSlaMinutes: 35,
      slaWarningMinutes: 25,
      maxDeliveryIssueWaitMinutes: 30,
      pointsPerClp: 0.001,
      clpPerPoint: 10,
      refundPolicy: "Reembolso dentro de 48 hrs hábiles.",
      defaultPrintCopies: 1,
      autoPrintOnPaid: false,
      paperWidth: "80mm",
      stageSlas: [
        { key: "verificacion", label: "Confirmación de pago / Verificación", value: 15, unit: "min" },
        { key: "preparacion", label: "Pendiente → En preparación", value: 35, unit: "min" },
        { key: "listo", label: "En preparación → Listo para retirar", value: 45, unit: "min" },
        { key: "retiro", label: "Listo para retirar → Entregado", value: 2, unit: "hrs" },
      ],
      printProfiles: [
        { moduleKey: "comandas", label: "Comanda de Cocina / Mesón", paperWidth: "80mm", defaultCopies: 1 },
        { moduleKey: "finanzas", label: "Ticket Cierre Diario (Finanzas)", paperWidth: "80mm", defaultCopies: 1 },
        { moduleKey: "retiros", label: "Comprobante de Retiro / Entrega", paperWidth: "80mm", defaultCopies: 1 },
      ],
      unpaidReservationHoldHours: 12,
      returnRequestDays: 3,
      debitRefundDays: 12,
      maxResolutionDays: 45,
      termsSection7:
        "7. Devoluciones y reprogramaciones: Las solicitudes deben realizarse dentro de {dias_solicitud} días hábiles ({plazos}). Reembolsos débito en hasta {dias_debito} días hábiles y resolución máxima en {dias_maximo} días calendario.",
      termsLastPublishedAt: "2026-12-09 10:00",
      defontanaStatus: "Conectado",
      bankAccountInfo: "Banco de Chile · Cta. Cte. 00-123-45678-9 · pagos@panderey.cl",
      comandaHeaderText: "PAN DE REY · COMANDA DE MESÓN / OBRADOR",
      comandaFooterText: "Verificar código de retiro antes de entregar.",
      comandaShowPickupCode: true,
      comandaShowObservations: true,
    },
    auditLog: [
      { id: "a1", at: "09:45", user: "Carolina Méndez", module: "Pedidos", action: "Avanzó PDR-000128", detail: "Estado: Pendiente → En preparación" },
      { id: "a2", at: "09:30", user: "José Fonseca", module: "Campañas", action: "Autorizó sobrecupo 24 dic", detail: "+4 unidades corporativas (Motivo: Demanda Nochebuena)" },
    ],
  };
}

export function loadReyosUnifiedState(): ReyosUnifiedState {
  if (typeof window === "undefined") return createInitialUnifiedState();
  try {
    const raw = window.localStorage.getItem(REYOS_UNIFIED_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialUnifiedState();
      window.localStorage.setItem(REYOS_UNIFIED_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as ReyosUnifiedState;
    if (!parsed || parsed.version !== 3 || !Array.isArray(parsed.orders)) {
      return createInitialUnifiedState();
    }
    return parsed;
  } catch {
    return createInitialUnifiedState();
  }
}

export function saveReyosUnifiedState(state: ReyosUnifiedState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REYOS_UNIFIED_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function resetReyosUnifiedState(): ReyosUnifiedState {
  const seed = createInitialUnifiedState();
  saveReyosUnifiedState(seed);
  return seed;
}

export function calcLiveOrderKpis(orders: Reyos2Order[]) {
  const active = orders.filter((o) => o.orderStatus !== "Cancelado");
  const grossSales = active.reduce((s, o) => s + o.total + o.discount, 0);
  const discounts = active.reduce((s, o) => s + o.discount, 0);
  const refunds = orders
    .filter((o) => o.paymentStatus === "Reembolsado" || o.refundStatus === "Ejecutado")
    .reduce((s, o) => s + o.total, 0);
  const netSales = grossSales - discounts - refunds;
  const paidTotal = active.reduce((s, o) => s + o.paidAmount, 0);
  const unitsSold = active.reduce((s, o) => s + o.items.reduce((is, it) => is + it.qty, 0), 0);
  const avgTicket = active.length > 0 ? Math.round(netSales / active.length) : 0;

  return {
    grossSales,
    discounts,
    refunds,
    netSales,
    paidTotal,
    orderCount: active.length,
    unitsSold,
    avgTicket,
    pendingPayment: orders.filter((o) => o.paymentStatus === "Pendiente de pago" || o.paymentStatus === "En verificación").length,
    inPrep: orders.filter((o) => o.orderStatus === "En preparación").length,
    ready: orders.filter((o) => o.orderStatus === "Listo para retirar").length,
    delivered: orders.filter((o) => o.orderStatus === "Entregado").length,
    incidents: orders.filter((o) => o.slaMinutesElapsed > o.slaMinutesTotal || o.printStatus === "Error" || o.refundStatus !== "Sin devolución").length,
  };
}

export function makeAuditEntry(
  user: string,
  module: string,
  action: string,
  prevValue: string,
  nextValue: string,
  reason?: string
): DemoAuditEntry {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  const detail = `Anterior: ${prevValue} → Nuevo: ${nextValue}${reason ? ` · Motivo: ${reason}` : ""}`;
  return {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    at: `${hh}:${mm}:${ss}`,
    user,
    module,
    action,
    detail,
  };
}
