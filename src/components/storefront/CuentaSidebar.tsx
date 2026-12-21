"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/lib/auth/actions";
import { formatCLP } from "@/lib/format";
import { Logo } from "@/components/storefront/Logo";

const NAV_ITEMS = [
  { href: "/cuenta", label: "Resumen" },
  { href: "/cuenta/pedidos", label: "Mis pedidos" },
  { href: "/cuenta/puntos", label: "Pan de Rey Club" },
  { href: "/cuenta/direcciones", label: "Direcciones" },
  { href: "/cuenta/datos", label: "Mis datos" },
];

export function CuentaSidebar({
  fullName,
  pointsBalance,
  pointsValueClp,
}: {
  fullName: string;
  pointsBalance: number;
  pointsValueClp: number;
}) {
  const pathname = usePathname();

  return (
    <aside className="w-full shrink-0 space-y-4 lg:w-[280px]">
      <div className="rounded-2xl border border-[#A3835B]/50 bg-[#141412] p-5">
        <div className="flex items-center gap-3">
          <Logo iconClassName="h-12 w-12 shrink-0" />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold text-[#FFFFFF]">{fullName}</p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
              Pan de Rey Club
            </p>
          </div>
        </div>
        <div className="mt-4 flex items-baseline justify-between border-t border-[#2E2820] pt-3">
          <span className="text-[12.5px] text-[#A8A095]">Puntos</span>
          <span className="text-[1.125rem] font-semibold text-[#D4AF37] tabular-nums">
            {pointsBalance} pts{" "}
            <span className="text-[12px] font-normal text-[#A8A095]">({formatCLP(pointsValueClp)})</span>
          </span>
        </div>
      </div>

      <nav
        aria-label="Menú de cuenta"
        className="flex flex-col gap-1 rounded-2xl border border-[#2E2820] bg-[#141412] p-2"
      >
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/cuenta" ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-10 items-center justify-between rounded-xl px-3.5 text-[13.5px] transition-all duration-200 ${
                active
                  ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]"
                  : "text-[#F5F1E6] hover:bg-[#0B0B0B] hover:text-[#D4AF37]"
              }`}
            >
              <span>{item.label}</span>
              {active && <span aria-hidden>→</span>}
            </Link>
          );
        })}

        <form action={signOut} className="mt-1 border-t border-[#2E2820] pt-1">
          <button
            type="submit"
            className="flex min-h-10 w-full items-center rounded-xl px-3.5 text-left text-[13px] text-[#A8A095] transition-colors hover:bg-[#0B0B0B] hover:text-[#FFFFFF]"
          >
            Cerrar sesión
          </button>
        </form>
      </nav>
    </aside>
  );
}
