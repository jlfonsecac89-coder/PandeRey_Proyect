"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PreviewSeal } from "./PreviewSeal";
import { usePreviewCart } from "./PreviewCart";

const NAV = [
  { href: "/preview/tienda", label: "La carta" },
  { href: "/preview/tienda/navidad", label: "Navidad" },
  { href: "/preview#nosotros", label: "Nosotros" },
];

function isActive(path: string, href: string) {
  if (href.includes("#")) return false;
  if (href === "/preview/tienda") return (path.startsWith("/preview/tienda") && !path.startsWith("/preview/tienda/navidad")) || path.startsWith("/preview/producto");
  return path.startsWith(href);
}

function BagIcon() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </svg>
  );
}

// Cabecera de pliego: navegación a la izquierda, sello centrado, pedido a la
// derecha. Al desplazar se vuelve esmerilada y más baja.
export function PreviewHeader() {
  const path = usePathname();
  const { count, bump, setOpen } = usePreviewCart();
  const [compact, setCompact] = useState(false);
  const [menu, setMenu] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  // Histéresis: compacta al bajar de 80px y vuelve al subir de 20px, sin parpadeo.
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setCompact((c) => (c ? y > 20 : y > 80));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menu) return;
    document.body.style.overflow = "hidden";
    const btn = toggle.current;
    panel.current?.querySelector<HTMLElement>("a,button")?.focus();
    // Foco atrapado dentro del menú mientras está abierto.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return setMenu(false);
      if (e.key !== "Tab" || !panel.current) return;
      const els = [...panel.current.querySelectorAll<HTMLElement>("a,button")];
      const first = els[0], last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      btn?.focus();
    };
  }, [menu]);

  return (
    <>
      <header className={`sticky top-0 z-40 border-b transition-[border-color,background-color] duration-500 ${compact ? "pdr-frost border-(--line)" : "border-transparent bg-(--paper)"}`}>
        <div className={`mx-auto grid max-w-[1280px] grid-cols-[1fr_auto_1fr] items-center px-5 transition-[height] duration-500 ease-[cubic-bezier(.16,1,.3,1)] md:px-10 ${compact ? "h-16" : "h-20"}`}>
          <nav aria-label="Principal" className="hidden items-center gap-7 md:flex">
            {NAV.map((n) => {
              const on = isActive(path, n.href);
              return (
                <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined}
                  className={`pdr-link py-1 text-[15px] ${on ? "text-(--accent)" : "text-(--ink) hover:text-(--accent)"}`}>
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <button ref={toggle} type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-controls="pdr-menu" aria-label={menu ? "Cerrar menú" : "Abrir menú"}
            className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full md:hidden">
            <span className="relative block h-3 w-5">
              <span className={`absolute left-0 h-px w-5 bg-current transition-transform duration-300 ${menu ? "top-1.5 rotate-45" : "top-0"}`} />
              <span className={`absolute left-0 h-px w-5 bg-current transition-transform duration-300 ${menu ? "top-1.5 -rotate-45" : "top-3"}`} />
            </span>
          </button>

          <Link href="/preview" aria-label="Pan de Rey, inicio" className="justify-self-center transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)]" style={{ transform: `scale(${compact ? 0.84 : 1})` }}>
            <PreviewSeal size={52} />
          </Link>

          <div className="flex items-center justify-end gap-4">
            <p className="hidden text-[13px] text-(--mute) lg:block">Retiro en tienda · pago online</p>
            <button type="button" onClick={() => setOpen(true)} aria-label={`Abrir pedido, ${count} productos`}
              className="pdr-ghost pdr-btn min-h-10 px-4">
              <span className="hidden sm:inline">Pedido</span>
              <span className="sm:hidden"><BagIcon /></span>
              <span key={bump} className={`pdr-num inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs ${count ? "bg-(--accent) text-(--on-accent)" : "bg-(--paper-2) text-(--mute)"} ${bump ? "pdr-bump" : ""}`}>
                {count}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Menú móvil: pantalla completa sobre el pliego, tipográfico */}
      <div id="pdr-menu" ref={panel} inert={!menu} role="dialog" aria-modal="true" aria-label="Menú"
        className={`pdr-frost fixed inset-0 z-[60] flex flex-col px-6 pb-10 transition-[opacity,transform] duration-500 ease-[cubic-bezier(.16,1,.3,1)] md:hidden ${
          menu ? "visible translate-y-0 opacity-100" : "invisible -translate-y-3 opacity-0"
        }`}>
        <div className="flex h-20 items-center justify-between">
          <Link href="/preview" onClick={() => setMenu(false)} aria-label="Pan de Rey, inicio"><PreviewSeal size={48} /></Link>
          <button type="button" onClick={() => setMenu(false)} className="pdr-ghost pdr-btn min-h-10">Cerrar</button>
        </div>
        <nav aria-label="Menú móvil" className="mt-6 flex flex-col">
          {[{ href: "/preview", label: "Inicio" }, ...NAV].map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMenu(false)}
              className="flex items-center justify-between border-b border-(--line) py-5">
              <span className="pdr-serif text-[2.5rem] leading-none">{n.label}</span>
              <span aria-hidden className="text-(--mute)">→</span>
            </Link>
          ))}
        </nav>
        <p className="mt-auto text-[15px] text-(--mute)">Retiro en tienda · pago online.<br />Despacho a domicilio: no disponible por ahora.</p>
      </div>
    </>
  );
}
