"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PreviewSeal } from "@/components/preview/PreviewSeal";
import { INITIAL_ADMIN_ORDERS, INITIAL_ADMIN_PRODUCTS } from "@/lib/preview/admin-demo-data";

const NAV_ITEMS = [
  { href: "/preview/admin", label: "Dashboard", badge: null },
  { href: "/preview/admin/pedidos", label: "Pedidos y Comandas", badge: "2 por imprimir" },
  { href: "/preview/admin/productos", label: "Catálogo y Productos", badge: null },
  { href: "/preview/admin/campanas", label: "Agenda Navidad", badge: "Activa" },
  { href: "/preview/admin/marketing", label: "Marketing y Clientes", badge: null },
  { href: "/preview/admin/configuracion", label: "Configuración", badge: null },
];

export function AdminPreviewShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setMobileNav(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const routes = NAV_ITEMS.filter((n) => !q || n.label.toLowerCase().includes(q)).map((n) => ({
      type: "Sección",
      title: n.label,
      sub: n.href,
      href: n.href,
    }));
    const orders = INITIAL_ADMIN_ORDERS.filter(
      (o) => !q || o.orderNumber.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q),
    )
      .slice(0, 3)
      .map((o) => ({
        type: "Pedido",
        title: `${o.orderNumber} · ${o.customer}`,
        sub: `${o.status} · ${o.pickupTime}`,
        href: "/preview/admin/pedidos",
      }));
    const products = INITIAL_ADMIN_PRODUCTS.filter(
      (p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q),
    )
      .slice(0, 3)
      .map((p) => ({
        type: "Producto",
        title: `${p.name} (${p.sku})`,
        sub: p.category,
        href: "/preview/admin/productos",
      }));
    return [...routes, ...orders, ...products].slice(0, 8);
  }, [query]);

  // Las 3 propuestas visuales tienen su propio sidebar y barra superior para comparativa limpia
  if (
    path.startsWith("/preview/admin/obrador") ||
    path.startsWith("/preview/admin/atelier") ||
    path.startsWith("/preview/admin/reyos")
  ) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen bg-[#0B0B0B] text-[#FFFFFF] print:block print:bg-white print:text-black">
      {/* Sidebar Desktop */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#2E2820] bg-[#12100D] lg:flex print:hidden">
        <div className="flex items-center justify-between border-b border-[#2E2820] px-5 py-4">
          <Link href="/preview/admin" className="flex items-center gap-3">
            <PreviewSeal size={46} variant="clean" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">CMS · OMS</p>
              <p className="text-[13px] font-medium text-[#F5F1E6]">Panel v2</p>
            </div>
          </Link>
        </div>

        <nav aria-label="Menú CMS" className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const active = path === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-[13.5px] transition-colors ${
                  active
                    ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]"
                    : "text-[#F5F1E6]/85 hover:bg-[#1C1915] hover:text-[#FFFFFF]"
                }`}
              >
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                      active ? "bg-[#0B0B0B]/15 text-[#0B0B0B]" : "bg-[#D4AF37]/15 text-[#D4AF37]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-[#2E2820] p-4 text-[12.5px]">
          <Link
            href="/preview/modern"
            className="flex items-center justify-between rounded-xl border border-[#A3835B]/45 bg-[#1C1915] px-3.5 py-2.5 font-medium text-[#F5F1E6] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37]"
          >
            <span>Ver tienda mockup</span>
            <span aria-hidden>↗</span>
          </Link>
          <div className="px-1">
            <p className="font-medium text-[#FFFFFF]">José Fonseca</p>
            <p className="text-[11.5px] text-[#B2A996]">Administrador · San Diego 699</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#2E2820] bg-[#0B0B0B]/95 px-4 backdrop-blur-md md:px-8 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNav(true)}
              aria-label="Abrir menú"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#2E2820] bg-[#1C1915] text-[#FFFFFF] lg:hidden"
            >
              ☰
            </button>
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="flex h-10 items-center gap-3 rounded-xl border border-[#2E2820] bg-[#1C1915] px-3.5 text-[13px] text-[#B2A996] transition-colors hover:border-[#D4AF37]/60 hover:text-[#FFFFFF]"
            >
              <span>Buscar pedido, producto o ir a…</span>
              <kbd className="hidden rounded border border-[#2E2820] bg-[#0B0B0B] px-1.5 py-0.5 font-mono text-[11px] text-[#D4AF37] sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/preview/admin/pedidos?tab=cierre"
              className="hidden rounded-full border border-[#A3835B]/50 bg-[#1C1915] px-3.5 py-1.5 text-[12.5px] font-medium text-[#F5F1E6] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37] sm:inline-flex"
            >
              Cierre diario
            </Link>
            <Link
              href="/preview/admin/productos?nuevo=1"
              className="inline-flex h-9 items-center rounded-full bg-[#D4AF37] px-4 text-[12.5px] font-semibold text-[#0B0B0B] transition-colors hover:bg-[#F5F1E6]"
            >
              + Nuevo producto
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 print:p-0">{children}</main>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileNav && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setMobileNav(false)} />
          <div className="relative flex h-full w-72 flex-col border-r border-[#2E2820] bg-[#12100D] p-4">
            <div className="mb-4 flex items-center justify-between border-b border-[#2E2820] pb-3">
              <PreviewSeal size={44} variant="clean" />
              <button type="button" onClick={() => setMobileNav(false)} className="h-9 w-9 rounded-full bg-[#1C1915] text-[#FFFFFF]">✕</button>
            </div>
            <nav className="flex-1 space-y-1">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileNav(false)}
                  className={`block rounded-xl px-3.5 py-2.5 text-[14px] ${
                    path === item.href ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "text-[#F5F1E6]"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <Link href="/preview/modern" className="mt-4 rounded-xl border border-[#2E2820] bg-[#1C1915] px-4 py-2.5 text-center text-[13px] text-[#D4AF37]">
              Ver tienda mockup ↗
            </Link>
          </div>
        </div>
      )}

      {/* Command Palette (Ctrl+K) */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-xs" onClick={() => setCmdOpen(false)} />
          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[#A3835B]/60 bg-[#1C1915] shadow-2xl">
            <div className="flex items-center border-b border-[#2E2820] px-4">
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar PDR-000124, Torta, Campañas…"
                className="h-12 w-full bg-transparent text-[14px] text-[#FFFFFF] placeholder:text-[#B2A996] focus:outline-none"
              />
              <button type="button" onClick={() => setCmdOpen(false)} className="text-[12px] text-[#B2A996] hover:text-[#FFFFFF]">Esc</button>
            </div>
            <ul className="max-h-80 divide-y divide-[#2E2820] overflow-y-auto">
              {searchResults.map((r, idx) => (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => {
                      setCmdOpen(false);
                      setQuery("");
                      router.push(r.href);
                    }}
                    className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-[#0B0B0B]"
                  >
                    <div>
                      <p className="text-[13.5px] font-medium text-[#FFFFFF]">{r.title}</p>
                      <p className="text-[12px] text-[#B2A996]">{r.sub}</p>
                    </div>
                    <span className="rounded-full border border-[#2E2820] px-2.5 py-0.5 text-[11px] text-[#D4AF37]">{r.type}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
