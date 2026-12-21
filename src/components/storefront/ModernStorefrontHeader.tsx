"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, ShoppingBag, User, X } from "lucide-react";
import { useCart } from "@/lib/cart/CartContext";
import { Logo } from "@/components/storefront/Logo";

const NAV_LINKS = [
  { label: "Inicio", href: "/" },
  { label: "Especialidades", href: "/#especialidades" },
  { label: "Navidad", href: "/#navidad" },
  { label: "Seguimiento", href: "/seguimiento" },
  { label: "Visítanos", href: "/#visitanos" },
];

export function ModernStorefrontHeader({ isAuthenticated }: { isAuthenticated: boolean }) {
  const { itemCount, openCart } = useCart();
  const [sheet, setSheet] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [activeSection, setActiveSection] = useState<string>("");
  const path = usePathname();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSheet(false);
  }, [path]);

  useEffect(() => {
    const updateProgress = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0);
      if (path === "/" && window.scrollY < 260) {
        setActiveSection("");
      }
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    return () => window.removeEventListener("scroll", updateProgress);
  }, [path]);

  useEffect(() => {
    if (path !== "/") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveSection("");
      return;
    }
    const ids = ["especialidades", "navidad", "visitanos"];
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(`/#${entry.target.id}`);
          }
        }
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: 0.01 },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [path]);

  const inShop = path.startsWith("/tienda");

  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent">
        <div
          className="h-full bg-[#D4AF37] transition-[width] duration-150 ease-out"
          style={{ width: `${scrollPct}%` }}
        />
      </div>
      <div className="relative z-40 px-3 pt-2.5 md:px-6">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3">
          <Link href="/" className="shrink-0 transition-transform duration-300 hover:scale-[1.03]" aria-label="Pan de Rey, inicio">
            <Logo iconClassName="h-[78px] w-[78px] sm:h-[96px] sm:w-[96px] lg:h-[120px] lg:w-[120px]" />
          </Link>

          <header className="flex h-[54px] items-center justify-between gap-3 rounded-full border border-[#2E2820] bg-[#141412]/90 px-2.5 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.85)] backdrop-blur">
            <nav aria-label="Secciones" className="hidden items-center gap-1 pl-1 text-[13.5px] lg:flex">
              {NAV_LINKS.map((l) => {
                const isActive =
                  path === "/"
                    ? l.href === "/"
                      ? activeSection === ""
                      : activeSection === l.href
                    : path === l.href;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={`rounded-full px-3 py-1.5 transition-colors hover:bg-white/10 hover:text-[#D4AF37] ${
                      isActive ? "bg-[#D4AF37]/15 font-medium text-[#D4AF37]" : "text-[#F5F1E6]/85"
                    }`}
                  >
                    {l.label}
                  </Link>
                );
              })}
              <Link
                href="/tienda"
                aria-current={inShop ? "page" : undefined}
                className={`ml-1 rounded-full border px-4 py-1.5 font-semibold transition-colors ${
                  inShop
                    ? "border-[#D4AF37] bg-[#D4AF37] text-[#0B0B0B]"
                    : "border-[#D4AF37]/70 bg-[#D4AF37]/15 text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B0B0B]"
                }`}
              >
                Tienda
              </Link>
            </nav>

            <div className="flex items-center gap-1.5">
              <Link
                href={isAuthenticated ? "/cuenta" : "/auth/login"}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#2E2820] px-3 text-[13px] font-medium text-[#F5F1E6] transition-colors hover:border-[#D4AF37]"
              >
                <User className="h-4 w-4 text-[#D4AF37]" />
                <span className="hidden sm:inline">{isAuthenticated ? "Mi cuenta" : "Iniciar sesión"}</span>
              </Link>
              <button
                type="button"
                onClick={openCart}
                className="inline-flex h-9 items-center gap-2 rounded-full bg-[#F5F1E6] pl-3.5 pr-1.5 text-[13px] font-semibold text-[#0B0B0B] transition-transform active:scale-95"
              >
                <ShoppingBag className="h-4 w-4" />
                <span className="max-sm:sr-only">Pedido</span>
                <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#D4AF37] px-1.5 text-[12px] font-semibold text-[#0B0B0B]">
                  {itemCount}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSheet(true)}
                aria-label="Menú"
                aria-expanded={sheet}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#F5F1E6] hover:bg-white/10 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>
          </header>
        </div>
      </div>

      {sheet && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú móvil">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setSheet(false)} />
          <div className="fixed inset-y-0 right-0 w-72 border-l border-[#2E2820] bg-[#0B0B0B] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2E2820] pb-4">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Pan de Rey</span>
              <button type="button" onClick={() => setSheet(false)} aria-label="Cerrar menú" className="rounded-full p-1 text-[#F5F1E6] hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-5 flex flex-col gap-2">
              {NAV_LINKS.map((l) => (
                <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm text-[#F5F1E6] hover:bg-[#161616] hover:text-[#D4AF37]">
                  {l.label}
                </Link>
              ))}
              <Link href="/tienda" className="mt-2 rounded-full bg-[#D4AF37] px-4 py-2 text-center text-sm font-semibold text-[#0B0B0B]">
                Ir a la Tienda
              </Link>
              <Link href={isAuthenticated ? "/cuenta" : "/auth/login"} className="rounded-full border border-[#2E2820] px-4 py-2 text-center text-sm text-[#F5F1E6]">
                {isAuthenticated ? "Mi cuenta" : "Iniciar sesión"}
              </Link>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
