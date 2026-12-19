"use client";

import { useMemo, useState } from "react";
import { AdminStatusBadge, type SemanticTone } from "@/components/preview/admin/AdminStatusBadge";
import type { DemoStoreItem, DemoStoreScheduleRow } from "@/components/preview/admin/Reyos2SecondaryModules";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";
const CARD = "rounded-xl border border-[#2E2820] bg-[#161616]";

const DEFAULT_WEEKLY_SCHEDULE: DemoStoreScheduleRow[] = [
  { day: "Lunes", open: true, from: "08:30", to: "20:00" },
  { day: "Martes", open: true, from: "08:30", to: "20:00" },
  { day: "Miércoles", open: true, from: "08:30", to: "20:00" },
  { day: "Jueves", open: true, from: "08:30", to: "20:00" },
  { day: "Viernes", open: true, from: "08:30", to: "20:00" },
  { day: "Sábado", open: true, from: "09:00", to: "20:00" },
  { day: "Domingo", open: true, from: "09:00", to: "14:30" },
];

const ALL_SLOTS = ["09:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00"];

function summarizeSchedule(rows: DemoStoreScheduleRow[]): string {
  const openDays = rows.filter((r) => r.open);
  if (openDays.length === 0) return "Cerrada toda la semana";
  const mon = rows[0];
  const sun = rows[6];
  return `Lun–Sáb ${mon?.from ?? "08:30"}–${mon?.to ?? "20:00"} · Dom ${sun?.open ? `${sun.from}–${sun.to}` : "Cerrado"}`;
}

function storeTone(st: DemoStoreItem): SemanticTone {
  if (!st.active) return "error";
  if (st.emergencyPaused) return "warning";
  return "success";
}

function storeStatusLabel(st: DemoStoreItem): string {
  if (!st.active) return "Inactiva";
  if (st.emergencyPaused) return "Pausa operativa";
  return "Operativa";
}

