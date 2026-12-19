"use client";

import { useState } from "react";
import { canReadAudit, validateUserRoleAssignment, type ReyosRole } from "@/lib/preview/reyos-rbac";
import { AdminStatusBadge } from "@/components/preview/admin/AdminStatusBadge";
import {
  DEMO_CATALOG_TAXONOMY,
  type AdminCouponItem,
  type AdminProductItem,
} from "@/lib/preview/admin-demo-data";
import { REYOS2_MBA_RULES, type DailyClosureRecord, type Reyos2Order } from "@/lib/preview/reyos2-demo-data";
import { formatPrice } from "@/lib/preview/demo-data";

export type Reyos2SecondaryView =
  | "campanas"
  | "promociones"
  | "editor_tienda"
  | "clientes_rfm"
  | "fidelizacion"
  | "resenas"
  | "finanzas"
  | "cierre_diario"
  | "usuarios"
  | "sucursales"
  | "sistema_auditoria";

export type DemoCampaign = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  pickupStartDate?: string;
  pickupEndDate?: string;
  requiresReservation?: boolean;
  maxUnitsPerReservation?: number;
  storeName?: string;
  quotaMode?: "daily" | "general";
  dailyQuota?: number;
  status: "Activa" | "Programada" | "Pausada" | "Finalizada";
  productNames: string[];
  totalQuota: number;
  reservedCount: number;
  linkedPromoCode?: string;
};

export type DemoStoreBlock = { id: string; type: string; title: string; active: boolean; lockedLogo: boolean };
export type DemoClient = {
  id: string;
  name: string;
  email: string;
  phone: string;
  orders: number;
  totalSpent: number;
  points: number;
  segment: string;
  isRegistered?: boolean;
  registeredAt?: string;
  daysSinceLastOrder?: number;
  favoriteDepartment?: string;
  favoriteCategory?: string;
  avgFrequencyDays?: number;
  acquisitionChannel?: string;
  rfmScore?: string;
  crmNote?: string;
};
export type DemoReward = {
  sku: string;
  product: string;
  pointsCost: number;
  redeemedCount: number;
  active: boolean;
  kind?: "product" | "giftcard";
  valueClp?: number;
  validityDays?: number;
};
export type DemoReview = {
  id: string;
  customer: string;
  product: string;
  status: "Pendiente" | "Aprobada" | "Rechazada";
  modBy: string;
  text: string;
  rating?: number;
  orderNumber?: string;
  verifiedPurchase?: boolean;
  createdAt?: string;
  featuredInStore?: boolean;
  replyText?: string;
  repliedAt?: string;
  rejectReason?: string;
};
export type DemoStaffUser = { name: string; email: string; role: string; store: string; active: boolean };
export type DemoStoreScheduleRow = { day: string; open: boolean; from: string; to: string };
export type DemoStoreItem = {
  id: string;
  name: string;
  address: string;
  phone: string;
  hours: string;
  minOrder: number;
  maxPerSlot: number;
  active: boolean;
  pickupEnabled?: boolean;
  emergencyPaused?: boolean;
  minPrepMinutes?: number;
  pickupSlots?: string[];
  weeklySchedule?: DemoStoreScheduleRow[];
  closedDates?: string[];
};
export type DemoAuditEntry = { id: string; at: string; user: string; module: string; action: string; detail: string };
export type DemoSysSettings = { orderPrepSlaMinutes: number; maxDeliveryIssueWaitMinutes: number; pointsPerClp: number; clpPerPoint: number; refundPolicy: string };

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";
const CARD = "rounded-xl border border-[#2E2820] bg-[#161616] p-5";
const EDITORIAL_CARD = "rounded-2xl border border-[#A3835B]/45 bg-[#161616] p-5";
const SERIF_H1 = "font-[family-name:var(--font-instrument-serif)] text-[1.95rem] md:text-[2.25rem] leading-none text-[#F5F1E6]";

