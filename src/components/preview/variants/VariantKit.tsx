"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { campaignDayLabel, formatPrice, productBySlug, stores, type PreviewProduct } from "@/lib/preview/demo-data";
import type { PreviewLine } from "../PreviewCart";
import { usePreviewCart } from "../PreviewCart";
import { PreviewSeal } from "../PreviewSeal";

// Piezas compartidas por las tres direcciones comparativas.
// Misma geometría comercial (tarjeta 1:1, grilla 2/3/4, carrito lateral y carrusel controlado),
// sobre fondo oscuro #0B0B0B y acento dorado #D4AF37.

type IconProps = { className?: string };
const svg = (d: React.ReactNode, cls = "h-4 w-4") => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cls}>{d}</svg>
);
export const PlusIcon = ({ className }: IconProps) => svg(<path d="M12 5v14M5 12h14" />, className);
export const CheckIcon = ({ className }: IconProps) => svg(<path d="M5 12.5l4.2 4.2L19 7" />, className);
export const BagIcon = ({ className }: IconProps) => svg(<><path d="M5 8h14l-1.2 12H6.2L5 8z" /><path d="M9 8V6.5a3 3 0 016 0V8" /></>, className);
export const SearchIcon = ({ className }: IconProps) => svg(<><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></>, className);
export const ArrowIcon = ({ className }: IconProps) => svg(<path d="M5 12h14M13 6l6 6-6 6" />, className);
export const ChevronIcon = ({ className }: IconProps) => svg(<path d="M9 6l6 6-6 6" />, className);
export const MenuIcon = ({ className }: IconProps) => svg(<path d="M4 8h16M4 16h16" />, className);
export const CloseIcon = ({ className }: IconProps) => svg(<path d="M6 6l12 12M18 6L6 18" />, className);

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useAdd(slug: string) {
  const { add, lines } = usePreviewCart();
  const [done, setDone] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const inCart = lines.filter((l) => l.slug === slug).reduce((a, l) => a + l.qty, 0);
  function go(qty = 1, openDrawer = false) {
    add(slug, qty, { openDrawer });
    setDone(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(false), 1400);
  }
  return { go, done, inCart };
}

export function CartCount({ className = "" }: { className?: string }) {
  const { count } = usePreviewCart();
  const [bump, setBump] = useState(0);
  const prev = useRef(count);
  useEffect(() => {
    if (count > prev.current) setBump((b) => b + 1);
    prev.current = count;
  }, [count]);
  return <span key={bump} className={`pdr-num ${bump ? "pdr-bump" : ""} ${className}`}>{count}</span>;
}

// Barra fina dorada superior que indica progreso de lectura/scroll (técnica 21st.dev).
export function ScrollProgress() {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setPct(h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent">
      <div className="h-full bg-(--accent) transition-[width] duration-150 ease-out" style={{ width: `${pct}%` }} />
    </div>
  );
}

// Tarjeta comercial invariante compartida por Editorial, Modern y Curated.
// Mantiene exactamente 1:1 en imagen, alturas uniformes y posición fija de precio + botón.
export type VariantFlavor = "editorial" | "modern" | "curated";

