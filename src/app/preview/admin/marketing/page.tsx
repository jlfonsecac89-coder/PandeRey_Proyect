"use client";

import { useState } from "react";
import { INITIAL_ADMIN_COUPONS, RFM_SEGMENTS, type AdminCouponItem } from "@/lib/preview/admin-demo-data";
import { formatPrice } from "@/lib/preview/demo-data";

export default function AdminPreviewMarketingPage() {
  const [coupons, setCoupons] = useState<AdminCouponItem[]>(INITIAL_ADMIN_COUPONS);
  const [code, setCode] = useState("");
  const [pct, setPct] = useState("10");
  const [segment, setSegment] = useState("Todos");

  function addCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setCoupons((prev) => [
      { code: code.trim().toUpperCase(), discountPct: Number(pct) || 10, uses: 0, maxUses: 100, revenue: 0, segment, active: true },
      ...prev,
    ]);
    setCode("");
  }

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      <div>
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Crecimiento y fidelización</p>
        <h1 className="mt-1 text-[1.75rem] font-semibold text-[#FFFFFF]">Promociones, Cupones y Segmentos RFM</h1>
      </div>

      {/* Segmentos RFM */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {RFM_SEGMENTS.map((seg) => (
          <div key={seg.name} className="rounded-2xl border border-[#2E2820] bg-[#1C1915] p-5">
            <p className="text-[12px] font-medium text-[#B2A996]">{seg.name}</p>
            <p className="pdr-num mt-2 text-[1.75rem] font-semibold text-[#FFFFFF]">{seg.count} <span className="text-[13px] font-normal text-[#B2A996]">clientes</span></p>
            <p className="mt-1 text-[12.5px] text-[#D4AF37]">Ticket prom. {formatPrice(seg.avgTicket)}</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#0B0B0B]">
              <div className="h-full rounded-full" style={{ width: `${seg.share}%`, background: seg.color }} />
            </div>
          </div>
        ))}
      </section>

      {/* Cupones + Creador rápido */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-[#2E2820] bg-[#1C1915] p-6 lg:col-span-8">
          <h2 className="text-[16px] font-semibold text-[#FFFFFF]">Cupones activos y rendimiento</h2>
          <div className="divide-y divide-[#2E2820] text-[13.5px]">
            {coupons.map((c) => (
              <div key={c.code} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-lg border border-[#D4AF37]/50 bg-[#0B0B0B] px-2.5 py-0.5 font-mono text-[13px] font-semibold text-[#D4AF37]">{c.code}</span>
                    <span className="font-semibold text-[#FFFFFF]">−{c.discountPct}%</span>
                    <span className="text-[12px] text-[#B2A996]">· {c.segment}</span>
                  </div>
                  <p className="mt-1 text-[12px] text-[#B2A996]">
                    Usos: <strong className="pdr-num text-[#FFFFFF]">{c.uses}/{c.maxUses}</strong> · Ingresos atribuidos: <strong className="pdr-num text-[#F5F1E6]">{formatPrice(c.revenue)}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCoupons((prev) => prev.map((x) => (x.code === c.code ? { ...x, active: !x.active } : x)))}
                  className={`rounded-full px-3.5 py-1 text-[12px] font-semibold ${
                    c.active ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#0B0B0B] text-[#B2A996]"
                  }`}
                >
                  {c.active ? "Activo" : "Pausado"}
                </button>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={addCoupon} className="space-y-4 rounded-2xl border border-[#A3835B]/45 bg-[#1C1915] p-6 lg:col-span-4">
          <h2 className="text-[16px] font-semibold text-[#FFFFFF]">Crear cupón rápido</h2>
          <label className="block space-y-1 text-[12.5px] text-[#B2A996]">
            <span>Código *</span>
            <input value={code} onChange={(e) => setCode(e.target.value)} required placeholder="Ej. REY20" className="min-h-10 w-full rounded-xl border border-[#2E2820] bg-[#0B0B0B] px-3.5 font-mono text-[13.5px] uppercase text-[#FFFFFF]" />
          </label>
          <label className="block space-y-1 text-[12.5px] text-[#B2A996]">
            <span>Descuento (%)</span>
            <input type="number" min={1} max={80} value={pct} onChange={(e) => setPct(e.target.value)} className="min-h-10 w-full rounded-xl border border-[#2E2820] bg-[#0B0B0B] px-3.5 text-[14px] text-[#FFFFFF]" />
          </label>
          <label className="block space-y-1 text-[12.5px] text-[#B2A996]">
            <span>Segmento objetivo</span>
            <select value={segment} onChange={(e) => setSegment(e.target.value)} className="min-h-10 w-full rounded-xl border border-[#2E2820] bg-[#0B0B0B] px-3.5 text-[14px] text-[#FFFFFF]">
              <option>Todos</option>
              <option>Campeones (Frecuentes)</option>
              <option>Nuevos</option>
              <option>En riesgo</option>
            </select>
          </label>
          <button type="submit" className="w-full rounded-full bg-[#D4AF37] py-2.5 text-[13.5px] font-semibold text-[#0B0B0B] hover:bg-[#F5F1E6]">
            Crear cupón
          </button>
        </form>
      </section>
    </div>
  );
}
