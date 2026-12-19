"use client";

import { useState } from "react";
import { STAFF_USERS } from "@/lib/preview/admin-demo-data";

export default function AdminPreviewSettingsPage() {
  const [users, setUsers] = useState(STAFF_USERS);
  const [modules, setModules] = useState({
    pickupOnly: true,
    mercadoPago: true,
    payInStore: true,
    campaigns: true,
    loyaltyPoints: true,
  });

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      <div>
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Sistema y equipo</p>
        <h1 className="mt-1 text-[1.75rem] font-semibold text-[#FFFFFF]">Configuración, Usuarios y Sucursal</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Usuarios y roles */}
        <section className="space-y-4 rounded-2xl border border-[#2E2820] bg-[#1C1915] p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#FFFFFF]">Usuarios y permisos (RBAC)</h2>
            <span className="text-[12px] text-[#B2A996]">{users.length} cuentas activas</span>
          </div>
          <div className="divide-y divide-[#2E2820] text-[13.5px]">
            {users.map((u) => (
              <div key={u.email} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold text-[#FFFFFF]">{u.name}</p>
                  <p className="text-[12px] text-[#B2A996]">{u.email}</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full border border-[#A3835B]/50 bg-[#0B0B0B] px-3 py-0.5 text-[11.5px] text-[#D4AF37]">{u.role}</span>
                  <button
                    type="button"
                    onClick={() => setUsers((prev) => prev.map((x) => (x.email === u.email ? { ...x, active: !x.active } : x)))}
                    className={`rounded-full px-3 py-1 text-[11.5px] font-semibold ${
                      u.active ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#0B0B0B] text-[#B2A996]"
                    }`}
                  >
                    {u.active ? "Activo" : "Inactivo"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Módulos operativos y sucursal */}
        <section className="space-y-4 rounded-2xl border border-[#2E2820] bg-[#1C1915] p-6 lg:col-span-5">
          <h2 className="text-[16px] font-semibold text-[#FFFFFF]">Módulos y sucursal activa</h2>
          <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4 text-[13px]">
            <p className="font-semibold text-[#D4AF37]">Sucursal San Diego 699</p>
            <p className="mt-1 text-[#B2A996]">Lun–Sáb 08:30 a 20:00 hrs · Intervalos de retiro cada 15 min.</p>
          </div>
          <div className="space-y-2.5 text-[13.5px]">
            {([
              ["pickupOnly", "Retiro en tienda (sin despacho)"],
              ["mercadoPago", "Mercado Pago Checkout Pro"],
              ["payInStore", "Pago en sucursal al retirar"],
              ["campaigns", "Campañas por fecha (Pan de Jamón)"],
              ["loyaltyPoints", "Pan de Rey Club (Puntos)"],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex cursor-pointer items-center justify-between rounded-xl border border-[#2E2820] bg-[#0B0B0B] px-4 py-2.5">
                <span className="text-[#F5F1E6]">{label}</span>
                <input
                  type="checkbox"
                  checked={modules[key]}
                  onChange={(e) => setModules((prev) => ({ ...prev, [key]: e.target.checked }))}
                  className="h-4 w-4 accent-[#D4AF37]"
                />
              </label>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