export function SharedProductCard({
  p,
  base,
  flavor,
  priority,
}: {
  p: PreviewProduct;
  base: string;
  flavor: VariantFlavor;
  priority?: boolean;
}) {
  const { add, setQty, lines } = usePreviewCart();
  const [imgIdx, setImgIdx] = useState(0);
  const href = `${base}/producto/${p.slug}`;
  const gallery = p.images && p.images.length > 1 ? p.images : [p.image];
  const hasGallery = gallery.length > 1;
  const hasOptions = Boolean(p.optionGroups && p.optionGroups.length > 0);
  const inCart = lines.filter((l) => l.slug === p.slug).reduce((sum, l) => sum + l.qty, 0);
  const simpleKey = `${p.slug}||`;

  return (
    <article className={`pv-card pv-card--${flavor} group`}>
      <div className="pv-card-img">
        <Link href={href} className="block h-full w-full">
          <Image
            src={gallery[imgIdx]}
            alt={`${p.name} (foto IA provisional)`}
            fill
            sizes="(max-width: 639px) 46vw, (max-width: 1023px) 30vw, 24vw"
            priority={priority}
            className={`object-cover ${p.available ? "" : "grayscale brightness-75"}`}
          />
        </Link>
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-75 transition-opacity duration-300 group-hover:opacity-50" />

        <div className="pointer-events-none absolute left-2 top-2 z-10 flex flex-col gap-1">
          {p.campaign && (
            <span className="rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#0B0B0B]">
              Por encargo
            </span>
          )}
          {!p.campaign && p.tag && p.available && (
            <span className="rounded-full border border-[#A3835B]/60 bg-[#0B0B0B]/90 px-2.5 py-0.5 text-[11px] font-medium text-[#F5F1E6]">
              {p.tag}
            </span>
          )}
          {!p.available && (
            <span className="rounded-full border border-[#A3835B]/50 bg-[#0B0B0B]/90 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#F5F1E6]">
              No disponible
            </span>
          )}
        </div>

        {inCart > 0 ? (
          <span className="pointer-events-none absolute right-2 top-2 z-10 rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B0B0B]">
            {inCart} en pedido
          </span>
        ) : hasGallery ? (
          <span className="pointer-events-none absolute right-2 top-2 z-10 rounded-full bg-[#0B0B0B]/80 px-2 py-0.5 text-[10.5px] font-medium text-[#F5F1E6]">
            {imgIdx + 1}/{gallery.length}
          </span>
        ) : null}

        {hasGallery && (
          <div className="absolute inset-x-2 bottom-2 z-20 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setImgIdx((n) => (n - 1 + gallery.length) % gallery.length); }}
              aria-label={`Foto anterior de ${p.name}`}
              className="inline-flex h-6 w-6 rotate-180 items-center justify-center rounded-full bg-[#0B0B0B]/75 text-[#FFFFFF] opacity-90 transition hover:bg-[#D4AF37] hover:text-[#0B0B0B] md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronIcon className="h-3.5 w-3.5" />
            </button>
            <div className="flex items-center gap-1 rounded-full bg-[#0B0B0B]/70 px-2 py-1">
              {gallery.map((g, k) => (
                <button
                  key={g + k}
                  type="button"
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setImgIdx(k); }}
                  aria-label={`Ver foto ${k + 1} de ${p.name}`}
                  className={`h-1.5 rounded-full transition-all ${k === imgIdx ? "w-3.5 bg-[#D4AF37]" : "w-1.5 bg-[#FFFFFF]/55 hover:bg-[#FFFFFF]"}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setImgIdx((n) => (n + 1) % gallery.length); }}
              aria-label={`Siguiente foto de ${p.name}`}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0B0B0B]/75 text-[#FFFFFF] opacity-90 transition hover:bg-[#D4AF37] hover:text-[#0B0B0B] md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <h3 className="pv-card-title line-clamp-2 min-h-[2.6em] text-[15px] md:text-[16px]">
          <Link href={href} className="transition-colors hover:text-(--accent)">
            {p.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-1 text-[12.5px] text-(--mute)">{p.description}</p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div className="min-w-0 leading-tight">
            <span className="pdr-num block text-[16px] font-semibold text-(--ink)">{formatPrice(p.price)}</span>
            <span className="block truncate text-[11px] text-(--mute)">
              {hasOptions ? "Con opciones" : p.demoPrice ? "precio ejemplo" : "por unidad"}
            </span>
          </div>

          {p.campaign ? (
            <Link href={href} className="pv-card-btn">
              Encargar
            </Link>
          ) : hasOptions ? (
            <Link href={href} className="pv-card-btn">
              Opciones
            </Link>
          ) : p.available ? (
            inCart > 0 ? (
              <div className="inline-flex h-9 items-center rounded-full border border-[#D4AF37] bg-[#0B0B0B] px-1 text-[#FFFFFF]">
                <button
                  type="button"
                  onClick={() => setQty(simpleKey, inCart - 1)}
                  aria-label={`Quitar uno de ${p.name}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[15px] font-semibold transition-colors hover:bg-[#D4AF37] hover:text-[#0B0B0B]"
                >
                  −
                </button>
                <span className="pdr-num w-6 text-center text-[13px] font-semibold text-[#D4AF37]" aria-live="polite">
                  {inCart}
                </span>
                <button
                  type="button"
                  onClick={() => add(p.slug, 1)}
                  aria-label={`Agregar uno más de ${p.name}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[15px] font-semibold transition-colors hover:bg-[#D4AF37] hover:text-[#0B0B0B]"
                >
                  +
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => add(p.slug, 1)}
                aria-label={`Agregar ${p.name} al pedido`}
                className="pv-card-btn"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>Agregar</span>
              </button>
            )
          ) : (
            <span className="text-[12px] text-(--mute)">Agotado</span>
          )}
        </div>
      </div>
    </article>
  );
}

// Carrusel único controlado de novedades y campañas (altura acotada, pausa en hover/focus, WCAG AA).
export type CarouselSlide = {
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  ctaLabel: string;
  ctaHref: string;
  badge?: string;
};

export function CampaignCarousel({
  slides,
  titleClass = "pv-h2",
  compact = false,
}: {
  slides: CarouselSlide[];
  titleClass?: string;
  compact?: boolean;
}) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length <= 1 || reduced()) return;
    const t = window.setTimeout(() => setIdx((n) => (n + 1) % slides.length), 6000);
    return () => window.clearTimeout(t);
  }, [idx, paused, slides.length]);

  const current = slides[idx];

  return (
    <section
      aria-label="Novedades y campaña"
      className="relative overflow-hidden rounded-2xl border border-[#A3835B]/45 bg-[#1C1915]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className={`grid md:grid-cols-12 ${compact ? "min-h-[190px] md:h-[220px]" : "min-h-[320px] md:h-[380px]"}`}>
        <div className={`relative z-10 flex flex-col justify-between md:col-span-6 ${compact ? "gap-3 p-5 md:p-6" : "gap-5 p-6 md:p-9"}`}>
          <div>
            <p className="inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-wider text-[#D4AF37]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D4AF37]" />
              {current.eyebrow}
            </p>
            <h2 className={`${titleClass} mt-1.5 text-[#FFFFFF] ${compact ? "text-[1.35rem]! md:text-[1.6rem]!" : ""}`}>{current.title}</h2>
            <p className={`mt-1.5 max-w-[44ch] leading-snug text-[#F5F1E6]/85 ${compact ? "line-clamp-2 text-[13.5px]" : "text-[15px]"}`}>{current.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link href={current.ctaHref} className="pdr-btn pdr-cta min-h-11">
              {current.ctaLabel}
              <ArrowIcon className="pdr-arrow h-4 w-4" />
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIdx((n) => (n - 1 + slides.length) % slides.length)}
                aria-label="Slide anterior"
                className="inline-flex h-9 w-9 rotate-180 items-center justify-center rounded-full border border-[#A3835B]/50 text-[#FFFFFF] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B0B0B]"
              >
                <ChevronIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIdx((n) => (n + 1) % slides.length)}
                aria-label="Siguiente slide"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#A3835B]/50 text-[#FFFFFF] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B0B0B]"
              >
                <ChevronIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="relative min-h-[210px] overflow-hidden md:col-span-6 md:min-h-full">
          {slides.map((s, k) => (
            <div
              key={s.image + s.title}
              data-on={k === idx}
              aria-hidden={k !== idx}
              className={`pvm-slide absolute inset-0 ${k === idx ? "opacity-100" : "pointer-events-none opacity-0"}`}
            >
              <Image src={s.image} alt={s.title} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
            </div>
          ))}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1C1915] via-[#1C1915]/25 to-transparent max-md:bg-gradient-to-t max-md:from-[#1C1915] max-md:via-transparent" />
          {current.badge && (
            <span className="absolute right-3 top-3 rounded-full bg-[#0B0B0B]/85 px-3 py-1 text-[11px] font-medium text-[#F5F1E6]">
              {current.badge}
            </span>
          )}
        </div>
      </div>

      {/* Indicadores inferiores con progreso */}
      <div className="flex gap-1.5 border-t border-[#2E2820] bg-[#0B0B0B]/70 px-6 py-2.5">
        {slides.map((s, k) => (
          <button
            key={s.title}
            type="button"
            onClick={() => setIdx(k)}
            aria-label={`Ir a ${s.title}`}
            aria-pressed={k === idx}
            className="group relative h-1.5 flex-1 overflow-hidden rounded-full bg-[#2E2820]"
          >
            {k === idx && (
              <span
                key={`${idx}-${paused}`}
                className={`block h-full bg-[#D4AF37] ${paused ? "w-full" : "pvm-progress w-full"}`}
              />
            )}
          </button>
        ))}
      </div>
    </section>
  );
}

export function VariantLines({ base, thumb = "h-16 w-16 rounded-[10px]", nameClass = "text-[15px]" }: { base: string; thumb?: string; nameClass?: string }) {
  const { lines, setQty } = usePreviewCart();
  return (
    <ul className="divide-y divide-(--line)">
      {lines.map((l) => {
        const p = productBySlug(l.slug);
        if (!p) return null;
        return (
          <li key={l.key} className="flex gap-4 py-4">
            <Link href={`${base}/producto/${p.slug}`} className={`relative shrink-0 overflow-hidden bg-(--paper-2) ${thumb}`}>
              <Image src={p.image} alt="" fill sizes="112px" className="object-cover" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3">
                <Link href={`${base}/producto/${p.slug}`} className={`truncate transition-colors hover:text-(--accent) ${nameClass}`}>{p.name}</Link>
                <span className="pdr-num whitespace-nowrap text-[14px] text-(--accent)">{formatPrice(p.price * l.qty)}</span>
              </div>
              {(l.variant || l.day) && (
                <p className="text-[12.5px] text-(--mute)">
                  {l.variant}
                  {l.variant && l.day ? " · " : ""}
                  {l.day && <>Retiro {campaignDayLabel(l.day)}</>}
                </p>
              )}
              {p.demoPrice && <p className="text-[12px] text-(--mute)">Precio de ejemplo</p>}
              <div className="mt-auto flex items-center gap-3 pt-1">
                <div className="pdr-stepper pdr-stepper-sm">
                  <button type="button" onClick={() => setQty(l.key, l.qty - 1)} aria-label={`Quitar uno de ${p.name}`}>−</button>
                  <span className="pdr-num w-7 text-center text-[14px]" aria-live="polite">{l.qty}</span>
                  <button type="button" onClick={() => setQty(l.key, l.qty + 1)} aria-label={`Agregar uno de ${p.name}`}>+</button>
                </div>
                <button type="button" onClick={() => setQty(l.key, 0)} className="pdr-link min-h-9 text-[13px] text-(--mute)">Quitar</button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function VariantDrawer({ base, shape = "edge", titleClass = "text-[1.5rem] font-semibold", cta = "pdr-btn pdr-cta" }: { base: string; shape?: "edge" | "float"; titleClass?: string; cta?: string }) {
  const { lines, total, open, setOpen, clear } = usePreviewCart();
  const panel = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const path = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [path, setOpen]);

  useEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement as HTMLElement;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      returnTo.current?.focus?.();
    };
  }, [open, setOpen]);

  const float = shape === "float";
  return (
    <div inert={!open} className={`fixed inset-0 z-50 overflow-hidden ${open ? "visible" : "invisible"}`}>
      <button type="button" aria-label="Cerrar pedido" tabIndex={-1} onClick={() => setOpen(false)}
        className={`absolute inset-0 bg-black/60 backdrop-blur-[5px] transition-opacity duration-500 ${open ? "opacity-100" : "opacity-0"}`} />
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="pv-drawer-title"
        className={`absolute flex flex-col overflow-hidden bg-(--paper) text-(--ink) outline-none transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] ${
          float ? "inset-y-2 right-2 w-[calc(100%-1rem)] max-w-[420px] rounded-[22px] border border-(--line)" : "inset-y-0 right-0 w-full max-w-[420px] border-l border-(--line)"
        } ${open ? "translate-x-0" : "translate-x-[calc(100%+1rem)]"}`}>
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-(--line) px-6">
          <h2 id="pv-drawer-title" className={titleClass}>Tu pedido</h2>
          <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar" className="inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-(--paper-2)"><CloseIcon /></button>
        </div>
        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-4 px-6">
            <p className="text-[15px] text-(--mute)">Todavía no elegiste nada.</p>
            <Link href={`${base}/tienda`} className={`${cta} min-h-11`}>Ver la tienda</Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6"><VariantLines base={base} /></div>
            <div className="flex flex-col gap-3 border-t border-(--line) bg-(--paper-2) px-6 py-5">
              <div className="flex items-baseline justify-between">
                <span className="text-[14px] text-(--mute)">Subtotal (IVA incluido)</span>
                <span className="pdr-num text-[1.25rem] font-semibold text-(--accent)">{formatPrice(total)}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => clear()}
                  className="min-h-12 rounded-full border border-(--line) px-4 text-[13px] font-medium text-(--mute) transition-colors hover:border-(--accent) hover:text-(--ink)"
                >
                  Vaciar
                </button>
                <Link href={`${base}/carrito`} className={`${cta} min-h-12 flex-1`}>Ir al checkout</Link>
              </div>
              <p className="text-[12px] text-(--mute)">Retiro en tienda sin costo. Despacho a domicilio no disponible por ahora.</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Genera intervalos de 15 minutos entre 09:00 y 20:00
const PICKUP_SLOTS_15M: string[] = (() => {
  const slots: string[] = [];
  for (let h = 9; h <= 19; h++) {
    for (const m of [0, 15, 30, 45]) {
      slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    }
  }
  slots.push("20:00");
  return slots;
})();

const emptySubCart = () => () => {};
function readLoggedUser(): { name: string; email: string; phone: string } | null {
  try {
    const raw = localStorage.getItem("pdr-preview-user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function VariantCart({ base, titleClass, boxClass = "rounded-2xl bg-(--paper-2) border border-(--line)", cta = "pdr-btn pdr-cta" }: {
  base: string; titleClass: string; boxClass?: string; cta?: string; thumb?: string; nameClass?: string;
}) {
  const { lines, total, count, store, setStore, setQty, clear } = usePreviewCart();
  const hydrated = useSyncExternalStore(emptySubCart, () => true, () => false);
  const [userOverride, setUserOverride] = useState<{ name: string; email: string; phone: string } | null | undefined>(undefined);
  const loggedUser = userOverride !== undefined ? userOverride : hydrated ? readLoggedUser() : null;

  const todayStr = new Date().toISOString().split("T")[0];
  const [authChoice, setAuthChoice] = useState<"guest" | "login" | "register">("guest");
  const [loginEmail, setLoginEmail] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [pickupDate, setPickupDate] = useState(todayStr);
  const [pickupHour, setPickupHour] = useState(PICKUP_SLOTS_15M[4]); // 10:00 por defecto
  const [paymentMethod, setPaymentMethod] = useState<"mercadopago" | "sucursal">("mercadopago");
  const [postRegistered, setPostRegistered] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; pct: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [tried, setTried] = useState(false);

  const [done, setDone] = useState<null | {
    total: number;
    neto: number;
    iva: number;
    subtotal: number;
    discount: number;
    coupon: string | null;
    lines: PreviewLine[];
    whenLabel: string;
    paymentMethod: "mercadopago" | "sucursal";
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    wasLoggedIn: boolean;
  }>(null);

  const activeName = loggedUser ? loggedUser.name : guestName;
  const activeEmail = loggedUser ? loggedUser.email : guestEmail;
  const activePhone = loggedUser ? loggedUser.phone : guestPhone;

  const hasOnlyCampaign = lines.length > 0 && lines.every((l) => Boolean(l.day));
  const missingContact = !activeName.trim() || !activeEmail.trim() || !activePhone.trim();

  const discount = appliedCoupon ? Math.round((total * appliedCoupon.pct) / 100) : 0;
  const finalTotal = Math.max(0, total - discount);
  const neto = Math.round(finalTotal / 1.19);
  const iva = finalTotal - neto;

  function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    if (code === "NAVIDAD10") {
      setAppliedCoupon({ code, pct: 10 });
      setCouponMsg("Cupón NAVIDAD10 aplicado (10% de descuento simulado).");
    } else if (code === "PAN15") {
      setAppliedCoupon({ code, pct: 15 });
      setCouponMsg("Cupón PAN15 aplicado (15% de descuento simulado).");
    } else {
      setAppliedCoupon(null);
      setCouponMsg("Código no válido en el mockup. Prueba NAVIDAD10 o PAN15.");
    }
  }

  if (done)
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center py-6 text-center">
        <PreviewSeal size={76} variant="clean" />
        <p className="mt-4 inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.18em] text-(--accent)">
          Confirmación <span className="pdr-sim">simulación</span>
        </p>
        <h1 className={`${titleClass} mt-1`}>Pedido sellado</h1>
        <p className="mt-2 text-[14.5px] text-(--mute)">
          Tu pedido fue confirmado. Te esperamos en <strong className="text-(--ink)">{stores.find((s) => s.id === store)?.name}</strong>.
        </p>

        {/* Recibo con borde punteado dorado, fiel al diseño de producción */}
        <div className="mt-6 w-full space-y-4 rounded-2xl border border-dashed border-(--accent-aged)/75 bg-(--paper-2) p-5 text-left text-[13.5px] sm:p-6">
          <div className="space-y-2 border-b border-(--line) pb-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-(--mute)">N° de pedido</span>
              <span className="pdr-num font-mono text-[13.5px] font-semibold text-(--accent)">PDR-000124</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-(--mute)">Código de retiro en mesón</span>
              <span className="pdr-num rounded-full bg-(--accent) px-2.5 py-0.5 font-mono text-[12px] font-semibold text-(--on-accent)">482910</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-(--mute)">Retira</span>
              <span className="text-right text-(--ink)">{done.guestName}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-(--mute)">Medio de pago</span>
              <span className="text-right text-(--ivory)">
                {done.paymentMethod === "mercadopago" ? "Mercado Pago (simulado)" : "Pagar en sucursal"}
              </span>
            </div>
          </div>

          <ul className="divide-y divide-(--line) border-b border-(--line) pb-3">
            {done.lines.map((l) => {
              const p = productBySlug(l.slug)!;
              const unit = p.price + (l.extraPrice ?? 0);
              return (
                <li key={l.key} className="flex justify-between gap-4 py-2.5">
                  <span>
                    <strong className="pdr-num">{l.qty}×</strong> {p.name}{l.variant ? ` · ${l.variant}` : ""}
                    <span className="block text-[12px] text-(--mute)">Retiro {l.day ? campaignDayLabel(l.day) : done.whenLabel}</span>
                  </span>
                  <span className="pdr-num shrink-0 text-(--ink)">{formatPrice(unit * l.qty)} <span className="text-[11px] text-(--mute)">+ IVA</span></span>
                </li>
              );
            })}
          </ul>

          <div className="space-y-1.5">
            <div className="flex justify-between text-(--mute)"><span>Neto</span><span className="pdr-num">{formatPrice(done.neto)}</span></div>
            <div className="flex justify-between text-(--mute)"><span>IVA (19%)</span><span className="pdr-num">{formatPrice(done.iva)}</span></div>
            <div className="flex justify-between text-(--mute)"><span>Subtotal</span><span className="pdr-num">{formatPrice(done.subtotal)}</span></div>
            {done.discount > 0 && (
              <div className="flex justify-between text-(--accent)"><span>Total descuentos ({done.coupon})</span><span className="pdr-num">−{formatPrice(done.discount)}</span></div>
            )}
            <div className="flex items-baseline justify-between border-t border-(--line) pt-2.5">
              <span className="font-semibold text-(--ink)">{done.paymentMethod === "mercadopago" ? "Total pagado" : "Total a pagar en sucursal"}</span>
              <span className="pdr-num text-[1.25rem] font-semibold text-(--accent)">{formatPrice(done.total)}</span>
            </div>
          </div>
        </div>

        <p className="mt-4 max-w-[46ch] text-[12.5px] leading-relaxed text-(--mute)">
          Te llegará un email con tu orden de compra ({done.guestEmail}). Cuando retires tu pedido en tienda te entregamos la boleta impresa.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href={`${base}/seguimiento`} className={`${cta} min-h-11 px-6`}>
            Seguir mi pedido
          </Link>
          <Link href={`${base}/tienda`} className="inline-flex min-h-11 items-center rounded-full border border-(--line) px-5 text-[13.5px] font-medium text-(--ivory) hover:border-(--accent)">
            Volver a la tienda
          </Link>
        </div>

        {!done.wasLoggedIn && (
          <div className="mt-6 w-full rounded-2xl border border-(--accent-aged)/55 bg-(--paper-2) p-5 text-left">
            {postRegistered ? (
              <div className="space-y-2">
                <p className="text-[14px] font-semibold text-(--accent)">¡Cuenta creada en Pan de Rey Club!</p>
                <p className="text-[13px] text-(--mute)">Ya guardamos tus datos ({done.guestEmail}) para tus próximos pedidos y puntos.</p>
                <Link href={`${base}/cuenta`} className="inline-block text-[13.5px] font-medium text-(--ivory) underline underline-offset-4 hover:text-(--accent)">
                  Ir a Mi cuenta →
                </Link>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const u = { name: done.guestName, email: done.guestEmail, phone: done.guestPhone };
                  setUserOverride(u);
                  try { localStorage.setItem("pdr-preview-user", JSON.stringify(u)); } catch {}
                  setPostRegistered(true);
                }}
                className="space-y-3"
              >
                <p className="text-[14px] font-semibold text-(--ink)">¿Quieres completar tu registro con estos datos?</p>
                <p className="text-[13px] text-(--mute)">Define una contraseña para guardar tu historial, acumular puntos y recibir cupones.</p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="password"
                    required
                    placeholder="Elige una contraseña"
                    aria-label="Contraseña para completar registro"
                    className="min-h-10 flex-1 rounded-full border border-(--line) bg-(--paper) px-4 text-[13.5px] text-(--ink) placeholder:text-(--mute) focus:border-(--accent) focus:outline-none"
                  />
                  <button type="submit" className={`${cta} min-h-10 px-5 text-[13.5px]`}>
                    Completar registro
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    );

  if (!lines.length)
    return (
      <div className="flex flex-col items-start gap-5">
        <h1 className={titleClass}>Tu pedido está vacío.</h1>
        <p className="text-[15px] text-(--mute)">Empieza por la tienda o encarga tu Pan de Jamón para Navidad.</p>
        <div className="flex flex-wrap gap-3">
          <Link href={`${base}/tienda`} className={`${cta} min-h-11`}>Ver la tienda</Link>
          <Link href={`${base}/producto/pan-de-jamon`} className="pdr-btn pdr-ghost min-h-11">Pan de Jamón</Link>
        </div>
      </div>
    );

  return (
    <div className="grid gap-10 md:grid-cols-12 md:gap-8">
      {/* Columna izquierda: Pasos limpios de Checkout */}
      <div className="min-w-0 space-y-6 md:col-span-7">
        <h1 className={titleClass}>Finalizar compra</h1>

        {/* Paso 1: Identificación y datos para retiro */}
        <div className="rounded-2xl border border-(--line) bg-(--paper-2) p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[15.5px] font-semibold text-(--ink)">1. Cómo quieres comprar</h2>
            <span className="text-[12px] text-(--accent)">{loggedUser ? "Sesión iniciada" : "Elige una opción"}</span>
          </div>

          {loggedUser ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-(--accent-aged)/50 bg-(--paper) p-4">
              <div>
                <p className="text-[14.5px] font-semibold text-(--ink)">{loggedUser.name}</p>
                <p className="text-[13px] text-(--mute)">{loggedUser.email} · {loggedUser.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUserOverride(null);
                  try { localStorage.removeItem("pdr-preview-user"); } catch {}
                }}
                className="rounded-full border border-(--line) px-3.5 py-1.5 text-[12.5px] text-(--ivory) hover:border-(--accent)"
              >
                Usar otra cuenta / Invitado
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-1.5 rounded-full border border-(--line) bg-(--paper) p-1">
                {([
                  ["guest", "Invitado"],
                  ["login", "Iniciar sesión"],
                  ["register", "Registrarme"],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setAuthChoice(key)}
                    className={`min-h-9 rounded-full text-[12.5px] font-medium transition-colors sm:text-[13px] ${
                      authChoice === key ? "bg-(--accent) font-semibold text-(--on-accent)" : "text-(--mute) hover:text-(--ink)"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {authChoice === "login" ? (
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="tu@correo.cl"
                      aria-label="Correo"
                      className="min-h-10 rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) focus:border-(--accent) focus:outline-none"
                    />
                    <input
                      type="password"
                      placeholder="Contraseña"
                      aria-label="Contraseña"
                      className="min-h-10 rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) focus:border-(--accent) focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const u = { name: "Camila Rojas", email: loginEmail.trim() || "camila@ejemplo.cl", phone: "+56 9 8765 4321" };
                        setUserOverride(u);
                        try { localStorage.setItem("pdr-preview-user", JSON.stringify(u)); } catch {}
                      }}
                      className="pdr-btn pdr-cta min-h-10 px-5 text-[13px]"
                    >
                      Entrar y cargar mis datos
                    </button>
                    <span className="text-[12px] text-(--mute)">Simulación rápida</span>
                  </div>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-[12.5px] text-(--mute) sm:col-span-2">
                    <span>Nombres completos *</span>
                    <input
                      type="text"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Ej. Camila Rojas"
                      className="min-h-10 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) focus:border-(--accent) focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1 text-[12.5px] text-(--mute)">
                    <span>Correo electrónico *</span>
                    <input
                      type="email"
                      required
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="tu@correo.cl"
                      className="min-h-10 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) focus:border-(--accent) focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1 text-[12.5px] text-(--mute)">
                    <span>Teléfono / WhatsApp *</span>
                    <input
                      type="tel"
                      required
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="+56 9 1234 5678"
                      className="min-h-10 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) focus:border-(--accent) focus:outline-none"
                    />
                  </label>
                  {authChoice === "register" && (
                    <label className="space-y-1 text-[12.5px] text-(--mute) sm:col-span-2">
                      <span>Crea tu contraseña *</span>
                      <input
                        type="password"
                        placeholder="Mínimo 8 caracteres"
                        className="min-h-10 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) focus:border-(--accent) focus:outline-none"
                      />
                    </label>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Paso 2: Sucursal, Fecha calendario (hoy por defecto) y Horario en intervalos de 15 min */}
        <div className="space-y-4 rounded-2xl border border-(--line) bg-(--paper-2) p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[15.5px] font-semibold text-(--ink)">2. Sucursal, fecha y hora de retiro</h2>
            <span className="text-[12px] text-(--accent)">Retiro en tienda · sin costo</span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {stores.map((s) => {
              const active = store === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStore(s.id)}
                  aria-pressed={active}
                  className={`rounded-xl border p-3.5 text-left transition-colors ${
                    active ? "border-(--accent) bg-(--accent) text-(--on-accent)" : "border-(--line) bg-(--paper) text-(--ivory) hover:border-(--accent)/60"
                  }`}
                >
                  <p className="text-[13.5px] font-semibold">{s.name}</p>
                  <p className={`text-[12px] ${active ? "text-(--on-accent)/80" : "text-(--mute)"}`}>{s.note}</p>
                </button>
              );
            })}
          </div>

          {!hasOnlyCampaign && (
            <div className="grid gap-4 border-t border-(--line) pt-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-[12.5px] text-(--mute)">
                <span>Fecha de retiro (hoy por defecto)</span>
                <input
                  type="date"
                  min={todayStr}
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value || todayStr)}
                  className="min-h-11 w-full rounded-xl border border-(--line) bg-(--paper) px-3.5 text-[14px] text-(--ink) [color-scheme:dark] focus:border-(--accent) focus:outline-none"
                />
              </label>

              <label className="space-y-1.5 text-[12.5px] text-(--mute)">
                <span>Horario disponible (cada 15 min)</span>
                <select
                  value={pickupHour}
                  onChange={(e) => setPickupHour(e.target.value)}
                  className="pvc-select min-h-11 w-full rounded-xl!"
                >
                  {PICKUP_SLOTS_15M.map((slotLabel) => (
                    <option key={slotLabel} value={slotLabel}>
                      {slotLabel} hrs
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </div>

        {/* Paso 3: Medio de pago */}
        <div className="space-y-3 rounded-2xl border border-(--line) bg-(--paper-2) p-5 sm:p-6">
          <h2 className="text-[15.5px] font-semibold text-(--ink)">3. Medio de pago</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setPaymentMethod("mercadopago")}
              aria-pressed={paymentMethod === "mercadopago"}
              className={`rounded-xl border p-4 text-left transition-colors ${
                paymentMethod === "mercadopago"
                  ? "border-(--accent) bg-(--accent)/15 text-(--ink)"
                  : "border-(--line) bg-(--paper) text-(--ivory) hover:border-(--accent)/60"
              }`}
            >
              <p className="text-[14px] font-semibold text-(--accent)">Mercado Pago</p>
              <p className="mt-1 text-[12px] text-(--mute)">Tarjeta de débito, crédito o prepago en línea.</p>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod("sucursal")}
              aria-pressed={paymentMethod === "sucursal"}
              className={`rounded-xl border p-4 text-left transition-colors ${
                paymentMethod === "sucursal"
                  ? "border-(--accent) bg-(--accent)/15 text-(--ink)"
                  : "border-(--line) bg-(--paper) text-(--ivory) hover:border-(--accent)/60"
              }`}
            >
              <p className="text-[14px] font-semibold text-(--accent)">Pagar en sucursal</p>
              <p className="mt-1 text-[12px] text-(--mute)">Paga con tarjeta o efectivo al retirar tu pedido.</p>
            </button>
          </div>
        </div>

        <Link href={`${base}/tienda`} className="pdr-link inline-block text-[14px] text-(--accent)">← Seguir comprando</Link>
      </div>

      {/* Columna derecha: Resumen compacto CON edición de cantidad + IVA + descuentos */}
      <aside className="min-w-0 md:col-span-5">
        <div className={`flex flex-col gap-5 p-5 sm:p-6 md:sticky md:top-24 ${boxClass}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-semibold text-(--ink)">Resumen de compra</h2>
            <button
              type="button"
              onClick={() => clear()}
              className="rounded-full border border-(--line) px-3 py-1 text-[12px] font-medium text-(--mute) transition-colors hover:border-(--accent) hover:text-(--ink)"
            >
              Vaciar
            </button>
          </div>

          {/* Productos compactos con ajuste de cantidad inline */}
          <ul className="divide-y divide-(--line) border-y border-(--line)">
            {lines.map((l) => {
              const p = productBySlug(l.slug);
              if (!p) return null;
              return (
                <li key={l.key} className="flex items-center gap-3 py-3">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-(--paper)">
                    <Image src={p.image} alt="" fill sizes="48px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium text-(--ink)">{p.name}</p>
                    {(l.variant || l.day) && (
                      <p className="truncate text-[11.5px] text-(--mute)">
                        {l.variant}{l.variant && l.day ? " · " : ""}{l.day ? campaignDayLabel(l.day) : ""}
                      </p>
                    )}
                    <div className="mt-1 flex items-center gap-2">
                      <div className="inline-flex items-center rounded-full border border-(--line) bg-(--paper)">
                        <button type="button" onClick={() => setQty(l.key, l.qty - 1)} aria-label={`Quitar uno de ${p.name}`} className="h-6 w-6 text-[13px] hover:text-(--accent)">−</button>
                        <span className="pdr-num w-5 text-center text-[12px]">{l.qty}</span>
                        <button type="button" onClick={() => setQty(l.key, l.qty + 1)} aria-label={`Agregar uno de ${p.name}`} className="h-6 w-6 text-[13px] hover:text-(--accent)">+</button>
                      </div>
                      <button type="button" onClick={() => setQty(l.key, 0)} className="text-[11.5px] text-(--mute) hover:text-(--ink)">Quitar</button>
                    </div>
                  </div>
                  <div className="text-right leading-tight">
                    <span className="pdr-num block text-[13.5px] font-semibold text-(--ink)">{formatPrice(p.price * l.qty)}</span>
                    <span className="text-[10.5px] text-(--mute)">+ IVA</span>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Cupón promocional */}
          <div>
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Código de cupón (ej. NAVIDAD10)"
                aria-label="Código de cupón"
                className="min-h-10 flex-1 rounded-full border border-(--line) bg-(--paper) px-4 text-[13.5px] text-(--ink) placeholder:text-(--mute) focus:border-(--accent) focus:outline-none"
              />
              {appliedCoupon ? (
                <button
                  type="button"
                  onClick={() => { setAppliedCoupon(null); setCouponInput(""); setCouponMsg(null); }}
                  className="min-h-10 rounded-full border border-(--line) px-4 text-[13px] font-medium text-(--ivory) hover:border-(--accent)"
                >
                  Quitar
                </button>
              ) : (
                <button type="submit" className="min-h-10 rounded-full border border-(--accent) px-4 text-[13px] font-semibold text-(--accent) transition-colors hover:bg-(--accent) hover:text-(--on-accent)">
                  Aplicar
                </button>
              )}
            </form>
            {couponMsg && (
              <p className={`mt-2 text-[12.5px] ${appliedCoupon ? "text-(--accent)" : "text-(--mute)"}`}>{couponMsg}</p>
            )}
          </div>

          <div className="flex flex-col gap-2 border-t border-(--line) pt-4 text-[13.5px]">
            <div className="flex justify-between"><span className="text-(--mute)">Neto</span><span className="pdr-num">{formatPrice(neto)}</span></div>
            <div className="flex justify-between"><span className="text-(--mute)">IVA (19%)</span><span className="pdr-num">{formatPrice(iva)}</span></div>
            <div className="flex justify-between"><span className="text-(--mute)">Subtotal ({count} unid.)</span><span className="pdr-num">{formatPrice(total)}</span></div>
            <div className="flex justify-between">
              <span className="text-(--mute)">Total descuentos</span>
              <span className={`pdr-num ${discount > 0 ? "font-semibold text-(--accent)" : "text-(--mute)"}`}>
                {discount > 0 ? `−${formatPrice(discount)}` : "$0"}
              </span>
            </div>
            <div className="flex justify-between"><span className="text-(--mute)">Retiro en tienda</span><span>Sin costo</span></div>
            <div className="mt-2 flex items-baseline justify-between border-t border-(--line) pt-3">
              <span className="font-semibold">Total</span>
              <span className="pdr-num text-[1.5rem] font-semibold text-(--accent)">{formatPrice(finalTotal)}</span>
            </div>
          </div>

          {tried && missingContact && (
            <p role="alert" className="text-[13.5px] text-(--accent)">
              Completa tu nombre, correo y teléfono (o inicia sesión) para coordinar el retiro.
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              setTried(true);
              if (missingContact) return;
              const wasLoggedIn = Boolean(loggedUser) || authChoice === "register";
              if (authChoice === "register" && !loggedUser) {
                const u = { name: activeName.trim(), email: activeEmail.trim(), phone: activePhone.trim() };
                setUserOverride(u);
                try { localStorage.setItem("pdr-preview-user", JSON.stringify(u)); } catch {}
              }
              const whenLabel = `${pickupDate === todayStr ? "Hoy" : pickupDate} · ${pickupHour} hrs`;
              setDone({
                total: finalTotal,
                neto,
                iva,
                subtotal: total,
                discount,
                coupon: appliedCoupon?.code ?? null,
                lines,
                whenLabel,
                paymentMethod,
                guestName: activeName.trim(),
                guestEmail: activeEmail.trim(),
                guestPhone: activePhone.trim(),
                wasLoggedIn,
              });
              clear();
              window.scrollTo({ top: 0 });
            }}
            className={`${cta} min-h-12 w-full`}
          >
            {paymentMethod === "mercadopago"
              ? `Pagar ${formatPrice(finalTotal)} con Mercado Pago · simulado`
              : `Confirmar pedido (pagar en sucursal) · ${formatPrice(finalTotal)}`}
          </button>
          <p className="text-[12px] leading-relaxed text-(--mute)">Mockup de flujo completo: no se realiza ningún cobro real ni se reserva stock.</p>
        </div>
      </aside>
    </div>
  );
}
