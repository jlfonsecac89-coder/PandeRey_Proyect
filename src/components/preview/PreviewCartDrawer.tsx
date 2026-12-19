"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { campaignDayLabel, formatPrice, pickupSlots, productBySlug, stores } from "@/lib/preview/demo-data";
import { usePreviewCart } from "./PreviewCart";

const choice = (on: boolean) =>
  `min-h-14 rounded-2xl border px-4 py-2 text-left text-[15px] transition-[background-color,border-color,color] duration-300 ${
    on ? "border-(--ink) bg-(--ink) text-(--paper)" : "border-(--line) bg-(--paper) hover:border-(--ink)"
  }`;

export function CartLines({ size = "sm" }: { size?: "sm" | "lg" }) {
  const { lines, setQty } = usePreviewCart();
  return (
    <ul className="divide-y divide-(--line)">
      {lines.map((l) => {
        const p = productBySlug(l.slug);
        if (!p) return null;
        const img = size === "lg" ? "h-24 w-24 md:h-28 md:w-28" : "h-16 w-16";
        return (
          <li key={l.key} className="flex gap-4 py-4">
            <Link href={`/preview/producto/${p.slug}`} className={`relative shrink-0 overflow-hidden rounded-[10px] bg-(--paper-2) ${img}`}>
              <Image src={p.image} alt="" fill sizes="112px" className="object-cover" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3">
                <Link href={`/preview/producto/${p.slug}`} className={`truncate transition-colors hover:text-(--accent) ${size === "lg" ? "pdr-serif text-[1.5rem]" : "text-[15px]"}`}>{p.name}</Link>
                <span className="pdr-num whitespace-nowrap text-[15px]">{formatPrice(p.price * l.qty)}</span>
              </div>
              {(l.variant || l.day) && (
                <p className="text-[13px] text-(--mute)">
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

export function PickupChooser() {
  const { lines, store, setStore, slot, setSlot } = usePreviewCart();
  const hasCampaign = lines.some((l) => l.day);
  const onlyCampaign = lines.length > 0 && lines.every((l) => l.day);
  return (
    <div className="flex flex-col gap-6">
      <fieldset>
        <legend className="mb-3 text-[14px] text-(--mute)">Entrega</legend>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" aria-pressed="true" className={choice(true)}>
            Retiro en tienda
            <span className="block text-[12px] opacity-70">Sin costo</span>
          </button>
          <button type="button" disabled aria-disabled="true" className="min-h-14 cursor-not-allowed rounded-2xl border border-dashed border-(--line) px-4 py-2 text-left text-[15px] text-(--mute)">
            Despacho
            <span className="block text-[12px]">No disponible por ahora</span>
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 flex items-center gap-2 text-[14px] text-(--mute)">Sucursal <span className="pdr-sim">por confirmar</span></legend>
        <div className="grid grid-cols-2 gap-2">
          {stores.map((s) => (
            <button key={s.id} type="button" aria-pressed={store === s.id} onClick={() => setStore(s.id)} className={choice(store === s.id)}>
              {s.name}
              <span className="block text-[12px] opacity-70">{s.note}</span>
            </button>
          ))}
        </div>
      </fieldset>
      {hasCampaign && (
        <p className="rounded-xl bg-(--paper) px-4 py-3 text-[13px] leading-relaxed text-(--mute)">
          El Pan de Jamón se retira el día que elegiste para cada línea.
        </p>
      )}
      {!onlyCampaign && (
        <fieldset>
          <legend className="mb-3 flex items-center gap-2 text-[14px] text-(--mute)">Horario de retiro <span className="pdr-sim">simulado</span></legend>
          <div className="flex flex-wrap gap-2">
            {pickupSlots.map((s) => (
              <button key={s} type="button" aria-pressed={slot === s} onClick={() => setSlot(s)} className="pdr-chip pdr-num min-h-11">
                {s}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[12px] text-(--mute)">Demostración de UX: no reserva cupo. Los horarios reales los define cada sucursal.</p>
        </fieldset>
      )}
    </div>
  );
}

export function PreviewCartDrawer() {
  const { lines, total, open, setOpen } = usePreviewCart();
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

  return (
    <div inert={!open} className={`fixed inset-0 z-50 overflow-hidden ${open ? "visible" : "invisible"}`}>
      <button type="button" aria-label="Cerrar pedido" tabIndex={-1} onClick={() => setOpen(false)}
        className={`absolute inset-0 bg-[#141210]/35 backdrop-blur-[6px] transition-opacity duration-500 ${open ? "opacity-100" : "opacity-0"}`} />
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="pdr-drawer-title"
        className={`absolute inset-y-2 right-2 flex w-[calc(100%-1rem)] max-w-[440px] flex-col overflow-hidden rounded-[22px] bg-(--paper) shadow-[0_30px_80px_-20px_rgba(20,18,16,0.45)] outline-none transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] ${open ? "translate-x-0" : "translate-x-[calc(100%+1rem)]"}`}>
        <div className="flex h-20 items-center justify-between border-b border-(--line) px-6">
          <h2 id="pdr-drawer-title" className="pdr-serif text-[2rem]">Tu pedido</h2>
          <button type="button" onClick={() => setOpen(false)} className="pdr-btn pdr-ghost min-h-10 px-4 text-[14px]">Cerrar</button>
        </div>
        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-5 px-6">
            <p className="pdr-serif text-[2.25rem] leading-tight">Todavía no elegiste nada.</p>
            <p className="text-[15px] text-(--mute)">Empieza por lo de todos los días o encarga tu Pan de Jamón.</p>
            <Link href="/preview/tienda" className="pdr-btn pdr-cta min-h-12">Ver la carta →</Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6">
              <CartLines />
              <Link href="/preview/tienda" className="pdr-link mt-2 inline-block text-[14px] text-(--accent)">Seguir comprando →</Link>
            </div>
            <div className="flex flex-col gap-4 border-t border-(--line) bg-(--paper-2) px-6 py-5">
              <div className="flex items-baseline justify-between">
                <span className="text-[14px] text-(--mute)">Subtotal</span>
                <span className="pdr-num text-[1.35rem] font-medium">{formatPrice(total)}</span>
              </div>
              <Link href="/preview/carrito" className="pdr-btn pdr-cta min-h-13 w-full">Revisar y elegir retiro →</Link>
              <p className="text-[12px] text-(--mute)">Retiro en tienda sin costo. Despacho a domicilio no disponible por ahora.</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function MobileCartBar() {
  const { count, total, setOpen } = usePreviewCart();
  const path = usePathname();
  if (!count || path.startsWith("/preview/carrito") || path.startsWith("/preview/producto")) return null;
  return (
    <div className="pdr-frost fixed inset-x-0 bottom-0 z-30 p-3 md:hidden">
      <button type="button" onClick={() => setOpen(true)} className="pdr-btn pdr-cta pdr-bump min-h-12 w-full justify-between">
        <span>Ver pedido · {count}</span>
        <span className="pdr-num">{formatPrice(total)}</span>
      </button>
    </div>
  );
}
