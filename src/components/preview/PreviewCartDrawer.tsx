"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { campaignDayLabel, formatPrice, pickupSlots, productBySlug, stores } from "@/lib/preview/demo-data";
import { usePreviewCart } from "./PreviewCart";

export function CartLines({ size = "sm" }: { size?: "sm" | "lg" }) {
  const { lines, setQty } = usePreviewCart();
  return (
    <ul className="divide-y divide-(--pdr-line)">
      {lines.map((l) => {
        const p = productBySlug(l.slug);
        if (!p) return null;
        const img = size === "lg" ? "h-24 w-24 md:h-28 md:w-28" : "h-16 w-16";
        return (
          <li key={l.key} className="flex gap-4 py-4">
            <Link href={`/preview/producto/${p.slug}`} className={`relative shrink-0 overflow-hidden bg-(--pdr-warm) ${img}`}>
              <Image src={p.image} alt="" fill sizes="112px" className="object-cover" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3">
                <Link href={`/preview/producto/${p.slug}`} className={`truncate hover:text-(--pdr-gold) ${size === "lg" ? "pdr-serif text-2xl" : "text-sm"}`}>{p.name}</Link>
                <span className="pdr-num whitespace-nowrap text-sm">{formatPrice(p.price * l.qty)}</span>
              </div>
              {(l.variant || l.day) && (
                <p className="text-xs text-(--pdr-sand)">
                  {l.variant}
                  {l.variant && l.day ? " · " : ""}
                  {l.day && <>Retiro {campaignDayLabel(l.day)}</>}
                </p>
              )}
              {p.demoPrice && <p className="text-[11px] text-(--pdr-sand)/80">Precio demo</p>}
              <div className="mt-auto flex items-center gap-3 pt-1">
                <div className="inline-flex items-center border border-(--pdr-line)">
                  <button type="button" onClick={() => setQty(l.key, l.qty - 1)} aria-label={`Quitar uno de ${p.name}`} className="h-9 w-9 hover:text-(--pdr-gold)">−</button>
                  <span className="pdr-num w-7 text-center text-sm" aria-live="polite">{l.qty}</span>
                  <button type="button" onClick={() => setQty(l.key, l.qty + 1)} aria-label={`Agregar uno de ${p.name}`} className="h-9 w-9 hover:text-(--pdr-gold)">+</button>
                </div>
                <button type="button" onClick={() => setQty(l.key, 0)} className="text-xs text-(--pdr-sand) underline-offset-4 hover:text-(--pdr-ivory) hover:underline">Quitar</button>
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
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="pdr-eyebrow mb-3 text-(--pdr-sand)">Entrega</legend>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" aria-pressed="true" className="min-h-14 border border-(--pdr-gold) px-3 text-left text-sm">
            Retiro en tienda
            <span className="block text-xs text-(--pdr-sand)">Sin costo</span>
          </button>
          <button type="button" disabled aria-disabled="true" className="min-h-14 cursor-not-allowed border border-dashed border-(--pdr-line) px-3 text-left text-sm text-(--pdr-sand)">
            Despacho
            <span className="block text-xs">No disponible por ahora</span>
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend className="pdr-eyebrow mb-3 flex items-center gap-2 text-(--pdr-sand)">Sucursal <span className="pdr-sim">por confirmar</span></legend>
        <div className="grid grid-cols-2 gap-2">
          {stores.map((s) => (
            <button key={s.id} type="button" aria-pressed={store === s.id} onClick={() => setStore(s.id)}
              className={`min-h-14 border px-3 text-left text-sm transition-colors ${store === s.id ? "border-(--pdr-ivory) bg-(--pdr-ivory) text-(--pdr-black)" : "border-(--pdr-line) hover:border-(--pdr-sand)"}`}>
              {s.name}
              <span className={`block text-[11px] ${store === s.id ? "text-(--pdr-black)/70" : "text-(--pdr-sand)"}`}>{s.note}</span>
            </button>
          ))}
        </div>
      </fieldset>
      {hasCampaign && (
        <p className="border-l-2 border-(--pdr-gold) pl-3 text-xs leading-relaxed text-(--pdr-sand)">
          El Pan de Jamón se retira el día que elegiste para cada línea.
        </p>
      )}
      {!onlyCampaign && (
        <fieldset>
          <legend className="pdr-eyebrow mb-3 flex items-center gap-2 text-(--pdr-sand)">Horario de retiro <span className="pdr-sim">simulado</span></legend>
          <div className="grid grid-cols-3 gap-2">
            {pickupSlots.map((s) => (
              <button key={s} type="button" aria-pressed={slot === s} onClick={() => setSlot(s)}
                className={`min-h-11 border text-sm transition-colors ${slot === s ? "border-(--pdr-gold) text-(--pdr-gold)" : "border-(--pdr-line) hover:border-(--pdr-sand)"}`}>
                {s}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-(--pdr-sand)/80">Demostración de UX: no reserva cupo. Los horarios reales los define cada sucursal.</p>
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
    <div inert={!open} className={`fixed inset-0 z-50 ${open ? "visible" : "invisible"}`}>
      <button type="button" aria-label="Cerrar pedido" tabIndex={-1} onClick={() => setOpen(false)}
        className={`absolute inset-0 bg-black/70 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="pdr-drawer-title"
        className={`absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col border-l border-(--pdr-line) bg-(--pdr-warm) outline-none transition-transform duration-400 ease-[cubic-bezier(.2,.8,.2,1)] ${open ? "translate-x-0" : "translate-x-full"}`}>
        <div className="flex h-20 items-center justify-between border-b border-(--pdr-line) px-6">
          <h2 id="pdr-drawer-title" className="pdr-serif text-3xl">Tu pedido</h2>
          <button type="button" onClick={() => setOpen(false)} className="h-11 px-2 text-sm text-(--pdr-sand) hover:text-(--pdr-ivory)">Cerrar</button>
        </div>
        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-5 px-6">
            <p className="pdr-serif text-4xl leading-tight">Todavía no elegiste nada.</p>
            <p className="text-sm text-(--pdr-sand)">Empieza por lo de todos los días o encarga tu Pan de Jamón.</p>
            <Link href="/preview/tienda" className="pdr-cta min-h-12">Ir a la tienda</Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6">
              <CartLines />
              <Link href="/preview/tienda" className="pdr-link mt-2 inline-block text-sm text-(--pdr-gold)">Seguir comprando →</Link>
            </div>
            <div className="flex flex-col gap-4 border-t border-(--pdr-line) px-6 py-5">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-(--pdr-sand)">Subtotal</span>
                <span className="pdr-num text-xl">{formatPrice(total)}</span>
              </div>
              <Link href="/preview/carrito" className="pdr-cta min-h-14">Revisar y elegir retiro</Link>
              <p className="text-[11px] text-(--pdr-sand)">Retiro en tienda sin costo. Despacho a domicilio no disponible por ahora.</p>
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
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-(--pdr-line) bg-(--pdr-black)/95 p-3 backdrop-blur md:hidden">
      <button type="button" onClick={() => setOpen(true)} className="pdr-cta min-h-13 w-full justify-between">
        <span>Ver pedido · {count}</span>
        <span className="pdr-num">{formatPrice(total)}</span>
      </button>
    </div>
  );
}
