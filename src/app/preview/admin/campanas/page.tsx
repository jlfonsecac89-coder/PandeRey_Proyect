"use client";

import { useState } from "react";
import { campaignDays } from "@/lib/preview/demo-data";

type AgendaDay = { id: string; dow: string; day: number; capacity: number; reserved: number; isOpen: boolean };

const INITIAL_AGENDA: AgendaDay[] = campaignDays.map((d) => ({
  id: d.id,
  dow: d.dow,
  day: d.day,
  capacity: 100,
  reserved: 100 - d.left,
  isOpen: d.left > 0,
}));

export default function AdminPreviewCampaignsPage() {
  const [days, setDays] = useState<AgendaDay[]>(INITIAL_AGENDA);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_AGENDA[4].id); // 24 dic
  const [notified, setNotified] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const selected = days.find((d) => d.id === selectedId) ?? days[0];
  const totalCap = days.reduce((s, d) => s + d.capacity, 0);
  const totalRes = days.reduce((s, d) => s + d.reserved, 0);

  function flash(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  }

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Campaña Navidad 2026</p>
          <h1 className="mt-1 text-[1.75rem] font-semibold text-[#FFFFFF]">Agenda Pan de Jamón y Retiros</h1>
          <p className="mt-1 text-[13.5px] text-[#B2A996]">
            Ventana de pedidos: 20 nov 09:00 → 15 dic 23:59 · <strong className="pdr-num text-[#FFFFFF]">{totalRes} / {totalCap}</strong> unidades comprometidas.
          </p>
        </div>
        <span className="rounded-full bg-[#D4AF37] px-3.5 py-1 text-[12px] font-semibold text-[#0B0B0B]">Campaña Activa</span>
      </div>

      {toast && (
        <div className="rounded-xl border border-[#D4AF37]/60 bg-[#1C1915] px-4 py-2.5 text-[13px] text-[#D4AF37]">
          {toast}
        </div>
      )}

      {/* Calendario de producción y cupos por semana */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 rounded-2xl border border-[#2E2820] bg-[#1C1915] p-6 lg:col-span-7">
          <h2 className="text-[16px] font-semibold text-[#FFFFFF]">Calendario de retiros · Diciembre 2026</h2>

          {[
            { title: "Semana 1 · Previa Navidad (20–24 dic)", list: days.filter((d) => d.day <= 24) },
            { title: "Semana 2 · Año Nuevo (28–31 dic)", list: days.filter((d) => d.day >= 28) },
          ].map((wk) => (
            <div key={wk.title} className="space-y-2.5">
              <p className="text-[12px] font-medium uppercase tracking-wider text-[#B2A996]">{wk.title}</p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {wk.list.map((d) => {
                  const pct = Math.min(100, Math.round((d.reserved / Math.max(1, d.capacity)) * 100));
                  const active = d.id === selected.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedId(d.id)}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        active
                          ? "border-[#D4AF37] bg-[#0B0B0B] ring-1 ring-[#D4AF37]"
                          : "border-[#2E2820] bg-[#0B0B0B]/70 hover:border-[#A3835B]"
                      }`}
                    >
                      <div className="flex items-baseline justify-between">
                        <span className="text-[11px] font-semibold uppercase text-[#B2A996]">{d.dow}</span>
                        <span className="pdr-num text-[1.25rem] font-semibold text-[#FFFFFF]">{d.day}</span>
                      </div>
                      <p className={`mt-2 text-[11.5px] font-medium ${!d.isOpen ? "text-red-300" : pct >= 90 ? "text-[#D4AF37]" : "text-[#F5F1E6]"}`}>
                        {!d.isOpen ? "Cerrado" : `${d.reserved}/${d.capacity} unid.`}
                      </p>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#2E2820]">
                        <div className="h-full rounded-full bg-[#D4AF37]" style={{ width: `${pct}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Panel de control del día seleccionado */}
        <div className="space-y-5 rounded-2xl border border-[#A3835B]/45 bg-[#1C1915] p-6 lg:col-span-5">
          <div className="flex items-start justify-between gap-3 border-b border-[#2E2820] pb-4">
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#D4AF37]">Control del día</p>
              <h2 className="mt-1 text-[1.375rem] font-semibold text-[#FFFFFF]">{selected.dow} {selected.day} de diciembre</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setDays((prev) => prev.map((d) => (d.id === selected.id ? { ...d, isOpen: !d.isOpen } : d)));
                flash(`${selected.dow} ${selected.day} dic ${selected.isOpen ? "cerrado" : "abierto"} para nuevos encargos.`);
              }}
              className={`rounded-full px-3.5 py-1 text-[12px] font-semibold ${
                selected.isOpen ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-red-400/50 bg-red-500/15 text-red-200"
              }`}
            >
              {selected.isOpen ? "Abierto" : "Cerrado"}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-3.5">
              <p className="text-[11.5px] text-[#B2A996]">Unidades reservadas</p>
              <p className="pdr-num mt-1 text-[1.5rem] font-semibold text-[#D4AF37]">{selected.reserved}</p>
            </div>
            <label className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-3.5">
              <span className="block text-[11.5px] text-[#B2A996]">Cupo máximo diario</span>
              <input
                type="number"
                min={selected.reserved}
                value={selected.capacity}
                onChange={(e) => {
                  const val = Math.max(selected.reserved, Number(e.target.value) || 0);
                  setDays((prev) => prev.map((d) => (d.id === selected.id ? { ...d, capacity: val } : d)));
                }}
                className="pdr-num mt-1 w-full bg-transparent text-[1.5rem] font-semibold text-[#FFFFFF] focus:outline-none"
              />
            </label>
          </div>

          <div className="space-y-2.5 border-t border-[#2E2820] pt-4">
            <p className="text-[12.5px] font-semibold text-[#F5F1E6]">Desglose por variante (producción)</p>
            <div className="flex justify-between text-[13px] text-[#B2A996]">
              <span>Pan de Jamón Tradicional</span>
              <span className="pdr-num text-[#FFFFFF]">{Math.round(selected.reserved * 0.7)} unid.</span>
            </div>
            <div className="flex justify-between text-[13px] text-[#B2A996]">
              <span>Pan de Jamón con queso crema</span>
              <span className="pdr-num text-[#FFFFFF]">{selected.reserved - Math.round(selected.reserved * 0.7)} unid.</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!notified.includes(selected.id)) setNotified((prev) => [...prev, selected.id]);
              flash(`Aviso "Listo para retirar" enviado a los clientes del ${selected.dow} ${selected.day} dic (simulado).`);
            }}
            className="w-full rounded-full bg-[#D4AF37] py-2.5 text-[13.5px] font-semibold text-[#0B0B0B] hover:bg-[#F5F1E6]"
          >
            {notified.includes(selected.id) ? "Aviso enviado ✓" : `Enviar aviso "Listo para retirar" (${selected.dow} ${selected.day})`}
          </button>
        </div>
      </div>
    </div>
  );
}