export type Reyos2SharedProps = {
  view: Reyos2SecondaryView;
  rolePreview: string;
  products: AdminProductItem[];
  orders: Reyos2Order[];
  campaigns: DemoCampaign[];
  setCampaigns: React.Dispatch<React.SetStateAction<DemoCampaign[]>>;
  promotions: (AdminCouponItem & { scope?: string; startsAt?: string; endsAt?: string; linkedCampaignId?: string })[];
  setPromotions: React.Dispatch<React.SetStateAction<(AdminCouponItem & { scope?: string; startsAt?: string; endsAt?: string; linkedCampaignId?: string })[]>>;
  storeBlocks: DemoStoreBlock[];
  setStoreBlocks: React.Dispatch<React.SetStateAction<DemoStoreBlock[]>>;
  clients: DemoClient[];
  setClients: React.Dispatch<React.SetStateAction<DemoClient[]>>;
  rewards: DemoReward[];
  setRewards: React.Dispatch<React.SetStateAction<DemoReward[]>>;
  reviews: DemoReview[];
  setReviews: React.Dispatch<React.SetStateAction<DemoReview[]>>;
  closures: DailyClosureRecord[];
  setClosures: React.Dispatch<React.SetStateAction<DailyClosureRecord[]>>;
  staffUsers: DemoStaffUser[];
  setStaffUsers: React.Dispatch<React.SetStateAction<DemoStaffUser[]>>;
  stores: DemoStoreItem[];
  setStores: React.Dispatch<React.SetStateAction<DemoStoreItem[]>>;
  sysModules: { key: string; label: string; enabled: boolean }[];
  setSysModules: React.Dispatch<React.SetStateAction<{ key: string; label: string; enabled: boolean }[]>>;
  sysSettings: DemoSysSettings;
  setSysSettings: React.Dispatch<React.SetStateAction<DemoSysSettings>>;
  auditLog: DemoAuditEntry[];
  logAudit: (module: string, action: string, detail: string) => void;
};

