"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PreviewSeal } from "./PreviewSeal";
import { usePreviewCart } from "./PreviewCart";

const NAV = [
  { href: "/preview", label: "Inicio" },
  { href: "/preview/tienda", label: "Tienda" },
  { href: "/preview/tienda/navidad", label: "Navidad" },
  { href: "/preview#origen", label: "Nosotros" },
];

function isActive(path: string, href: string) {
  if (href.includes("#")) return false;
  if (href === "/preview") return path === "/preview";
  if (href === "/preview/tienda") return path.startsWith("/preview/tienda") && !path.startsWith("/preview/tienda/navidad") || path.startsWith("/preview/producto");
  return path.startsWith(href);
}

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
    <header
      className={`sticky top-0 z-40 border-b transition-[background-color,border-color] duration-300 ${
        compact ? "border-(--pdr-line) bg-(--pdr-black)/92 backdrop-blur-md" : "border-transparent bg-(--pdr-black)"
      }`}
    >
      <div className={`mx-auto flex max-w-[1312px] items-center gap-6 px-5 transition-[height] duration-300 md:px-8 ${compact ? "h-16" : "h-20"}`}>
        <Link href="/preview" aria-label="Pan de Rey, inicio" className="shrink-0">
          <PreviewSeal size={compact ? 48 : 64} />
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-8 md:flex">
          {NAV.map((n) => {
            const on = isActive(path, n.href);
            return (
              <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined}
                className={`pdr-link py-1 text-sm transition-colors ${on ? "text-(--pdr-gold)" : "text-(--pdr-ivory) hover:text-(--pdr-gold)"}`}>
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:gap-5">
          <p className="hidden text-xs text-(--pdr-sand) lg:block">Retiro en tienda · pago online</p>
          <button type="button" onClick={() => setOpen(true)} aria-label={`Abrir pedido, ${count} productos`}
            className="relative flex h-11 items-center gap-2.5 border border-(--pdr-line) px-4 text-sm transition-colors hover:border-(--pdr-gold)">
            <span className="hidden sm:inline">Tu pedido</span>
            <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="sm:hidden"><path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>
            <span key={bump} className={`pdr-num inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs ${count ? "bg-(--pdr-gold) text-(--pdr-black)" : "bg-(--pdr-raised) text-(--pdr-sand)"} ${bump ? "pdr-bump" : ""}`}>
              {count}
            </span>
          </button>
          <button ref={toggle} type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-controls="pdr-menu" aria-label={menu ? "Cerrar menú" : "Abrir menú"}
            className="flex h-11 w-11 items-center justify-center md:hidden">
            <span className="relative block h-3 w-5">
              <span className={`absolute left-0 h-px w-5 bg-current transition-transform duration-300 ${menu ? "top-1.5 rotate-45" : "top-0"}`} />
              <span className={`absolute left-0 h-px w-5 bg-current transition-transform duration-300 ${menu ? "top-1.5 -rotate-45" : "top-3"}`} />
            </span>
          </button>
        </div>
      </div>

    </header>
      {/* Menú móvil: pantalla completa, tipográfico, con su propio cierre */}
      <div id="pdr-menu" ref={panel} inert={!menu} role="dialog" aria-modal="true" aria-label="Menú"
        className={`fixed inset-0 z-[60] flex flex-col bg-(--pdr-black) px-6 pb-10 transition-[opacity,transform] duration-300 md:hidden ${
          menu ? "visible translate-y-0 opacity-100" : "invisible -translate-y-3 opacity-0"
        }`}>
        <div className="flex h-20 items-center justify-between">
          <Link href="/preview" onClick={() => setMenu(false)} aria-label="Pan de Rey, inicio"><PreviewSeal size={56} /></Link>
          <button type="button" onClick={() => setMenu(false)} className="flex h-11 items-center gap-2 px-1 text-sm text-(--pdr-sand)">
            Cerrar <span aria-hidden className="text-xl leading-none">×</span>
          </button>
        </div>
        <nav aria-label="Menú móvil" className="mt-4 flex flex-col">
          {NAV.map((n, i) => (
            <Link key={n.href} href={n.href} onClick={() => setMenu(false)}
              className="flex items-baseline gap-4 border-b border-(--pdr-line) py-5">
              <span className="pdr-num text-xs text-(--pdr-sand)">0{i + 1}</span>
              <span className="pdr-serif text-5xl leading-none">{n.label}</span>
            </Link>
          ))}
        </nav>
        <p className="mt-auto text-sm text-(--pdr-sand)">Retiro en tienda · pago online.<br />Despacho a domicilio: no disponible por ahora.</p>
      </div>
    </>
  );
}
