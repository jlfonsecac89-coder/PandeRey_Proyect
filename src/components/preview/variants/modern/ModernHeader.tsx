"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { PreviewSeal } from "../../PreviewSeal";
import { usePreviewCart } from "../../PreviewCart";
import { M } from "../paths";
import { BagIcon, CartCount, CloseIcon, MenuIcon } from "../VariantKit";

function UserIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  );
}

const LANDING_LINKS = [
  { label: "Inicio", href: M },
  { label: "Historia", href: `${M}#historia` },
  { label: "Especialidades", href: `${M}#especialidades` },
  { label: "Navidad", href: `${M}#navidad` },
  { label: "Visítanos", href: `${M}#visitanos` },
];

export function ModernHeader() {
  const { setOpen } = usePreviewCart();
  const [sheet, setSheet] = useState(false);
  const path = usePathname();
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- cerrar el panel al navegar
    setSheet(false);
  }, [path]);

  const inShop = path.startsWith(`${M}/tienda`);

  return (
    <>
      <div className="relative z-40 px-3 pt-2.5 md:px-6">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3">
          <Link href={M} className="shrink-0 transition-transform duration-300 hover:scale-[1.03]" aria-label="Pan de Rey, inicio">
            <PreviewSeal size={124} variant="clean" className="h-[78px]! w-[78px]! sm:h-[96px]! sm:w-[96px]! lg:h-[124px]! lg:w-[124px]!" />
          </Link>

          <header className="pvm-panel flex h-[54px] items-center justify-between gap-3 rounded-full px-2.5 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.85)]">
            <nav aria-label="Secciones" className="hidden items-center gap-1 pl-1 text-[13.5px] lg:flex">
              {LANDING_LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`rounded-full px-3 py-1.5 transition-colors hover:bg-white/8 hover:text-(--accent) ${
                    path === l.href ? "font-medium text-(--ink)" : "text-(--ivory)/85"
                  }`}
                >
                  {l.label}
                </Link>
              ))}
              <Link
                href={`${M}/tienda`}
                aria-current={inShop ? "page" : undefined}
                className={`ml-1 rounded-full border px-4 py-1.5 font-semibold transition-colors ${
                  inShop
                    ? "border-(--accent) bg-(--accent) text-(--on-accent)"
                    : "border-(--accent)/70 bg-(--accent)/15 text-(--accent) hover:bg-(--accent) hover:text-(--on-accent)"
                }`}
              >
                Tienda
              </Link>
            </nav>

            <div className="flex items-center gap-1.5">
              <Link
                href={`${M}/cuenta`}
                aria-current={path === `${M}/cuenta` ? "page" : undefined}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-(--line) px-3 text-[13px] font-medium text-(--ivory) transition-colors hover:border-(--accent) aria-[current=page]:border-(--accent) aria-[current=page]:text-(--accent)"
                aria-label="Mi cuenta"
              >
                <UserIcon className="h-4 w-4 text-(--accent)" />
                <span className="hidden sm:inline">Mi cuenta</span>
              </Link>
              <button type="button" onClick={() => setOpen(true)} className="inline-flex h-9 items-center gap-2 rounded-full bg-(--ivory) pl-3.5 pr-1.5 text-[13px] font-semibold text-(--on-accent) transition-transform active:scale-95">
                <BagIcon className="h-4 w-4" /> <span className="max-sm:sr-only">Pedido</span>
                <CartCount className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-(--accent) px-1.5 text-[12px] font-semibold text-(--on-accent)" />
              </button>
              <button type="button" onClick={() => setSheet(true)} aria-label="Menú" aria-expanded={sheet} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-(--ivory) hover:bg-white/10 lg:hidden"><MenuIcon /></button>
            </div>
          </header>
        </div>
      </div>

      <div inert={!sheet} className={`fixed inset-0 z-[60] lg:hidden ${sheet ? "visible" : "invisible"}`}>
        <button type="button" tabIndex={-1} aria-label="Cerrar" onClick={() => setSheet(false)} className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-500 ${sheet ? "opacity-100" : "opacity-0"}`} />
        <div role="dialog" aria-modal="true" aria-label="Menú"
          className={`pvm-panel absolute inset-x-2 bottom-2 rounded-[24px] p-3 transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] ${sheet ? "translate-y-0" : "translate-y-[110%]"}`}>
          <div className="flex items-center justify-between px-3 pb-2 pt-1">
            <span className="text-[13px] text-(--mute)">Navegación</span>
            <button type="button" onClick={() => setSheet(false)} aria-label="Cerrar" className="inline-flex h-10 w-10 items-center justify-center rounded-full text-(--ink) hover:bg-white/10"><CloseIcon /></button>
          </div>
          <nav className="grid grid-cols-2 gap-2">
            <Link href={`${M}/tienda`} className="col-span-2 rounded-2xl border border-(--accent) bg-(--accent) px-4 py-3 text-center text-[15.5px] font-semibold text-(--on-accent)">Ir a la Tienda</Link>
            {LANDING_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-2xl bg-(--paper) px-4 py-3 text-[14px] font-medium text-(--ink)">
                {l.label}
              </Link>
            ))}
            <Link href={`${M}/cuenta`} className="rounded-2xl border border-(--line) bg-(--paper) px-4 py-3 text-[14px] font-medium text-(--ivory)">Mi cuenta</Link>
            <Link href={`${M}/seguimiento`} className="col-span-2 rounded-2xl border border-(--line) bg-(--paper) px-4 py-3 text-center text-[14px] font-medium text-(--accent)">Seguir mi pedido</Link>
          </nav>
        </div>
      </div>
    </>
  );
}
