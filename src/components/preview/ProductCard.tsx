"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice, type PreviewProduct } from "@/lib/preview/demo-data";
import { usePreviewCart } from "./PreviewCart";
import { Shot } from "./Shot";

function PlusIcon() {
  return <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>;
}
function CheckIcon() {
  return <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
}

// Botón de agregar de la carta: píldora que confirma en su lugar ("Agregado")
// y luego muestra cuántos hay en el pedido.
export function AddButton({ p, compact = false }: { p: PreviewProduct; compact?: boolean }) {
  const { add, lines } = usePreviewCart();
  const [justAdded, setJustAdded] = useState(false);
  const inCart = lines.filter((l) => l.slug === p.slug).reduce((s, l) => s + l.qty, 0);

  if (!p.available) return <span className="text-[13px] text-(--mute)">No disponible</span>;
  if (p.campaign)
    return <Link href={`/preview/producto/${p.slug}`} className="pdr-plus">Elegir día <span aria-hidden>→</span></Link>;
  return (
    <button type="button" data-done={justAdded}
      onClick={() => {
        add(p.slug, 1);
        setJustAdded(true);
        window.setTimeout(() => setJustAdded(false), 1400);
      }}
      aria-label={`Agregar ${p.name} al pedido`}
      className="pdr-plus">
      {justAdded ? <CheckIcon /> : <PlusIcon />}
      <span aria-live="polite" className={compact ? "sr-only" : "max-sm:sr-only"}>{justAdded ? "Agregado" : inCart ? `${inCart} en pedido` : "Agregar"}</span>
    </button>
  );
}

// Dos composiciones: "row" (fila de la carta, con línea de puntos hasta el
// precio) y "plate" (lámina con nombre y precio, para rieles y relacionados).
export function ProductCard({ p, variant = "row", priority }: { p: PreviewProduct; variant?: "row" | "plate"; priority?: boolean }) {
  const href = `/preview/producto/${p.slug}`;

  if (variant === "plate")
    return (
      <article className="group flex min-w-0 flex-col gap-3">
        <Link href={href} className="relative block aspect-[4/5]">
          <Shot src={p.image} alt={p.name} sizes="(max-width: 768px) 62vw, 25vw" priority={priority} sold={!p.available} className="absolute inset-0" />
        </Link>
        <div className="flex items-baseline gap-2">
          <Link href={href} className="pdr-serif truncate text-[1.25rem] leading-tight hover:text-(--accent)">{p.name}</Link>
          <span className="pdr-leader" aria-hidden />
          <span className="pdr-num whitespace-nowrap text-[15px] font-medium">{formatPrice(p.price)}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          {p.demoPrice ? <span className="text-[13px] text-(--mute)">Precio de ejemplo</span> : <span />}
          <AddButton p={p} compact />
        </div>
      </article>
    );

  return (
    <article className="pdr-row group -mx-3 flex gap-4 rounded-2xl px-3 py-4 md:gap-6 md:py-5">
      <Link href={href} className="relative block h-[76px] w-[76px] shrink-0 md:h-[104px] md:w-[104px]" tabIndex={-1} aria-hidden>
        <Shot src={p.image} alt="" sizes="104px" priority={priority} sold={!p.available} badge={false} className="absolute inset-0 rounded-xl" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
        <div className="flex items-baseline gap-3">
          <Link href={href} className={`pdr-serif min-w-0 text-[1.125rem] leading-tight hover:text-(--accent) md:text-[1.375rem] ${p.available ? "" : "text-(--mute)"}`}>{p.name}</Link>
          <span className="pdr-leader hidden sm:block" aria-hidden />
          <span className="pdr-num ml-auto whitespace-nowrap text-[15px] font-medium md:text-[17px] sm:ml-0">{formatPrice(p.price)}</span>
        </div>
        <div className="flex items-end justify-between gap-4">
          <p className="line-clamp-2 max-w-[46ch] text-[14px] leading-snug text-(--mute)">
            {p.description}
            {p.demoPrice && <span className="whitespace-nowrap"> · precio de ejemplo</span>}
          </p>
          <div className="shrink-0"><AddButton p={p} /></div>
        </div>
      </div>
    </article>
  );
}
