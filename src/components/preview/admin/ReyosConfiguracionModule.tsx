"use client";

import { useMemo, useState } from "react";
import { AdminStatusBadge } from "@/components/preview/admin/AdminStatusBadge";
import type { DemoAuditEntry, DemoStaffUser } from "@/components/preview/admin/Reyos2SecondaryModules";
import { ReyosUsuariosRolesModule } from "@/components/preview/admin/ReyosUsuariosRolesModule";
import {
  canReadAudit,
  type CustomRoleDef,
  type ReyosRole,
} from "@/lib/preview/reyos-rbac";
import type { ReyosUnifiedState } from "@/lib/preview/reyos-store";

const CARD = "rounded-2xl border border-[#2E2820] bg-[#161616] p-5";
const INPUT =
  "w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-xs text-[#FFFFFF] outline-none focus:border-[#D4AF37]";
const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";

const PUBLISHED_MODULES: Record<string, { label: string; description: string }> = {
  inventory: {
    label: "Inventario por stock",
    description:
      "Control de lotes y stock con descuento FIFO. Apagado, los productos solo se marcan Disponible o No disponible.",
  },
  delivery: {
    label: "Delivery",
    description:
      "Despacho a domicilio, repartidores y portal de delivery. Apagado, la tienda solo ofrece retiro en tienda.",
  },
  invoicing: {
    label: "Boletas desde la plataforma",
    description:
      "Emisión de documentos tributarios desde el sistema. Apagado, la boleta se emite en Defontana y al entregar se registra su número.",
  },
  bank_transfer: {
    label: "Pago por transferencia",
    description:
      "Pago por transferencia coordinado por WhatsApp con confirmación manual. Apagado, solo se paga por Mercado Pago.",
  },
};

const DEFAULT_REFUND_TEXT =
  "7. Devoluciones y reprogramaciones: Las solicitudes deben realizarse dentro de {dias_solicitud} días hábiles ({plazos}). Reembolsos débito en hasta {dias_debito} días hábiles y resolución máxima en {dias_maximo} días calendario.";

const DEFAULT_STAGE_SLAS: { key: string; label: string; value: number; unit: "min" | "hrs" }[] = [
  { key: "verificacion", label: "Confirmación de pago / Verificación", value: 15, unit: "min" },
  { key: "preparacion", label: "Pendiente → En preparación", value: 35, unit: "min" },
  { key: "listo", label: "En preparación → Listo para retirar", value: 45, unit: "min" },
  { key: "retiro", label: "Listo para retirar → Entregado", value: 2, unit: "hrs" },
];

const DEFAULT_PRINT_PROFILES: { moduleKey: string; label: string; paperWidth: "80mm" | "58mm"; defaultCopies: number }[] = [
  { moduleKey: "comandas", label: "Comanda de Cocina / Mesón", paperWidth: "80mm", defaultCopies: 1 },
  { moduleKey: "finanzas", label: "Ticket Cierre Diario (Finanzas)", paperWidth: "80mm", defaultCopies: 1 },
  { moduleKey: "retiros", label: "Comprobante de Retiro / Entrega", paperWidth: "80mm", defaultCopies: 1 },
];

type AuditType = "Todos" | "Creación" | "Edición" | "Estado" | "Impresión / Exportación" | "Bloqueo RBAC";

function inferAuditType(action: string): Exclude<AuditType, "Todos"> {
  const a = action.toLowerCase();
  if (a.includes("creó") || a.includes("creación") || a.includes("registró") || a.includes("agregó")) return "Creación";
  if (a.includes("bloque") || a.includes("rbac") || a.includes("deneg")) return "Bloqueo RBAC";
  if (a.includes("imprim") || a.includes("export") || a.includes("comanda") || a.includes("cierre")) return "Impresión / Exportación";
  if (a.includes("activ") || a.includes("ocult") || a.includes("estado") || a.includes("cerr") || a.includes("paus") || a.includes("aprob")) return "Estado";
  return "Edición";
}