export function Reyos2SecondaryModules(p: Reyos2SharedProps) {
  const { view, rolePreview, products, campaigns, setCampaigns, promotions, setPromotions, storeBlocks, setStoreBlocks, clients, setClients, rewards, setRewards, reviews, setReviews, closures, setClosures, staffUsers, setStaffUsers, stores, setStores, sysModules, setSysModules, sysSettings, setSysSettings, auditLog, logAudit } = p;

  // Estados locales de formularios funcionales
  const [newCampName, setNewCampName] = useState("");
  const [newCampQuota, setNewCampQuota] = useState(120);
  const [promoCode, setPromoCode] = useState("");
  const [promoPct, setPromoPct] = useState(15);
  const [promoScope, setPromoScope] = useState("Todos los productos");
  const [promoCampId, setPromoCampId] = useState(campaigns[0]?.id ?? "");
  const [storeViewport, setStoreViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [storePublishedAt, setStorePublishedAt] = useState<string | null>(null);
  const [editingClient, setEditingClient] = useState<DemoClient | null>(null);
  const [newRewardName, setNewRewardName] = useState("");
  const [newRewardPts, setNewRewardPts] = useState(300);
  const [revFilter, setRevFilter] = useState<"Todas" | "Pendiente" | "Aprobada" | "Rechazada">("Todas");
  const [reopenReason, setReopenReason] = useState("");
  const [adjReason, setAdjReason] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserRole, setNewUserRole] = useState("Operaciones");
  const [newStoreName, setNewStoreName] = useState("");
  const [newStoreAddr, setNewStoreAddr] = useState("");
  const [auditFilter, setAuditFilter] = useState("Todos");

  if (view === "campanas") {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">04 · Comercial · Gestión Real en Demo</p>
          <h1 className={SERIF_H1}>Campañas (Conectadas a Promociones y Tienda)</h1>
        </div>
        <div className={`${EDITORIAL_CARD} grid gap-3 sm:grid-cols-4 text-[12.5px]`}>
          <input aria-label="Nombre nueva campaña" placeholder="Ej. Reyes Magos 2027" value={newCampName} onChange={(e) => setNewCampName(e.target.value)} className={`sm:col-span-2 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
          <input type="number" aria-label="Cupo total campaña" value={newCampQuota} onChange={(e) => setNewCampQuota(Number(e.target.value) || 50)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
          <button
            type="button"
            disabled={!newCampName.trim()}
            onClick={() => {
              const created: DemoCampaign = { id: `camp-${Date.now()}`, name: newCampName.trim(), startDate: "2027-01-02", endDate: "2027-01-06", status: "Programada", productNames: [products[0]?.name ?? "Pan de Jamón"], totalQuota: newCampQuota, reservedCount: 0 };
              setCampaigns((prev) => [created, ...prev]);
              logAudit("Campañas", "Creó campaña", `${created.name} (cupo ${created.totalQuota})`);
              setNewCampName("");
            }}
            className={`rounded-full bg-[#D4AF37] px-4 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
          >
            + Crear campaña
          </button>
        </div>
        <div className="space-y-2.5">
          {campaigns.map((c) => (
            <div key={c.id} className={`${EDITORIAL_CARD} flex flex-wrap items-center justify-between gap-3`}>
              <div>
                <p className="text-[14px] font-semibold text-[#FFFFFF]">{c.name}</p>
                <p className="text-[12px] text-[#B2A996]">{c.startDate} → {c.endDate} · {c.reservedCount}/{c.totalQuota} reservas · Productos: {c.productNames.join(", ")}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AdminStatusBadge label={c.status} tone={c.status === "Activa" ? "success" : c.status === "Programada" ? "process" : "warning"} />
                <button type="button" onClick={() => { setCampaigns((prev) => prev.map((x) => (x.id === c.id ? { ...x, status: x.status === "Activa" ? "Pausada" : "Activa" } : x))); logAudit("Campañas", "Cambió estado", c.name); }} className={`rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[11.5px] text-[#D4AF37] ${FOCUS}`}>
                  {c.status === "Activa" ? "Pausar" : "Activar"}
                </button>
                <button type="button" onClick={() => { setCampaigns((prev) => [{ ...c, id: `camp-${Date.now()}`, name: `${c.name} (Copia)`, status: "Programada", reservedCount: 0 }, ...prev]); logAudit("Campañas", "Duplicó campaña", c.name); }} className={`rounded-full border border-[#2E2820] px-3 py-1 text-[11.5px] text-[#F5F1E6] ${FOCUS}`}>
                  Duplicar
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view === "promociones") {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">04 · Comercial · Reutilización Flujo Productivo</p>
          <h1 className={SERIF_H1}>Promociones y Cupones</h1>
        </div>
        <div className={`${EDITORIAL_CARD} grid gap-2.5 sm:grid-cols-5 text-[12px]`}>
          <input aria-label="Código cupón" placeholder="Código (ej. VERANO15)" value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
          <input type="number" aria-label="Descuento %" value={promoPct} onChange={(e) => setPromoPct(Number(e.target.value) || 10)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
          <select aria-label="Alcance" value={promoScope} onChange={(e) => setPromoScope(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
            <option value="Todos los productos">Todos los productos</option>
            {DEMO_CATALOG_TAXONOMY.departments.map((d) => <option key={d} value={`Depto: ${d}`}>Depto: {d}</option>)}
            {DEMO_CATALOG_TAXONOMY.categories.map((c) => <option key={c} value={`Cat: ${c}`}>Cat: {c}</option>)}
          </select>
          <select aria-label="Campaña asociada" value={promoCampId} onChange={(e) => setPromoCampId(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
            <option value="">Sin campaña</option>
            {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button
            type="button"
            disabled={!promoCode.trim()}
            onClick={() => {
              setPromotions((prev) => [{ code: promoCode.trim(), discountPct: promoPct, uses: 0, maxUses: 100, revenue: 0, segment: promoScope, active: true, linkedCampaignId: promoCampId || undefined }, ...prev]);
              logAudit("Promociones", "Creó cupón", `${promoCode.trim()} (${promoPct}% · ${promoScope})`);
              setPromoCode("");
            }}
            className={`rounded-full bg-[#D4AF37] px-4 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
          >
            + Crear promoción
          </button>
        </div>
        <div className={`${EDITORIAL_CARD} space-y-2.5`}>
          {promotions.map((c) => (
            <div key={c.code} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
              <div>
                <p className="text-[13.5px] font-semibold text-[#D4AF37]">{c.code} · {c.discountPct}% dcto.</p>
                <p className="text-[12px] text-[#B2A996]">Alcance: {c.segment} · {c.uses}/{c.maxUses} usos · Ingreso {formatPrice(c.revenue)}</p>
              </div>
              <button type="button" onClick={() => { setPromotions((prev) => prev.map((x) => (x.code === c.code ? { ...x, active: !x.active } : x))); logAudit("Promociones", "Alternó estado", c.code); }} className={FOCUS}>
                <AdminStatusBadge label={c.active ? "Activa" : "Archivada (con historial)"} tone={c.active ? "success" : "warning"} />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view === "editor_tienda") {
    const approvedReviews = reviews.filter((r) => r.status === "Aprobada");
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">04 · Comercial · Editor Visual de Tienda</p>
            <h1 className={SERIF_H1}>Secciones de Tienda y Landing (Marca Protegida)</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["desktop", "tablet", "mobile"] as const).map((vp) => (
              <button key={vp} type="button" onClick={() => setStoreViewport(vp)} className={`rounded-full px-3 py-1 text-[11.5px] capitalize ${FOCUS} ${storeViewport === vp ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "border border-[#2E2820] text-[#B2A996]"}`}>{vp}</button>
            ))}
            <button type="button" onClick={() => { setStorePublishedAt("Hoy · Publicado en demo"); logAudit("Editor Tienda", "Publicó versión", "Storefront demo actualizado"); }} className={`rounded-full bg-[#D4AF37] px-4 py-1 text-[12px] font-semibold text-[#0B0B0B] ${FOCUS}`}>Publicar en demo</button>
          </div>
        </div>
        <div className="grid gap-5 lg:grid-cols-12">
          <div className={`${EDITORIAL_CARD} lg:col-span-5 space-y-2.5`}>
            {storeBlocks.map((b, i) => (
              <div key={b.id} className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[#D4AF37]">{i + 1}. {b.type}</span>
                  <div className="flex items-center gap-1.5">
                    <button type="button" disabled={i === 0} onClick={() => { const arr = [...storeBlocks]; [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; setStoreBlocks(arr); }} className="rounded border border-[#2E2820] px-1.5 text-[10px] disabled:opacity-30">↑</button>
                    <button type="button" onClick={() => setStoreBlocks((prev) => prev.map((x) => (x.id === b.id ? { ...x, active: !x.active } : x)))} className={FOCUS}><AdminStatusBadge label={b.active ? "Visible" : "Oculto"} tone={b.active ? "success" : "warning"} /></button>
                  </div>
                </div>
                <input aria-label={`Título ${b.type}`} value={b.title} onChange={(e) => setStoreBlocks((prev) => prev.map((x) => (x.id === b.id ? { ...x, title: e.target.value } : x)))} className={`w-full rounded border border-[#2E2820] bg-[#161616] px-2.5 py-1 text-[12px] text-[#FFFFFF] ${FOCUS}`} />
              </div>
            ))}
          </div>
          <div className={`${EDITORIAL_CARD} lg:col-span-7 space-y-3`}>
            <div className="flex justify-between text-[12px] text-[#B2A996]"><span>Vista previa ({storeViewport})</span><span className="text-[#4ADE80]">{storePublishedAt ?? "Borrador en edición"}</span></div>
            <div className={`mx-auto space-y-2 rounded-xl border border-[#A3835B]/45 bg-[#0B0B0B] p-4 ${storeViewport === "mobile" ? "max-w-[260px]" : storeViewport === "tablet" ? "max-w-[440px]" : "w-full"}`}>
              {storeBlocks.filter((b) => b.active).map((b) => (
                <div key={b.id} className="rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-2 text-[12px]">
                  <span className="text-[#D4AF37]">{b.type}:</span> <span className="text-[#F5F1E6]">{b.title}</span>
                  {b.type.includes("Campaña") && campaigns[0] && <span className="block text-[10.5px] text-[#B2A996]">Campaña activa: {campaigns[0].name}</span>}
                  {b.type.includes("Reseñas") && <span className="block text-[10.5px] text-[#4ADE80]">{approvedReviews.length} reseñas aprobadas visibles</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === "clientes_rfm") {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">05 · Clientes y RFM</p>
          <h1 className="text-[1.6rem] font-semibold text-[#FFFFFF]">Clientes, Edición Demo y Market Basket Analysis</h1>
        </div>
        <div className={`${CARD} overflow-x-auto`}>
          <table className="w-full min-w-[640px] text-left text-[12.5px]">
            <thead className="border-b border-[#2E2820] text-[10.5px] uppercase text-[#B2A996]">
              <tr><th className="py-2">Cliente</th><th className="py-2">Email</th><th className="py-2">Pedidos</th><th className="py-2">Gasto</th><th className="py-2">Puntos</th><th className="py-2">Segmento</th><th className="py-2 text-right">Acción</th></tr>
            </thead>
            <tbody className="divide-y divide-[#2E2820]">
              {clients.map((c) => (
                <tr key={c.id}><td className="py-2.5 font-semibold text-[#FFFFFF]">{c.name}</td><td className="text-[#B2A996]">{c.email}</td><td className="pdr-num">{c.orders}</td><td className="pdr-num text-[#D4AF37]">{formatPrice(c.totalSpent)}</td><td className="pdr-num">{c.points} pts</td><td><AdminStatusBadge label={c.segment} tone="gold" /></td><td className="text-right"><button type="button" onClick={() => setEditingClient(c)} className="rounded-full border border-[#2E2820] px-2.5 py-0.5 text-[11px]">Editar</button></td></tr>
              ))}
            </tbody>
          </table>
        </div>
        {editingClient && (
          <div className={`${CARD} flex flex-wrap items-center gap-2`}>
            <input aria-label="Editar nombre cliente" value={editingClient.name} onChange={(e) => setEditingClient({ ...editingClient, name: e.target.value })} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1 text-[12.5px] text-[#FFFFFF] ${FOCUS}`} />
            <input aria-label="Editar teléfono cliente" value={editingClient.phone} onChange={(e) => setEditingClient({ ...editingClient, phone: e.target.value })} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1 text-[12.5px] text-[#FFFFFF] ${FOCUS}`} />
            <button type="button" onClick={() => { setClients((prev) => prev.map((x) => (x.id === editingClient.id ? editingClient : x))); logAudit("Clientes", "Actualizó ficha cliente", editingClient.name); setEditingClient(null); }} className={`rounded-full bg-[#D4AF37] px-4 py-1 text-[12px] font-semibold text-[#0B0B0B] ${FOCUS}`}>Guardar cliente</button>
          </div>
        )}
        <div className={CARD}>
          <p className="text-[13px] font-semibold text-[#FFFFFF]">Market Basket Analysis (N ≥ 20)</p>
          <div className="mt-2 space-y-1.5 text-[12px]">{REYOS2_MBA_RULES.map((r) => <div key={r.pair} className="flex justify-between rounded bg-[#0B0B0B] px-3 py-2"><span>{r.pair} (N={r.sampleSize})</span><span className="text-[#D4AF37]">Soporte {r.support} · Lift {r.lift}</span></div>)}</div>
        </div>
      </div>
    );
  }

  if (view === "fidelizacion") {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">05 · Fidelización · Recompensas y Canjes</p>
          <h1 className="text-[1.6rem] font-semibold text-[#FFFFFF]">Pan de Rey Club ({sysSettings.pointsPerClp} pts/CLP · ${sysSettings.clpPerPoint}/pto)</h1>
        </div>
        <div className={`${CARD} flex flex-wrap gap-2 text-[12px]`}>
          <input aria-label="Nombre recompensa" placeholder="Nueva recompensa (ej. Kuchen personal)" value={newRewardName} onChange={(e) => setNewRewardName(e.target.value)} className={`flex-1 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
          <input type="number" aria-label="Costo en puntos" value={newRewardPts} onChange={(e) => setNewRewardPts(Number(e.target.value) || 100)} className={`w-28 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
          <button type="button" disabled={!newRewardName.trim()} onClick={() => { setRewards((prev) => [{ sku: `REW-${Date.now()}`, product: newRewardName.trim(), pointsCost: newRewardPts, redeemedCount: 0, active: true }, ...prev]); logAudit("Fidelización", "Creó recompensa", `${newRewardName.trim()} (${newRewardPts} pts)`); setNewRewardName(""); }} className={`rounded-full bg-[#D4AF37] px-4 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}>+ Crear recompensa</button>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {rewards.map((rw) => (
            <div key={rw.sku} className={`${CARD} space-y-2`}>
              <p className="text-[14px] font-semibold text-[#FFFFFF]">{rw.product}</p>
              <p className="pdr-num text-[1.3rem] font-semibold text-[#D4AF37]">{rw.pointsCost} pts</p>
              <p className="text-[12px] text-[#B2A996]">{rw.redeemedCount} canjes</p>
              <button
                type="button"
                disabled={(clients[0]?.points ?? 0) < rw.pointsCost}
                onClick={() => {
                  setRewards((prev) => prev.map((x) => (x.sku === rw.sku ? { ...x, redeemedCount: x.redeemedCount + 1 } : x)));
                  setClients((prev) => prev.map((c, idx) => (idx === 0 ? { ...c, points: Math.max(0, c.points - rw.pointsCost) } : c)));
                  logAudit("Fidelización", "Simuló canje", `${clients[0]?.name} canjeó ${rw.product} (-${rw.pointsCost} pts)`);
                }}
                className={`w-full rounded-full border border-[#D4AF37]/50 py-1 text-[11.5px] text-[#D4AF37] disabled:opacity-40 ${FOCUS}`}
              >
                Simular canje ({clients[0]?.name}: {clients[0]?.points} pts)
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view === "resenas") {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">05 · Reseñas</p><h1 className="text-[1.6rem] font-semibold text-[#FFFFFF]">Moderación (Conectada al Editor de Tienda)</h1></div>
          <div className="flex gap-1.5">{(["Todas", "Pendiente", "Aprobada", "Rechazada"] as const).map((f) => <button key={f} type="button" onClick={() => setRevFilter(f)} className={`rounded-full px-3 py-1 text-[11.5px] ${FOCUS} ${revFilter === f ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "border border-[#2E2820] text-[#B2A996]"}`}>{f}</button>)}</div>
        </div>
        <div className={`${CARD} space-y-2.5`}>
          {reviews.filter((r) => revFilter === "Todas" || r.status === revFilter).map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
              <div><p className="text-[13px] font-semibold text-[#FFFFFF]">{r.customer} · {r.product}</p><p className="text-[12px] text-[#B2A996]">{r.text} · {r.modBy}</p></div>
              <div className="flex items-center gap-2">
                <AdminStatusBadge label={r.status} tone={r.status === "Aprobada" ? "success" : r.status === "Pendiente" ? "warning" : "error"} />
                <button type="button" onClick={() => { setReviews((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: "Aprobada", modBy: `${rolePreview} · Ahora` } : x))); logAudit("Reseñas", "Aprobó reseña", r.customer); }} className="rounded-full border border-[#2E2820] px-2.5 py-1 text-[11px] text-[#4ADE80]">Aprobar</button>
                <button type="button" onClick={() => { setReviews((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: "Rechazada", modBy: `${rolePreview} · Ahora` } : x))); logAudit("Reseñas", "Rechazó reseña", r.customer); }} className="rounded-full border border-[#2E2820] px-2.5 py-1 text-[11px] text-[#F87171]">Rechazar</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view === "finanzas" || view === "cierre_diario") {
    const exportCsv = () => {
      const csv = ["ID,Fecha,Sucursal,VentaComercial,CobroSucursal,CobroMP,Reembolsos,Estado", ...closures.map((c) => `${c.id},${c.date},${c.store},${c.commercialSales},${c.collectedStore},${c.collectedMp},${c.refunds},${c.status}`)].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "cierre_diario_panderey_demo.csv";
      a.click();
      URL.revokeObjectURL(url);
      logAudit("Finanzas", "Exportó cierre CSV/Excel", "cierre_diario_panderey_demo.csv");
    };
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">06 · Finanzas y Analítica</p><h1 className="text-[1.6rem] font-semibold text-[#FFFFFF]">Cierre Diario Inmutable, Impresión y Exportación</h1></div>
          <button type="button" onClick={exportCsv} className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-[12px] font-semibold text-[#0B0B0B] ${FOCUS}`}>Descargar Excel/CSV (Demo)</button>
        </div>
        <div className="space-y-3">
          {closures.map((c) => (
            <div key={c.id} className={`${CARD} space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[14px] font-semibold text-[#FFFFFF]">{c.id} · {c.date}</p><p className="text-[12px] text-[#B2A996]">Confirmado por: {c.confirmedBy}</p></div><AdminStatusBadge label={c.status} tone={c.status.startsWith("Confirmado") ? "success" : "warning"} /></div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 text-[12.5px]">
                <div className="rounded-lg bg-[#0B0B0B] p-2.5"><p className="text-[#B2A996]">Venta</p><p className="pdr-num font-semibold">{formatPrice(c.commercialSales)}</p></div>
                <div className="rounded-lg bg-[#0B0B0B] p-2.5"><p className="text-[#B2A996]">Cobro Sucursal</p><p className="pdr-num font-semibold">{formatPrice(c.collectedStore)}</p></div>
                <div className="rounded-lg bg-[#0B0B0B] p-2.5"><p className="text-[#B2A996]">Cobro MP</p><p className="pdr-num font-semibold">{formatPrice(c.collectedMp)}</p></div>
                <div className="rounded-lg bg-[#0B0B0B] p-2.5"><p className="text-[#B2A996]">Reembolsos</p><p className="pdr-num font-semibold text-[#F87171]">{formatPrice(c.refunds)}</p></div>
                <div className="rounded-lg bg-[#0B0B0B] p-2.5"><p className="text-[#B2A996]">Liquidación MP</p><p className="pdr-num font-semibold text-[#D4AF37]">{formatPrice(c.mpSettlementEstimated)}</p></div>
              </div>
              {c.status !== "Confirmado (Inmutable)" ? (
                <button type="button" onClick={() => { setClosures((prev) => prev.map((x) => (x.id === c.id ? { ...x, status: "Confirmado (Inmutable)", confirmedBy: rolePreview } : x))); logAudit("Finanzas", "Confirmó cierre", c.id); }} className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-[12px] font-semibold text-[#0B0B0B] ${FOCUS}`}>Confirmar cierre (Inmutable)</button>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="flex gap-2"><input aria-label="Motivo ajuste" placeholder="Motivo ajuste posterior..." value={adjReason} onChange={(e) => setAdjReason(e.target.value)} className={`flex-1 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1 text-[12px] text-[#FFFFFF] ${FOCUS}`} /><button type="button" disabled={!adjReason.trim()} onClick={() => { setClosures((prev) => prev.map((x) => (x.id === c.id ? { ...x, adjustments: [...x.adjustments, { id: `ADJ-0${x.adjustments.length + 1}`, at: "Ahora", actor: rolePreview, amount: -500, reason: adjReason }] } : x))); logAudit("Finanzas", "Registró ajuste", adjReason); setAdjReason(""); }} className="rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[11.5px] text-[#D4AF37] disabled:opacity-40">Ajuste</button></div>
                  <div className="flex gap-2"><input aria-label="Motivo reapertura" placeholder="Motivo reapertura..." value={reopenReason} onChange={(e) => setReopenReason(e.target.value)} className={`flex-1 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1 text-[12px] text-[#FFFFFF] ${FOCUS}`} /><button type="button" disabled={!reopenReason.trim() || rolePreview !== "Superadmin"} onClick={() => { setClosures((prev) => prev.map((x) => (x.id === c.id ? { ...x, status: "Validación de diferencias", confirmedBy: `Reabierto (${reopenReason})` } : x))); logAudit("Finanzas", "Reabrió cierre", reopenReason); setReopenReason(""); }} className="rounded-full border border-[#F87171]/50 px-3 py-1 text-[11.5px] text-[#F87171] disabled:opacity-40">Reabrir</button></div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view === "sucursales") {
    return (
      <div className="space-y-5">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">07 · Administración · Reutilización Flujo Sucursales</p><h1 className="text-[1.6rem] font-semibold text-[#FFFFFF]">Sucursales, Horarios y Capacidad</h1></div>
        <div className={`${CARD} grid gap-2 sm:grid-cols-3 text-[12px]`}>
          <input aria-label="Nombre sucursal" placeholder="Nueva sucursal..." value={newStoreName} onChange={(e) => setNewStoreName(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
          <input aria-label="Dirección sucursal" placeholder="Dirección..." value={newStoreAddr} onChange={(e) => setNewStoreAddr(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
          <button type="button" disabled={!newStoreName.trim()} onClick={() => { setStores((prev) => [...prev, { id: `st-${Date.now()}`, name: newStoreName.trim(), address: newStoreAddr.trim() || "Santiago", phone: "+56 9 0000 0000", hours: "Lun–Sáb 09:00–19:00", minOrder: 0, maxPerSlot: 20, active: true }]); logAudit("Sucursales", "Creó sucursal", newStoreName.trim()); setNewStoreName(""); setNewStoreAddr(""); }} className="rounded-full bg-[#D4AF37] px-4 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40">+ Crear sucursal</button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {stores.map((st) => (
            <div key={st.id} className={`${CARD} space-y-2`}>
              <div className="flex items-center justify-between"><h2 className="text-[15px] font-semibold text-[#FFFFFF]">{st.name}</h2><button type="button" onClick={() => { setStores((prev) => prev.map((x) => (x.id === st.id ? { ...x, active: !x.active } : x))); logAudit("Sucursales", "Cambió estado", st.name); }}><AdminStatusBadge label={st.active ? "Operativa" : "Inactiva"} tone={st.active ? "success" : "warning"} /></button></div>
              <p className="text-[12.5px] text-[#F5F1E6]">{st.address} · {st.phone}</p>
              <p className="text-[11.5px] text-[#B2A996]">{st.hours} · Máx/bloque: {st.maxPerSlot}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view === "usuarios") {
    const canManageUsers = rolePreview === "Superadmin";
    if (!canManageUsers) {
      return (
        <div className="space-y-4">
          <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">07 · Administración · Usuarios y Roles</p><h1 className="text-[1.6rem] font-semibold text-[#FFFFFF]">Acceso Restringido por RBAC</h1></div>
          <div role="alert" className="rounded-xl border border-[#EF4444]/45 bg-[#EF4444]/10 p-5 text-[13px] text-[#F87171]">
            <strong>Permiso denegado en capa de datos (403):</strong> El rol <strong>{rolePreview}</strong> no puede administrar Usuarios ni asignar roles protegidos (Superadmin / Gerente).
          </div>
        </div>
      );
    }
    return (
      <div className="space-y-5">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">07 · Administración · Usuarios y Roles</p><h1 className="text-[1.6rem] font-semibold text-[#FFFFFF]">Gestión de Usuarios Demo y Restricciones Jerárquicas</h1></div>
        <div className={`${CARD} grid gap-2 sm:grid-cols-4 text-[12px]`}>
          <input aria-label="Nombre usuario" placeholder="Nombre completo" value={newUserName} onChange={(e) => setNewUserName(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
          <input aria-label="Email usuario" placeholder="correo@panderey.cl" value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
          <select aria-label="Rol usuario" value={newUserRole} onChange={(e) => setNewUserRole(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}>
            <option value="Operaciones">Operaciones</option>
            <option value="Marketing">Marketing</option>
            <option value="Gerente">Gerente</option>
            <option value="Superadmin">Superadmin</option>
          </select>
          <button type="button" disabled={!newUserName.trim() || !newUserEmail.trim()} onClick={() => { const check = validateUserRoleAssignment(rolePreview as ReyosRole, newUserRole); if (!check.ok) { logAudit("Usuarios", "Bloqueo RBAC", check.error ?? "Denegado"); return; } setStaffUsers((prev) => [...prev, { name: newUserName.trim(), email: newUserEmail.trim(), role: newUserRole, store: "San Diego 699", active: true }]); logAudit("Usuarios", "Creó usuario", `${newUserName.trim()} (${newUserRole})`); setNewUserName(""); setNewUserEmail(""); }} className="rounded-full bg-[#D4AF37] px-4 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40">+ Crear usuario</button>
        </div>
        <div className={`${CARD} space-y-2`}>
          {staffUsers.map((u) => (
            <div key={u.email} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3">
              <div><p className="text-[13px] font-semibold text-[#FFFFFF]">{u.name} · {u.role}</p><p className="text-[11.5px] text-[#B2A996]">{u.email} · {u.store}</p></div>
              <button type="button" onClick={() => { setStaffUsers((prev) => prev.map((x) => (x.email === u.email ? { ...x, active: !x.active } : x))); logAudit("Usuarios", "Alternó estado", u.email); }}><AdminStatusBadge label={u.active ? "Activo" : "Inactivo"} tone={u.active ? "success" : "warning"} /></button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">07 · Administración · Configuración Reutilizada y Auditoría</p><h1 className="text-[1.6rem] font-semibold text-[#FFFFFF]">Parámetros del Sistema y Auditoría en Vivo</h1></div>
      <div className="grid gap-5 lg:grid-cols-12">
        <div className={`${CARD} lg:col-span-6 space-y-3`}>
          <h2 className="text-[14px] font-semibold text-[#FFFFFF]">Reglas SLA, Puntos y Módulos (afectan al Mockup)</h2>
          <div className="grid grid-cols-2 gap-2 text-[12px]">
            <div><label className="text-[#B2A996]">SLA Preparación (min)</label><input type="number" value={sysSettings.orderPrepSlaMinutes} onChange={(e) => { const v = Number(e.target.value) || 30; setSysSettings({ ...sysSettings, orderPrepSlaMinutes: v }); logAudit("Configuración", "Actualizó SLA prep.", `${v} min`); }} className={`mt-1 w-full rounded border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1 text-[#FFFFFF] ${FOCUS}`} /></div>
            <div><label className="text-[#B2A996]">Valor punto (CLP)</label><input type="number" value={sysSettings.clpPerPoint} onChange={(e) => { const v = Number(e.target.value) || 10; setSysSettings({ ...sysSettings, clpPerPoint: v }); logAudit("Configuración", "Actualizó valor punto", `$${v}`); }} className={`mt-1 w-full rounded border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1 text-[#FFFFFF] ${FOCUS}`} /></div>
          </div>
          {sysModules.map((m) => (
            <div key={m.key} className="flex items-center justify-between rounded bg-[#0B0B0B] px-3 py-2 text-[12.5px]"><span>{m.label}</span><button type="button" onClick={() => { setSysModules((prev) => prev.map((x) => (x.key === m.key ? { ...x, enabled: !x.enabled } : x))); logAudit("Configuración", "Cambió módulo", m.label); }}><AdminStatusBadge label={m.enabled ? "Activo" : "Apagado"} tone={m.enabled ? "success" : "warning"} /></button></div>
          ))}
        </div>
        <div className={`${CARD} lg:col-span-6 space-y-3`}>
          {canReadAudit(rolePreview as ReyosRole) ? (
            <>
              <div className="flex items-center justify-between"><h2 className="text-[14px] font-semibold text-[#FFFFFF]">Auditoría en vivo ({auditLog.length})</h2><select aria-label="Filtrar auditoría" value={auditFilter} onChange={(e) => setAuditFilter(e.target.value)} className="rounded border border-[#2E2820] bg-[#0B0B0B] px-2 py-1 text-[11px]"><option value="Todos">Todos</option><option value="Catálogo">Catálogo</option><option value="Pedidos">Pedidos</option><option value="Campañas">Campañas</option><option value="Promociones">Promociones</option><option value="Finanzas">Finanzas</option><option value="Configuración">Configuración</option></select></div>
              <div className="max-h-72 space-y-2 overflow-y-auto text-[12px]">
                {auditLog.filter((a) => auditFilter === "Todos" || a.module === auditFilter).map((a) => (
                  <div key={a.id} className="rounded border border-[#2E2820] bg-[#0B0B0B] p-2.5"><p className="font-semibold text-[#FFFFFF]">{a.action} · <span className="text-[#D4AF37]">{a.module}</span></p><p className="text-[#B2A996]">{a.at} · {a.user} · {a.detail}</p></div>
                ))}
              </div>
            </>
          ) : (
            <div role="alert" className="rounded-xl border border-[#EF4444]/45 bg-[#EF4444]/10 p-4 text-[12.5px] text-[#F87171]">
              <strong>Auditoría bloqueada por RBAC:</strong> El rol <strong>{rolePreview}</strong> no tiene autorización para consultar registros de Auditoría.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
