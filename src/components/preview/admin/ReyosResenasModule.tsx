"use client";

import { useMemo, useState } from "react";
import { AdminStatusBadge, type SemanticTone } from "@/components/preview/admin/AdminStatusBadge";
import type { DemoReview } from "@/components/preview/admin/Reyos2SecondaryModules";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";
const CARD = "rounded-xl border border-[#2E2820] bg-[#161616]";

type RevTab = "moderacion" | "analitica";

function revTone(status: DemoReview["status"]): SemanticTone {
  if (status === "Aprobada") return "success";
  if (status === "Pendiente") return "warning";
  return "error";
}

function starsString(rating = 5): string {
  const clamped = Math.max(1, Math.min(5, Math.round(rating)));
  return "★".repeat(clamped) + "☆".repeat(5 - clamped);
}

const REPLY_TEMPLATES = [
  { label: "Agradecimiento 5★", text: "¡Muchas gracias por tu reseña! Qué alegría que hayas disfrutado nuestro horneado artesanal." },
  { label: "Seguimiento / Disculpa", text: "Gracias por contarnos tu experiencia. Ya lo revisamos con nuestro equipo de obrador para mejorar cada detalle." },
];

export function ReyosResenasModule({
  reviews,
  setReviews,
  rolePreview,
  canEdit,
  logAudit,
}: {
  reviews: DemoReview[];
  setReviews: React.Dispatch<React.SetStateAction<DemoReview[]>>;
  rolePreview: string;
  canEdit: boolean;
  logAudit: (module: string, action: string, prev: string, next: string, reason?: string) => void;
}) {
  const [tab, setTab] = useState<RevTab>("moderacion");

  // Filtros
  const [searchQ, setSearchQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"Todas" | "Pendiente" | "Aprobada" | "Rechazada">("Todas");
  const [ratingFilter, setRatingFilter] = useState<"Todas" | "5" | "4" | "criticas">("Todas");

  // Modal Responder
  const [replyTarget, setReplyTarget] = useState<DemoReview | null>(null);
  const [replyDraft, setReplyDraft] = useState("");

  // Modal Rechazar con motivo
  const [rejectTarget, setRejectTarget] = useState<DemoReview | null>(null);
  const [rejectReason, setRejectReason] = useState("Contenido fuera de política");

  const analytics = useMemo(() => {
    const pendingCount = reviews.filter((r) => r.status === "Pendiente").length;
    const approved = reviews.filter((r) => r.status === "Aprobada");
    const avgRating =
      approved.length > 0
        ? (approved.reduce((s, r) => s + (r.rating ?? 5), 0) / approved.length).toFixed(1)
        : "0.0";
    const eligibleForReply = reviews.filter((r) => r.status !== "Rechazada");
    const repliedCount = eligibleForReply.filter((r) => !!r.replyText?.trim()).length;
    const replyRate = eligibleForReply.length > 0 ? Math.round((repliedCount / eligibleForReply.length) * 100) : 0;
    const featuredList = approved.filter((r) => !!r.featuredInStore);

    const distribution = [5, 4, 3, 2, 1].map((stars) => {
      const count = reviews.filter((r) => (r.rating ?? 5) === stars).length;
      const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
      return { stars, count, pct };
    });

    const prodMap = new Map<string, { name: string; count: number; sumRating: number; lowCount: number }>();
    for (const r of reviews) {
      if (r.status === "Rechazada") continue;
      const rt = r.rating ?? 5;
      const cur = prodMap.get(r.product) ?? { name: r.product, count: 0, sumRating: 0, lowCount: 0 };
      cur.count += 1;
      cur.sumRating += rt;
      if (rt <= 3) cur.lowCount += 1;
      prodMap.set(r.product, cur);
    }
    const productRatings = [...prodMap.values()]
      .map((p) => ({
        ...p,
        avg: p.count > 0 ? Number((p.sumRating / p.count).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.avg - a.avg);

    const criticalReviews = reviews.filter((r) => (r.rating ?? 5) <= 3 && r.status !== "Rechazada");

    return {
      pendingCount,
      approvedCount: approved.length,
      avgRating,
      replyRate,
      repliedCount,
      featuredList,
      distribution,
      productRatings,
      criticalReviews,
    };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      const rt = r.rating ?? 5;
      if (statusFilter !== "Todas" && r.status !== statusFilter) return false;
      if (ratingFilter === "5" && rt !== 5) return false;
      if (ratingFilter === "4" && rt !== 4) return false;
      if (ratingFilter === "criticas" && rt > 3) return false;
      if (searchQ.trim()) {
        const q = searchQ.toLowerCase();
        return (
          r.customer.toLowerCase().includes(q) ||
          r.product.toLowerCase().includes(q) ||
          r.text.toLowerCase().includes(q) ||
          (r.orderNumber ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [reviews, statusFilter, ratingFilter, searchQ]);

  const handleApprove = (r: DemoReview) => {
    setReviews((prev) =>
      prev.map((x) => (x.id === r.id ? { ...x, status: "Aprobada", modBy: `${rolePreview} · Ahora` } : x))
    );
    logAudit("Reseñas", "Aprobó reseña", `${r.customer} (${r.product})`, "Aprobada");
  };

  const handleConfirmReject = () => {
    if (!rejectTarget) return;
    setReviews((prev) =>
      prev.map((x) =>
        x.id === rejectTarget.id
          ? { ...x, status: "Rechazada", featuredInStore: false, rejectReason: rejectReason.trim(), modBy: `${rolePreview} · Ahora` }
          : x
      )
    );
    logAudit("Reseñas", "Rechazó reseña", `${rejectTarget.customer} (${rejectTarget.product})`, "Rechazada", rejectReason.trim());
    setRejectTarget(null);
  };

  const handleToggleFeature = (r: DemoReview) => {
    if (r.status !== "Aprobada") return;
    const nextFeatured = !r.featuredInStore;
    setReviews((prev) => prev.map((x) => (x.id === r.id ? { ...x, featuredInStore: nextFeatured } : x)));
    logAudit("Reseñas", nextFeatured ? "Destacó en tienda" : "Quitó destaque", r.customer, nextFeatured ? "Visible en Web Studio" : "Solo ficha producto");
  };

  const handleSaveReply = () => {
    if (!replyTarget || !replyDraft.trim()) return;
    setReviews((prev) =>
      prev.map((x) => (x.id === replyTarget.id ? { ...x, replyText: replyDraft.trim(), repliedAt: "Ahora" } : x))
    );
    logAudit("Reseñas", "Respondió reseña", replyTarget.customer, replyDraft.trim().slice(0, 60));
    setReplyTarget(null);
    setReplyDraft("");
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">05 · Clientes y Fidelización · Prueba Social</p>
          <h1 className="font-[family-name:var(--font-instrument-serif)] text-3xl text-[#F5F1E6]">Reseñas de Clientes</h1>
          <p className="text-xs text-[#A8A29E]">Solo clientes con pedido entregado pueden reseñar. Nada se publica en tienda sin moderación.</p>
        </div>
        {analytics.pendingCount > 0 && (
          <button
            type="button"
            onClick={() => {
              setTab("moderacion");
              setStatusFilter("Pendiente");
            }}
            className={`rounded-full border border-amber-500/50 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300 ${FOCUS}`}
          >
            {analytics.pendingCount} pendientes de moderar →
          </button>
        )}
      </div>

      {/* 2 Pestañas */}
      <div className="flex flex-wrap gap-2 border-b border-[#2E2820] pb-2 text-xs">
        {(
          [
            { id: "moderacion", label: `Moderación y Gestión (${reviews.length})` },
            { id: "analitica", label: "Analítica de Calidad y Prueba Social" },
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

      {/* PESTAÑA 1: MODERACIÓN Y GESTIÓN */}
      {tab === "moderacion" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 text-xs">
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Pendientes de moderar</p>
              <p className="mt-1 text-xl font-semibold text-amber-300 tabular-nums">{analytics.pendingCount}</p>
              <p className="text-[10px] text-[#A8A29E]">Requieren aprobación</p>
            </div>
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Rating promedio tienda</p>
              <p className="mt-1 text-xl font-semibold text-[#D4AF37] tabular-nums">{analytics.avgRating} ★</p>
              <p className="text-[10px] text-[#A8A29E]">{analytics.approvedCount} reseñas publicadas</p>
            </div>
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Tasa de respuesta</p>
              <p className="mt-1 text-xl font-semibold text-[#4ADE80] tabular-nums">{analytics.replyRate}%</p>
              <p className="text-[10px] text-[#A8A29E]">{analytics.repliedCount} respondidas por la marca</p>
            </div>
            <div className={`${CARD} p-4`}>
              <p className="text-[10px] uppercase text-[#A8A29E]">Destacadas en Web Studio</p>
              <p className="mt-1 text-xl font-semibold text-[#FFFFFF] tabular-nums">{analytics.featuredList.length}</p>
              <p className="text-[10px] text-[#A8A29E]">Visibles en landing principal</p>
            </div>
          </div>

          {/* Barra de filtros */}
          <div className={`${CARD} flex flex-wrap gap-2 p-3 text-xs`}>
            <input
              aria-label="Buscar reseña"
              placeholder="Buscar por cliente, producto, pedido o texto..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              className={`min-w-[200px] flex-1 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`}
            />
            <select
              aria-label="Filtrar estado reseña"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "Todas" | "Pendiente" | "Aprobada" | "Rechazada")}
              className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}
            >
              <option value="Todas">Estado: Todas</option>
              <option value="Pendiente">Pendiente</option>
              <option value="Aprobada">Aprobada</option>
              <option value="Rechazada">Rechazada</option>
            </select>
            <select
              aria-label="Filtrar estrellas"
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value as "Todas" | "5" | "4" | "criticas")}
              className={`rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF] ${FOCUS}`}
            >
              <option value="Todas">Estrellas: Todas</option>
              <option value="5">5 estrellas (★★★★★)</option>
              <option value="4">4 estrellas (★★★★☆)</option>
              <option value="criticas">Críticas (≤ 3★)</option>
            </select>
          </div>

          {/* Lista de Reseñas */}
          <div className="space-y-2.5 text-xs">
            {filteredReviews.map((r) => (
              <div key={r.id} className={`${CARD} p-4 space-y-2.5`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#FFFFFF]">{r.customer}</span>
                      <span className="text-sm tracking-wide text-[#D4AF37]">{starsString(r.rating ?? 5)}</span>
                      <AdminStatusBadge label={r.status} tone={revTone(r.status)} />
                      {r.verifiedPurchase !== false && (
                        <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-[#4ADE80]">
                          Compra verificada {r.orderNumber ? `· ${r.orderNumber}` : ""}
                        </span>
                      )}
                      {r.featuredInStore && (
                        <span className="rounded border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-2 py-0.5 text-[10px] font-semibold text-[#D4AF37]">
                          ★ Destacada en Tienda
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#A8A29E]">
                      Producto: <strong className="text-[#F5F1E6]">{r.product}</strong> · {r.createdAt ?? "Reciente"} · Moderación: {r.modBy}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {r.status !== "Aprobada" && (
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => handleApprove(r)}
                        className={`rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-[#4ADE80] disabled:opacity-40 ${FOCUS}`}
                      >
                        Aprobar
                      </button>
                    )}
                    {r.status !== "Rechazada" && (
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => {
                          setRejectTarget(r);
                          setRejectReason("Comentario fuera de política");
                        }}
                        className={`rounded-full border border-rose-500/40 px-3 py-1 text-[11px] text-rose-300 disabled:opacity-40 ${FOCUS}`}
                      >
                        Rechazar
                      </button>
                    )}
                    {r.status === "Aprobada" && (
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => handleToggleFeature(r)}
                        className={`rounded-full border px-3 py-1 text-[11px] disabled:opacity-40 ${FOCUS} ${
                          r.featuredInStore ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]" : "border-[#2E2820] text-[#F5F1E6]"
                        }`}
                      >
                        {r.featuredInStore ? "Quitar destaque" : "Destacar en tienda"}
                      </button>
                    )}
                    {r.status !== "Rechazada" && (
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => {
                          setReplyTarget(r);
                          setReplyDraft(r.replyText ?? "");
                        }}
                        className={`rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[11px] text-[#D4AF37] disabled:opacity-40 ${FOCUS}`}
                      >
                        {r.replyText ? "Editar respuesta" : "Responder"}
                      </button>
                    )}
                  </div>
                </div>

                <p className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3 text-[#F5F1E6]">“{r.text}”</p>

                {r.replyText && (
                  <div className="ml-4 rounded-lg border-l-2 border-[#D4AF37] bg-[#1D1A14] px-3 py-2">
                    <p className="text-[10.5px] font-semibold text-[#D4AF37]">Respuesta oficial Pan de Rey · {r.repliedAt ?? "Reciente"}</p>
                    <p className="text-[#F5F1E6]">{r.replyText}</p>
                  </div>
                )}
                {r.status === "Rechazada" && r.rejectReason && (
                  <p className="text-[11px] text-rose-300">Motivo de rechazo: {r.rejectReason}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PESTAÑA 2: ANALÍTICA DE CALIDAD Y PRUEBA SOCIAL */}
      {tab === "analitica" && (
        <div className="space-y-5 text-xs">
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Distribución de Calificaciones */}
            <div className={`${CARD} min-w-0 p-4 lg:col-span-5 space-y-3`}>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">Distribución de Calificaciones</p>
              <div className="space-y-2">
                {analytics.distribution.map((d) => (
                  <div key={d.stars} className="flex items-center gap-2">
                    <span className="w-10 font-semibold text-[#D4AF37]">{d.stars} ★</span>
                    <div className="h-2 flex-1 rounded-full bg-[#0B0B0B] overflow-hidden">
                      <div className={`h-full ${d.stars >= 4 ? "bg-[#4ADE80]" : d.stars === 3 ? "bg-amber-400" : "bg-rose-400"}`} style={{ width: `${d.pct}%` }} />
                    </div>
                    <span className="w-16 text-right tabular-nums text-[#F5F1E6]">{d.count} ({d.pct}%)</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Calidad por Producto */}
            <div className={`${CARD} min-w-0 p-4 lg:col-span-7 space-y-3`}>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">Calidad Percibida por Producto</p>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
                    <tr>
                      <th className="py-2">Producto</th>
                      <th className="py-2">Reseñas</th>
                      <th className="py-2">Promedio</th>
                      <th className="py-2 text-right">Alerta calidad</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2E2820]">
                    {analytics.productRatings.map((pr) => (
                      <tr key={pr.name}>
                        <td className="py-2 font-semibold text-[#FFFFFF]">{pr.name}</td>
                        <td className="py-2 tabular-nums">{pr.count}</td>
                        <td className="py-2 font-semibold text-[#D4AF37] tabular-nums">{pr.avg} ★</td>
                        <td className="py-2 text-right">
                          <AdminStatusBadge label={pr.lowCount > 0 ? `${pr.lowCount} crítica(s)` : "Óptimo"} tone={pr.lowCount > 0 ? "warning" : "success"} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Vista Previa de Prueba Social en Tienda (Web Studio) */}
          <div className={`${CARD} p-4 space-y-3`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">Vista Previa en Tienda (Destacadas para Web Studio)</p>
                <p className="text-[#A8A29E]">Estas {analytics.featuredList.length} reseñas aprobadas se muestran en el bloque de testimonios de la tienda.</p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {analytics.featuredList.map((f) => (
                <div key={f.id} className="rounded-xl border border-[#D4AF37]/35 bg-[#0B0B0B] p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[#D4AF37]">{starsString(f.rating ?? 5)}</span>
                    <span className="text-[10px] text-[#4ADE80]">Compra verificada</span>
                  </div>
                  <p className="text-[#F5F1E6]">“{f.text}”</p>
                  <p className="text-[11px] text-[#A8A29E]">— <strong className="text-[#FFFFFF]">{f.customer}</strong> · {f.product}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL RESPONDER RESEÑA */}
      {replyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Responder reseña">
          <div className={`${CARD} w-full max-w-md space-y-3 p-5 text-xs`}>
            <h2 className="text-base font-semibold text-[#FFFFFF]">Responder a {replyTarget.customer}</h2>
            <p className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2.5 text-[#B2A996]">“{replyTarget.text}”</p>
            <div className="flex flex-wrap gap-1.5">
              {REPLY_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => setReplyDraft(tpl.text)}
                  className="rounded-full border border-[#D4AF37]/40 px-2.5 py-1 text-[10.5px] text-[#D4AF37] hover:bg-[#D4AF37]/10"
                >
                  Usar: {tpl.label}
                </button>
              ))}
            </div>
            <textarea
              aria-label="Texto respuesta reseña"
              rows={3}
              placeholder="Escribe la respuesta pública de Pan de Rey..."
              value={replyDraft}
              onChange={(e) => setReplyDraft(e.target.value)}
              className={`w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2.5 text-[#FFFFFF] ${FOCUS}`}
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReplyTarget(null)} className={`rounded-full border border-[#2E2820] px-4 py-1 text-[#F5F1E6] ${FOCUS}`}>Cancelar</button>
              <button type="button" disabled={!replyDraft.trim()} onClick={handleSaveReply} className={`rounded-full bg-[#D4AF37] px-4 py-1 font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}>
                Publicar respuesta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL RECHAZAR CON MOTIVO */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Rechazar reseña">
          <div className={`${CARD} w-full max-w-md space-y-3 p-5 text-xs`}>
            <h2 className="text-base font-semibold text-[#FFFFFF]">Rechazar reseña de {rejectTarget.customer}</h2>
            <input aria-label="Motivo rechazo" placeholder="Motivo obligatorio..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className={`w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejectTarget(null)} className={`rounded-full border border-[#2E2820] px-4 py-1 text-[#F5F1E6] ${FOCUS}`}>Cancelar</button>
              <button type="button" disabled={!rejectReason.trim()} onClick={handleConfirmReject} className={`rounded-full bg-rose-500 px-4 py-1 font-semibold text-[#FFFFFF] disabled:opacity-40 ${FOCUS}`}>
                Confirmar rechazo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