export function ReyosSucursalesModule({
  stores,
  setStores,
  deliveryEnabled,
  canEdit,
  logAudit,
}: {
  stores: DemoStoreItem[];
  setStores: React.Dispatch<React.SetStateAction<DemoStoreItem[]>>;
  deliveryEnabled: boolean;
  canEdit: boolean;
  logAudit: (module: string, action: string, prev: string, next: string, reason?: string) => void;
}) {
  const [drawerStore, setDrawerStore] = useState<DemoStoreItem | null>(null);
  const [newClosedDate, setNewClosedDate] = useState("");

  const kpis = useMemo(() => {
    const activeStores = stores.filter((s) => s.active);
    const primary = activeStores[0] ?? stores[0];
    const totalCapacityPerSlot = activeStores
      .filter((s) => !s.emergencyPaused)
      .reduce((sum, s) => sum + s.maxPerSlot, 0);
    return {
      activeCount: activeStores.length,
      totalCount: stores.length,
      primaryStatus: primary ? storeStatusLabel(primary) : "Sin sucursal",
      primaryPaused: !!primary?.emergencyPaused,
      totalCapacityPerSlot,
      primaryPrep: primary?.minPrepMinutes ?? 45,
    };
  }, [stores]);

  const openNewDrawer = () => {
    setDrawerStore({
      id: `st-${Date.now()}`,
      name: "",
      address: "",
      phone: "+56 9 ",
      hours: summarizeSchedule(DEFAULT_WEEKLY_SCHEDULE),
      minOrder: 0,
      maxPerSlot: 20,
      active: true,
      pickupEnabled: true,
      emergencyPaused: false,
      minPrepMinutes: 45,
      pickupSlots: ["10:00", "12:00", "16:00", "18:00"],
      weeklySchedule: DEFAULT_WEEKLY_SCHEDULE.map((r) => ({ ...r })),
      closedDates: ["2026-12-25 (Navidad)", "2027-01-01 (Año Nuevo)"],
    });
  };

  const openEditDrawer = (st: DemoStoreItem) => {
    setDrawerStore({
      ...st,
      pickupEnabled: st.pickupEnabled ?? true,
      emergencyPaused: st.emergencyPaused ?? false,
      minPrepMinutes: st.minPrepMinutes ?? 45,
      pickupSlots: st.pickupSlots ?? ["10:00", "12:00", "16:00", "18:00"],
      weeklySchedule: (st.weeklySchedule ?? DEFAULT_WEEKLY_SCHEDULE).map((r) => ({ ...r })),
      closedDates: [...(st.closedDates ?? ["2026-12-25 (Navidad)"])],
    });
  };

  const saveDrawerStore = () => {
    if (!drawerStore || !drawerStore.name.trim()) return;
    const sched = drawerStore.weeklySchedule ?? DEFAULT_WEEKLY_SCHEDULE;
    const clean: DemoStoreItem = {
      ...drawerStore,
      name: drawerStore.name.trim(),
      address: drawerStore.address.trim() || "Santiago",
      hours: summarizeSchedule(sched),
    };
    const exists = stores.some((s) => s.id === clean.id);
    setStores((prev) => (exists ? prev.map((s) => (s.id === clean.id ? clean : s)) : [...prev, clean]));
    logAudit(
      "Sucursales",
      exists ? "Actualizó sucursal y horario" : "Registró nueva sucursal",
      exists ? clean.name : "Nueva",
      `${clean.name} (${clean.hours} · Máx ${clean.maxPerSlot}/bloque)`
    );
    setDrawerStore(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">07 · Administración · Operación de Tienda</p>
          <h1 className="font-[family-name:var(--font-instrument-serif)] text-3xl text-[#F5F1E6]">Sucursales, Horarios y Capacidad</h1>
          <p className="text-xs text-[#A8A29E]">
            {deliveryEnabled
              ? "Módulo Delivery activo: configura horarios de retiro, radio máximo y pedido mínimo."
              : "Solo Retiro en tienda activo: gestiona horarios flexibles, bloques de retiro, anticipación mínima y pausas operativas."}
          </p>
        </div>
        <button
          type="button"
          disabled={!canEdit}
          onClick={openNewDrawer}
          className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-xs font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
        >
          + Nueva sucursal
        </button>
      </div>

      {/* 3 KPIs Operacionales */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
        <div className={`${CARD} p-4`}>
          <p className="text-[10px] uppercase text-[#A8A29E]">Sucursales activas</p>
          <p className="mt-1 text-xl font-semibold text-[#FFFFFF] tabular-nums">{kpis.activeCount} / {kpis.totalCount}</p>
          <p className="text-[10px] text-[#A8A29E]">Listas para recibir pedidos</p>
        </div>
        <div className={`${CARD} p-4`}>
          <p className="text-[10px] uppercase text-[#A8A29E]">Estado tienda principal</p>
          <p className={`mt-1 text-xl font-semibold ${kpis.primaryPaused ? "text-amber-300" : "text-[#4ADE80]"}`}>{kpis.primaryStatus}</p>
          <p className="text-[10px] text-[#A8A29E]">Control de disponibilidad en vivo</p>
        </div>
        <div className={`${CARD} p-4`}>
          <p className="text-[10px] uppercase text-[#A8A29E]">Capacidad operativa</p>
          <p className="mt-1 text-xl font-semibold text-[#D4AF37] tabular-nums">{kpis.totalCapacityPerSlot} ped. / bloque</p>
          <p className="text-[10px] text-[#A8A29E]">Anticipación mín. {kpis.primaryPrep} min</p>
        </div>
      </div>

      {/* Tarjetas de Sucursales */}
      <div className="grid gap-4 md:grid-cols-2 text-xs">
        {stores.map((st) => {
          const sched = st.weeklySchedule ?? DEFAULT_WEEKLY_SCHEDULE;
          const slots = st.pickupSlots ?? ["10:00", "12:00", "16:00"];
          return (
            <div key={st.id} className={`${CARD} p-5 space-y-3`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#FFFFFF]">{st.name}</h2>
                  <p className="text-[#A8A29E]">{st.address} · {st.phone}</p>
                </div>
                <AdminStatusBadge label={storeStatusLabel(st)} tone={storeTone(st)} />
              </div>

              <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3 space-y-1.5">
                <p className="text-[10px] uppercase tracking-wider text-[#D4AF37]">Horario configurado</p>
                <p className="font-medium text-[#F5F1E6]">{st.hours}</p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {sched.map((d) => (
                    <span
                      key={d.day}
                      className={`rounded px-1.5 py-0.5 text-[10px] ${
                        d.open ? "border border-[#2E2820] bg-[#161616] text-[#F5F1E6]" : "bg-rose-500/10 text-rose-300"
                      }`}
                    >
                      {d.day.slice(0, 3)}: {d.open ? `${d.from}–${d.to}` : "Cerrado"}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2">
                  <p className="font-semibold text-[#D4AF37] tabular-nums">{st.maxPerSlot}</p>
                  <p className="text-[10px] text-[#A8A29E]">Máx/bloque</p>
                </div>
                <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2">
                  <p className="font-semibold text-[#FFFFFF] tabular-nums">{st.minPrepMinutes ?? 45} min</p>
                  <p className="text-[10px] text-[#A8A29E]">Anticipación</p>
                </div>
                <div className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-2">
                  <p className="font-semibold text-[#4ADE80] tabular-nums">{slots.length}</p>
                  <p className="text-[10px] text-[#A8A29E]">Franjas retiro</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-[#2E2820] pt-3">
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => openEditDrawer(st)}
                  className={`rounded-full border border-[#D4AF37]/60 px-3.5 py-1 text-[#D4AF37] disabled:opacity-40 ${FOCUS}`}
                >
                  Editar horario y operación
                </button>
                <button
                  type="button"
                  disabled={!canEdit || !st.active}
                  onClick={() => {
                    const nextPause = !st.emergencyPaused;
                    setStores((prev) => prev.map((x) => (x.id === st.id ? { ...x, emergencyPaused: nextPause } : x)));
                    logAudit("Sucursales", nextPause ? "Pausó retiros" : "Reactivó retiros", st.name, nextPause ? "Pausa operativa" : "Operativa");
                  }}
                  className={`rounded-full border border-[#2E2820] px-3 py-1 text-[#F5F1E6] disabled:opacity-40 ${FOCUS}`}
                >
                  {st.emergencyPaused ? "Reanudar retiros" : "Pausar retiros"}
                </button>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => {
                    const nextActive = !st.active;
                    setStores((prev) => prev.map((x) => (x.id === st.id ? { ...x, active: nextActive } : x)));
                    logAudit("Sucursales", "Cambió estado", st.name, nextActive ? "Activa" : "Inactiva");
                  }}
                  className={`rounded-full border border-[#2E2820] px-3 py-1 text-[#A8A29E] disabled:opacity-40 ${FOCUS}`}
                >
                  {st.active ? "Desactivar" : "Activar"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* DRAWER LATERAL EDITOR DE SUCURSAL Y HORARIOS FLEXIBLES */}
      {drawerStore && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Editor de sucursal y horarios" onClick={() => setDrawerStore(null)}>
          <div className="flex h-full w-full max-w-2xl flex-col border-l border-[#2E2820] bg-[#121212] text-[#F5F1E6] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#2E2820] px-5 py-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#D4AF37]">Sucursal y Operación</p>
                <h2 className="font-[family-name:var(--font-instrument-serif)] text-2xl text-[#FFFFFF]">{drawerStore.name || "Nueva sucursal"}</h2>
              </div>
              <button type="button" onClick={() => setDrawerStore(null)} className="rounded-lg border border-[#2E2820] px-3 py-1 text-xs text-[#A8A29E]">Cerrar</button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              {/* 1. Datos Generales */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[#A8A29E]">Nombre sucursal *</label>
                  <input aria-label="Nombre sucursal" placeholder="Ej. Providencia 1420" value={drawerStore.name} onChange={(e) => setDrawerStore({ ...drawerStore, name: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                </div>
                <div>
                  <label className="text-[#A8A29E]">Teléfono / WhatsApp *</label>
                  <input aria-label="Teléfono sucursal" placeholder="+56 9 8765 4321" value={drawerStore.phone} onChange={(e) => setDrawerStore({ ...drawerStore, phone: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[#A8A29E]">Dirección *</label>
                  <input aria-label="Dirección sucursal" placeholder="Dirección completa..." value={drawerStore.address} onChange={(e) => setDrawerStore({ ...drawerStore, address: e.target.value })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                </div>
              </div>

              {/* 2. Horarios flexibles por día (Lun–Dom) */}
              <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-[#D4AF37]">Horarios por día (más largo o más corto)</p>
                  <button
                    type="button"
                    onClick={() =>
                      setDrawerStore({
                        ...drawerStore,
                        weeklySchedule: (drawerStore.weeklySchedule ?? DEFAULT_WEEKLY_SCHEDULE).map((r) => ({
                          ...r,
                          open: true,
                          from: "08:00",
                          to: "21:30",
                        })),
                      })
                    }
                    className="rounded-full border border-[#D4AF37]/50 px-2.5 py-0.5 text-[10.5px] text-[#D4AF37]"
                  >
                    Horario Extendido Navidad (08:00–21:30)
                  </button>
                </div>

                <div className="space-y-1.5">
                  {(drawerStore.weeklySchedule ?? DEFAULT_WEEKLY_SCHEDULE).map((row, idx) => (
                    <div key={row.day} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1.5">
                      <label className="flex items-center gap-2 w-28">
                        <input
                          type="checkbox"
                          checked={row.open}
                          onChange={(e) => {
                            const next = [...(drawerStore.weeklySchedule ?? DEFAULT_WEEKLY_SCHEDULE)];
                            next[idx] = { ...row, open: e.target.checked };
                            setDrawerStore({ ...drawerStore, weeklySchedule: next });
                          }}
                          className="accent-[#D4AF37]"
                        />
                        <span className="font-medium text-[#FFFFFF]">{row.day}</span>
                      </label>
                      {row.open ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="time"
                            aria-label={`Apertura ${row.day}`}
                            value={row.from}
                            onChange={(e) => {
                              const next = [...(drawerStore.weeklySchedule ?? DEFAULT_WEEKLY_SCHEDULE)];
                              next[idx] = { ...row, from: e.target.value };
                              setDrawerStore({ ...drawerStore, weeklySchedule: next });
                            }}
                            className="rounded border border-[#2E2820] bg-[#0B0B0B] px-2 py-1 text-[#FFFFFF]"
                          />
                          <span className="text-[#A8A29E]">a</span>
                          <input
                            type="time"
                            aria-label={`Cierre ${row.day}`}
                            value={row.to}
                            onChange={(e) => {
                              const next = [...(drawerStore.weeklySchedule ?? DEFAULT_WEEKLY_SCHEDULE)];
                              next[idx] = { ...row, to: e.target.value };
                              setDrawerStore({ ...drawerStore, weeklySchedule: next });
                            }}
                            className="rounded border border-[#2E2820] bg-[#0B0B0B] px-2 py-1 text-[#FFFFFF]"
                          />
                        </div>
                      ) : (
                        <span className="text-rose-300">Cerrado todo el día</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Capacidad, Franjas y Feriados */}
              <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4 space-y-3">
                <p className="font-semibold text-[#D4AF37]">Operación de Mesón y Retiros</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[#A8A29E]">Máximo pedidos / bloque</label>
                    <input type="number" aria-label="Máximo pedidos bloque" value={drawerStore.maxPerSlot} onChange={(e) => setDrawerStore({ ...drawerStore, maxPerSlot: Math.max(1, Number(e.target.value) || 1) })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                  </div>
                  <div>
                    <label className="text-[#A8A29E]">Anticipación mínima (min)</label>
                    <input type="number" aria-label="Anticipación mínima" value={drawerStore.minPrepMinutes ?? 45} onChange={(e) => setDrawerStore({ ...drawerStore, minPrepMinutes: Math.max(10, Number(e.target.value) || 10) })} className={`mt-1 w-full rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-[#FFFFFF] ${FOCUS}`} />
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-[#A8A29E]">Franjas horarias habilitadas para retiro</p>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_SLOTS.map((slot) => {
                      const active = (drawerStore.pickupSlots ?? []).includes(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => {
                            const cur = drawerStore.pickupSlots ?? [];
                            const next = active ? cur.filter((s) => s !== slot) : [...cur, slot].sort();
                            setDrawerStore({ ...drawerStore, pickupSlots: next });
                          }}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${active ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#161616] text-[#A8A29E]"}`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-[#A8A29E]">Feriados / Fechas cerradas excepcionales</p>
                  <div className="flex gap-2 mb-2">
                    <input placeholder="Ej. 2026-12-25 (Navidad)" value={newClosedDate} onChange={(e) => setNewClosedDate(e.target.value)} className={`flex-1 rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1 text-[#FFFFFF] ${FOCUS}`} />
                    <button
                      type="button"
                      disabled={!newClosedDate.trim()}
                      onClick={() => {
                        setDrawerStore({ ...drawerStore, closedDates: [...(drawerStore.closedDates ?? []), newClosedDate.trim()] });
                        setNewClosedDate("");
                      }}
                      className="rounded-lg bg-[#D4AF37] px-3 py-1 font-semibold text-[#0B0B0B] disabled:opacity-40"
                    >
                      + Agregar
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(drawerStore.closedDates ?? []).map((cd) => (
                      <span key={cd} className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/10 px-2.5 py-0.5 text-[10.5px] text-rose-200">
                        {cd}
                        <button type="button" onClick={() => setDrawerStore({ ...drawerStore, closedDates: (drawerStore.closedDates ?? []).filter((x) => x !== cd) })}>×</button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#2E2820] bg-[#0B0B0B] px-5 py-3 text-xs">
              <button type="button" onClick={() => setDrawerStore(null)} className="rounded-full border border-[#2E2820] px-4 py-1.5 text-[#F5F1E6]">Cancelar</button>
              <button type="button" disabled={!drawerStore.name.trim()} onClick={saveDrawerStore} className="rounded-full bg-[#D4AF37] px-5 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40">
                Guardar sucursal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