export function ReyosConfiguracionModule({
  mode,
  rolePreview,
  staffUsers,
  setStaffUsers,
  customRoles,
  setCustomRoles,
  sysModules,
  setSysModules,
  sysSettings,
  setSysSettings,
  auditLog,
  logAudit,
  onGoSucursales,
  onPersistRole,
  onPersistModule,
  onPersistSettings,
}: {
  mode: "configuracion" | "usuarios_roles" | "auditoria";
  rolePreview: ReyosRole;
  staffUsers: DemoStaffUser[];
  setStaffUsers: React.Dispatch<React.SetStateAction<DemoStaffUser[]>>;
  customRoles: CustomRoleDef[];
  setCustomRoles: React.Dispatch<React.SetStateAction<CustomRoleDef[]>>;
  sysModules: { key: string; label: string; enabled: boolean }[];
  setSysModules: React.Dispatch<React.SetStateAction<{ key: string; label: string; enabled: boolean }[]>>;
  sysSettings: ReyosUnifiedState["sysSettings"];
  setSysSettings: (updater: (prev: ReyosUnifiedState["sysSettings"]) => ReyosUnifiedState["sysSettings"]) => void;
  auditLog: DemoAuditEntry[];
  logAudit: (module: string, action: string, prev: string, next: string, reason?: string) => void;
  onGoSucursales?: () => void;
  onPersistRole?: (payload: { id?: string; name: string; description: string; permissions: Record<string, { view: boolean; edit: boolean }> }) => void;
  onPersistModule?: (moduleKey: string, enabled: boolean) => void;
  onPersistSettings?: (settings: ReyosUnifiedState["sysSettings"]) => void;
}) {
  const canSeeUsersAndRoles = rolePreview === "Superadmin" || rolePreview === "Gerente";
  const canAudit = canReadAudit(rolePreview);

  const [feedback, setFeedback] = useState<string | null>(null);

  // Confirmar apagado de módulo
  const [confirmToggle, setConfirmToggle] = useState<{ key: string; label: string } | null>(null);

  // Auditoría
  const [auditSearch, setAuditSearch] = useState("");
  const [auditModFilter, setAuditModFilter] = useState<string>("Todos");
  const [auditTypeFilter, setAuditTypeFilter] = useState<AuditType>("Todos");

  const resolvedTcPreview = useMemo(() => {
    const plazos = `${sysSettings.returnRequestDays} / ${sysSettings.debitRefundDays} / ${sysSettings.maxResolutionDays} días`;
    return sysSettings.termsSection7
      .replaceAll("{plazos}", plazos)
      .replaceAll("{dias_solicitud}", String(sysSettings.returnRequestDays))
      .replaceAll("{dias_debito}", String(sysSettings.debitRefundDays))
      .replaceAll("{dias_maximo}", String(sysSettings.maxResolutionDays));
  }, [sysSettings]);

  const auditModules = useMemo(() => {
    const set = new Set<string>(["Todos"]);
    auditLog.forEach((a) => set.add(a.module));
    return Array.from(set);
  }, [auditLog]);

  const filteredAudit = useMemo(() => {
    return auditLog.filter((a) => {
      if (auditModFilter !== "Todos" && a.module !== auditModFilter) return false;
      const t = inferAuditType(a.action);
      if (auditTypeFilter !== "Todos" && t !== auditTypeFilter) return false;
      if (auditSearch.trim()) {
        const q = auditSearch.toLowerCase();
        return (
          a.user.toLowerCase().includes(q) ||
          a.module.toLowerCase().includes(q) ||
          a.action.toLowerCase().includes(q) ||
          a.detail.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLog, auditModFilter, auditTypeFilter, auditSearch]);

  const auditSummary = useMemo(() => {
    const counts = { Creación: 0, Edición: 0, Estado: 0, "Bloqueo RBAC": 0 };
    auditLog.forEach((a) => {
      const t = inferAuditType(a.action);
      if (t in counts) counts[t as keyof typeof counts] += 1;
    });
    return counts;
  }, [auditLog]);

  const handleToggleModule = (m: { key: string; label: string; enabled: boolean }) => {
    if (!canSeeUsersAndRoles) return;
    if (m.enabled) {
      setConfirmToggle({ key: m.key, label: PUBLISHED_MODULES[m.key]?.label ?? m.label });
      return;
    }
    setSysModules((prev) => prev.map((x) => (x.key === m.key ? { ...x, enabled: true } : x)));
    onPersistModule?.(m.key, true);
    logAudit("Configuración", "Activó módulo", PUBLISHED_MODULES[m.key]?.label ?? m.label, "Visible en menú lateral");
  };

  /* ════════════════════════════════════════════════════════════════════════
     1. MÓDULO APARTE: USUARIOS Y ROLES
     ════════════════════════════════════════════════════════════════════════ */
  if (mode === "usuarios_roles") {
    return (
      <ReyosUsuariosRolesModule
        rolePreview={rolePreview}
        staffUsers={staffUsers}
        setStaffUsers={setStaffUsers}
        customRoles={customRoles}
        setCustomRoles={setCustomRoles}
        logAudit={logAudit}
        onPersistRole={onPersistRole}
      />
    );
  }

  /* ════════════════════════════════════════════════════════════════════════
     2. MÓDULO APARTE: AUDITORÍA (ESTILO PUBLICADO + FILTROS MÓDULO Y TIPO)
     ════════════════════════════════════════════════════════════════════════ */
  if (mode === "auditoria") {
    if (!canAudit) {
      return (
        <div role="alert" className="rounded-xl border border-[#EF4444]/45 bg-[#EF4444]/10 p-5 text-[13px] text-[#F87171]">
          <strong>Acceso bloqueado por RBAC (403):</strong> El rol <strong>{rolePreview}</strong> no tiene acceso a <strong>Auditoría</strong>.
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">07 · Configuración</p>
          <h1 className="mt-1 text-2xl font-bold text-[#FFFFFF]">Auditoría</h1>
          <p className="mt-1 text-xs text-[#A8A29E]">
            Quién hizo qué en los cambios sensibles del sistema — módulo, tipo de acción, fecha y vigencia efectiva.
          </p>
        </div>

        {/* Resumen superior como en /admin/auditoria */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(["Creación", "Edición", "Estado", "Bloqueo RBAC"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setAuditTypeFilter((prev) => (prev === t ? "Todos" : t))}
              className={`rounded-xl border p-4 text-left transition ${
                auditTypeFilter === t ? "border-[#D4AF37] bg-[#1C1915]" : "border-[#2E2820] bg-[#161616] hover:border-[#A3835B]"
              }`}
            >
              <p className="text-[11px] uppercase tracking-wide text-[#B2A996]">{t}</p>
              <p className="mt-1.5 text-2xl font-bold text-[#FFFFFF]">{auditSummary[t]}</p>
              <p className="text-[10px] text-[#78716C]">últimos 7 días</p>
            </button>
          ))}
        </div>

        <div className={`${CARD} space-y-4 text-xs`}>
          <div className="flex flex-wrap items-center gap-2">
            <input
              aria-label="Buscar en auditoría"
              placeholder="Buscar usuario o detalle..."
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              className="w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] sm:w-64"
            />
            <select aria-label="Filtrar módulo auditoría" value={auditModFilter} onChange={(e) => setAuditModFilter(e.target.value)} className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF]">
              {auditModules.map((m) => (
                <option key={m} value={m}>Módulo: {m}</option>
              ))}
            </select>
            <select aria-label="Filtrar tipo auditoría" value={auditTypeFilter} onChange={(e) => setAuditTypeFilter(e.target.value as AuditType)} className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF]">
              <option value="Todos">Tipo: Todos</option>
              <option value="Creación">Creación</option>
              <option value="Edición">Edición</option>
              <option value="Estado">Cambio de estado</option>
              <option value="Impresión / Exportación">Impresión / Exportación</option>
              <option value="Bloqueo RBAC">Bloqueo RBAC</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
                <tr>
                  <th className="py-2 pr-3">Fecha</th>
                  <th className="py-2 pr-3">Efectivo desde</th>
                  <th className="py-2 pr-3">Realizado por</th>
                  <th className="py-2 pr-3">Módulo</th>
                  <th className="py-2 pr-3">Tipo / Acción</th>
                  <th className="py-2">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E2820]">
                {filteredAudit.map((a) => {
                  const t = inferAuditType(a.action);
                  return (
                    <tr key={a.id}>
                      <td className="py-2 pr-3 text-[#A8A29E] whitespace-nowrap">{a.at}</td>
                      <td className="py-2 pr-3 text-[#D4AF37] whitespace-nowrap">{a.at}</td>
                      <td className="py-2 pr-3 font-medium text-[#FFFFFF] whitespace-nowrap">{a.user}</td>
                      <td className="py-2 pr-3 text-[#D4AF37]">{a.module}</td>
                      <td className="py-2 pr-3 text-[#F5F1E6]">
                        <span className="rounded bg-[#2E2820] px-1.5 py-0.5 text-[10px] text-[#D4AF37] mr-1.5">{t}</span>
                        {a.action}
                      </td>
                      <td className="py-2 text-[#A8A29E]">{a.detail}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  /* ════════════════════════════════════════════════════════════════════════
     3. CONFIGURACIÓN (ESTRUCTURA EXACTA PUBLICADA: /admin/configuracion/sistema)
     ════════════════════════════════════════════════════════════════════════ */
  return (
    <div className="max-w-4xl space-y-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Configuración</p>
        <h1 className="mt-1 text-2xl font-bold text-[#FFFFFF]">Ajustes del sistema</h1>
        <p className="mt-1 text-xs text-[#A8A29E]">
          Parámetros operativos del día a día. Las credenciales de pago y las claves de seguridad no viven aquí — esas quedan solo en las variables de entorno del hosting, por seguridad.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/10 p-3 text-xs text-[#4ADE80]">
          {feedback}
        </div>
      )}

      {/* BLOQUE 1: MÓDULOS (ModulosForm del publicado, con aparición dinámica en sidebar) */}
      <div className={CARD}>
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#D4AF37]">Módulos</p>
        <p className="mb-4 text-xs text-[#A8A29E]">
          Funciones ya desarrolladas que se pueden encender cuando el negocio las necesite. Al activar uno aparece en el menú lateral bajo <strong>08 · Módulos Activados</strong>; apagarlo solo lo oculta — no borra datos ni código.
        </p>
        <ul className="divide-y divide-[#2E2820]">
          {sysModules.map((m) => {
            const meta = PUBLISHED_MODULES[m.key] ?? { label: m.label, description: "" };
            return (
              <li key={m.key} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-medium text-[#FFFFFF]">{meta.label}</p>
                  <p className="mt-0.5 text-xs text-[#A8A29E]">{meta.description}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={m.enabled}
                  aria-label={`${meta.label}: ${m.enabled ? "activado" : "desactivado"}`}
                  disabled={!canSeeUsersAndRoles}
                  onClick={() => handleToggleModule(m)}
                  className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition disabled:opacity-50 ${
                    m.enabled ? "border-[#D4AF37] bg-[#D4AF37]" : "border-[#2E2820] bg-[#0B0B0B]"
                  } ${FOCUS}`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full transition ${
                      m.enabled ? "translate-x-6 bg-[#0B0B0B]" : "translate-x-1 bg-[#78716C]"
                    }`}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* BLOQUE 2: AJUSTES DEL SISTEMA (SistemaForm del publicado: Comanda/SLA + Lealtad + Cancelaciones) */}
      <div className={`${CARD} space-y-6 text-xs`}>
        {/* Comanda, preparación, SLA por etapa e impresión por módulo */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#D4AF37]">Comanda y preparación</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[#B2A996]">SLA de preparación (minutos)</label>
              <input
                type="number"
                value={sysSettings.orderPrepSlaMinutes}
                onChange={(e) => setSysSettings((p) => ({ ...p, orderPrepSlaMinutes: Math.max(1, Number(e.target.value) || 35) }))}
                className={INPUT}
              />
              <p className="mt-1 text-[11px] text-[#78716C]">
                Cuánto tiempo tiene la cocina desde que se imprime la comanda hasta que el pedido debe estar listo.
              </p>
            </div>
            <div>
              <label className="mb-1 block text-[#B2A996]">Espera máxima en problema de entrega (minutos)</label>
              <input
                type="number"
                value={sysSettings.maxDeliveryIssueWaitMinutes}
                onChange={(e) => setSysSettings((p) => ({ ...p, maxDeliveryIssueWaitMinutes: Math.max(1, Number(e.target.value) || 20) }))}
                className={INPUT}
              />
              <p className="mt-1 text-[11px] text-[#78716C]">
                Antes de este tiempo, el repartidor no puede marcar &quot;volviendo a la tienda&quot; tras un problema.
              </p>
            </div>
          </div>

          {/* Tiempos por etapa en minutos u horas */}
          <div className="pt-2">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#B2A996]">
              Tiempos objetivo (SLA) por etapa (minutos u horas)
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {(sysSettings.stageSlas ?? DEFAULT_STAGE_SLAS).map((st) => (
                <div key={st.key} className="flex items-center justify-between gap-2 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2">
                  <span className="text-[#F5F1E6]">{st.label}</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      aria-label={`SLA ${st.label}`}
                      value={st.value}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value) || 1);
                        setSysSettings((p) => ({
                          ...p,
                          stageSlas: (p.stageSlas ?? DEFAULT_STAGE_SLAS).map((x) => (x.key === st.key ? { ...x, value: val } : x)),
                        }));
                      }}
                      className="w-16 rounded border border-[#2E2820] bg-[#161616] px-2 py-1 text-right text-[#FFFFFF]"
                    />
                    <select
                      aria-label={`Unidad ${st.label}`}
                      value={st.unit}
                      onChange={(e) => {
                        const unit = e.target.value as "min" | "hrs";
                        setSysSettings((p) => ({
                          ...p,
                          stageSlas: (p.stageSlas ?? DEFAULT_STAGE_SLAS).map((x) => (x.key === st.key ? { ...x, unit } : x)),
                        }));
                      }}
                      className="rounded border border-[#2E2820] bg-[#161616] px-2 py-1 text-[#D4AF37]"
                    >
                      <option value="min">min</option>
                      <option value="hrs">hrs</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ancho y copias por cada módulo de impresión */}
          <div className="pt-2">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#B2A996]">
              Ancho de papel y copias por defecto según módulo de impresión
            </p>
            <div className="space-y-2">
              {(sysSettings.printProfiles ?? DEFAULT_PRINT_PROFILES).map((pr) => (
                <div key={pr.moduleKey} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2">
                  <span className="font-medium text-[#FFFFFF]">{pr.label}</span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-[#A8A29E]">
                      Ancho:
                      <select
                        aria-label={`Ancho ${pr.label}`}
                        value={pr.paperWidth}
                        onChange={(e) => {
                          const paperWidth = e.target.value as "80mm" | "58mm";
                          setSysSettings((p) => ({
                            ...p,
                            printProfiles: (p.printProfiles ?? DEFAULT_PRINT_PROFILES).map((x) => (x.moduleKey === pr.moduleKey ? { ...x, paperWidth } : x)),
                          }));
                        }}
                        className="rounded border border-[#2E2820] bg-[#161616] px-2 py-1 text-[#FFFFFF]"
                      >
                        <option value="80mm">80mm</option>
                        <option value="58mm">58mm</option>
                      </select>
                    </label>
                    <label className="flex items-center gap-1.5 text-[#A8A29E]">
                      Copias:
                      <input
                        type="number"
                        min={1}
                        max={5}
                        aria-label={`Copias ${pr.label}`}
                        value={pr.defaultCopies}
                        onChange={(e) => {
                          const defaultCopies = Math.max(1, Math.min(5, Number(e.target.value) || 1));
                          setSysSettings((p) => ({
                            ...p,
                            printProfiles: (p.printProfiles ?? DEFAULT_PRINT_PROFILES).map((x) => (x.moduleKey === pr.moduleKey ? { ...x, defaultCopies } : x)),
                          }));
                        }}
                        className="w-14 rounded border border-[#2E2820] bg-[#161616] px-2 py-1 text-right text-[#FFFFFF]"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
            <label className="mt-2.5 flex items-center gap-2 text-[#F5F1E6]">
              <input
                type="checkbox"
                checked={sysSettings.autoPrintOnPaid}
                onChange={(e) => setSysSettings((p) => ({ ...p, autoPrintOnPaid: e.target.checked }))}
              />
              Impresión automática al aprobar pago (Vigía de impresión)
            </label>
          </div>
        </div>

        {/* Programa de lealtad */}
        <div className="space-y-3 border-t border-[#2E2820] pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#D4AF37]">Programa de lealtad</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[#B2A996]">Puntos ganados por CLP gastado</label>
              <input
                type="number"
                step="0.0001"
                value={sysSettings.pointsPerClp}
                onChange={(e) => setSysSettings((p) => ({ ...p, pointsPerClp: Math.max(0, Number(e.target.value) || 0) }))}
                className={INPUT}
              />
              <p className="mt-1 text-[11px] text-[#78716C]">Ej. 0.001 = 1 punto cada $1.000 comprados.</p>
            </div>
            <div>
              <label className="mb-1 block text-[#B2A996]">Valor en CLP de 1 punto al canjear</label>
              <input
                type="number"
                value={sysSettings.clpPerPoint}
                onChange={(e) => setSysSettings((p) => ({ ...p, clpPerPoint: Math.max(0, Number(e.target.value) || 0) }))}
                className={INPUT}
              />
              <p className="mt-1 text-[11px] text-[#78716C]">Ej. 10 = cada punto vale $10 de descuento.</p>
            </div>
          </div>
        </div>

        {/* Cancelaciones y reembolsos */}
        <div className="space-y-3 border-t border-[#2E2820] pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#D4AF37]">Cancelaciones y reembolsos</p>
          <p className="text-[11px] text-[#A8A29E]">
            Mercado Pago no devuelve el dinero al instante. Estos plazos se publican en los Términos y Condiciones, en el correo de cancelación y en la página del pedido.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[#B2A996]">Plazo mínimo: pedimos el reembolso en (días hábiles)</label>
              <input
                type="number"
                value={sysSettings.returnRequestDays}
                onChange={(e) => setSysSettings((p) => ({ ...p, returnRequestDays: Math.max(0, Number(e.target.value) || 0) }))}
                className={INPUT}
              />
            </div>
            <div>
              <label className="mb-1 block text-[#B2A996]">Abono en débito hasta (días hábiles)</label>
              <input
                type="number"
                value={sysSettings.debitRefundDays}
                onChange={(e) => setSysSettings((p) => ({ ...p, debitRefundDays: Math.max(1, Number(e.target.value) || 1) }))}
                className={INPUT}
              />
            </div>
            <div>
              <label className="mb-1 block text-[#B2A996]">Plazo máximo total (días corridos)</label>
              <input
                type="number"
                value={sysSettings.maxResolutionDays}
                onChange={(e) => setSysSettings((p) => ({ ...p, maxResolutionDays: Math.max(1, Number(e.target.value) || 1) }))}
                className={INPUT}
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onPersistSettings?.(sysSettings);
            logAudit("Configuración", "Guardó ajustes del sistema", "Parámetros", `SLA ${sysSettings.orderPrepSlaMinutes}m / Puntos ${sysSettings.clpPerPoint} CLP`);
            setFeedback("Ajustes del sistema guardados.");
          }}
          className={`rounded-full bg-[#D4AF37] px-5 py-2 font-semibold text-[#0B0B0B] ${FOCUS}`}
        >
          Guardar ajustes del sistema
        </button>
      </div>

      {/* BLOQUE 3: TÉRMINOS: CANCELACIONES, DEVOLUCIONES Y REEMBOLSOS (RefundPolicyForm del publicado) */}
      <div className={`${CARD} space-y-3 text-xs`}>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#D4AF37]">
          Términos: cancelaciones, devoluciones y reembolsos
        </p>
        <p className="text-[#A8A29E]">
          Es la sección 7 de los Términos y Condiciones. Los plazos (días mínimo, máximo y de abono en débito) se cambian arriba; aquí editas el texto completo.
        </p>
        <div>
          <label className="mb-1 block text-[#B2A996]">Texto que ven los clientes en los Términos y Condiciones</label>
          <textarea
            rows={5}
            aria-label="Texto Sección 7 T&C"
            value={sysSettings.termsSection7}
            onChange={(e) => setSysSettings((p) => ({ ...p, termsSection7: e.target.value }))}
            className={INPUT}
          />
          <p className="mt-1 text-[11px] text-[#78716C]">
            Marcadores permitidos: <code>{"{plazos}"}</code>, <code>{"{dias_solicitud}"}</code>, <code>{"{dias_debito}"}</code>, <code>{"{dias_maximo}"}</code>.
          </p>
        </div>
        <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#D4AF37]">
            Vista previa · última publicación {sysSettings.termsLastPublishedAt}
          </p>
          <p className="mt-1.5 leading-relaxed text-[#F5F1E6]">{resolvedTcPreview}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const now = new Date().toISOString().slice(0, 16).replace("T", " ");
              setSysSettings((p) => ({ ...p, termsLastPublishedAt: now }));
              logAudit("Configuración", "Publicó Sección 7 T&C", "Borrador", `Publicado ${now}`);
              setFeedback("Texto de Términos y Condiciones guardado.");
            }}
            className={`rounded-full bg-[#D4AF37] px-4 py-1.5 font-semibold text-[#0B0B0B] ${FOCUS}`}
          >
            Guardar texto
          </button>
          <button
            type="button"
            onClick={() => setSysSettings((p) => ({ ...p, termsSection7: DEFAULT_REFUND_TEXT }))}
            className={`rounded-full border border-[#2E2820] px-3 py-1.5 text-[#F5F1E6] hover:border-[#D4AF37] ${FOCUS}`}
          >
            Cargar texto original
          </button>
        </div>
      </div>

      {/* BLOQUE 4: WHATSAPP Y PAGOS POR TRANSFERENCIA */}
      <div className={`${CARD} space-y-1 text-xs`}>
        <p className="text-sm font-medium text-[#FFFFFF]">WhatsApp de contacto y pagos por transferencia</p>
        <p className="text-[#A8A29E]">Se configura por sucursal (cada local puede tener su propio número), no aquí.</p>
        {onGoSucursales && (
          <button type="button" onClick={onGoSucursales} className="mt-2 inline-block text-xs font-semibold text-[#D4AF37] hover:underline">
            Ir a Sucursales →
          </button>
        )}
      </div>

      {/* MODAL CONFIRMAR APAGADO DE MÓDULO */}
      {confirmToggle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true">
          <div className={`${CARD} w-full max-w-md space-y-3`}>
            <h2 className="text-[16px] font-semibold text-[#FFFFFF]">Ocultar módulo {confirmToggle.label}</h2>
            <p className="text-xs text-[#B2A996]">Desaparecerá del menú lateral, conservando sus datos históricos.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmToggle(null)} className={`rounded-full border border-[#2E2820] px-4 py-1 text-xs text-[#F5F1E6] ${FOCUS}`}>Cancelar</button>
              <button
                type="button"
                onClick={() => {
                  setSysModules((prev) => prev.map((x) => (x.key === confirmToggle.key ? { ...x, enabled: false } : x)));
                  onPersistModule?.(confirmToggle.key, false);
                  logAudit("Configuración", "Ocultó módulo", confirmToggle.label, "Oculto del menú");
                  setConfirmToggle(null);
                }}
                className={`rounded-full bg-[#D4AF37] px-4 py-1 text-xs font-semibold text-[#0B0B0B] ${FOCUS}`}
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
