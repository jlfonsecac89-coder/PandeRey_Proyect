"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice, type PreviewProduct } from "@/lib/preview/demo-data";
import { usePreviewCart } from "./PreviewCart";
import { Shot } from "./Shot";

export function AddButton({ p, className = "" }: { p: PreviewProduct; className?: string }) {
  const { add, lines } = usePreviewCart();
  const [justAdded, setJustAdded] = useState(false);
  const inCart = lines.filter((l) => l.slug === p.slug).reduce((s, l) => s + l.qty, 0);
  const href = `/preview/producto/${p.slug}`;

  if (!p.available)
    return <p className={`flex min-h-11 items-center justify-center border border-dashed border-(--pdr-line) px-3 text-[13px] text-(--pdr-sand) ${className}`}>No disponible por ahora</p>;
  if (p.campaign)
    return <Link href={href} className={`pdr-ghost min-h-11 text-sm ${className}`}>Elegir día de retiro</Link>;
  return (
    <button type="button"
      onClick={() => {
        add(p.slug, 1);
        setJustAdded(true);
        window.setTimeout(() => setJustAdded(false), 1400);
      }}
      className={`min-h-11 border px-4 text-sm transition-colors ${justAdded ? "border-(--pdr-gold) bg-(--pdr-gold) text-(--pdr-black)" : "border-(--pdr-line) hover:border-(--pdr-gold) hover:text-(--pdr-gold)"} ${className}`}>
      <span aria-live="polite">{justAdded ? "Agregado al pedido" : inCart ? `Agregar otro · ${inCart} en tu pedido` : "Agregar"}</span>
    </button>
  );
}

function Price({ p, big }: { p: PreviewProduct; big?: boolean }) {
  return (
    <span className="flex flex-col items-end">
      <span className={`pdr-num whitespace-nowrap ${big ? "text-lg" : "text-sm"}`}>{formatPrice(p.price)}</span>
      {p.demoPrice && <span className="text-[10px] text-(--pdr-sand)">precio demo</span>}
    </span>
  );
}

// Tres composiciones: "tile" (grilla), "feature" (protagonista, ocupa más),
// "row" (lista horizontal, pensada para móvil). No una sola tarjeta repetida.
export function ProductCard({ p, variant = "tile", priority }: { p: PreviewProduct; variant?: "tile" | "feature" | "row"; priority?: boolean }) {
  const href = `/preview/producto/${p.slug}`;

  if (variant === "row")
    return (
      <article className="group flex gap-4 border-b border-(--pdr-line) py-4">
        <Link href={href} className="relative block aspect-square w-28 shrink-0">
          <Shot src={p.image} alt={p.name} sizes="112px" sold={!p.available} className="absolute inset-0" badge={false} />
          {!p.available && <span className="absolute inset-x-0 bottom-0 z-[3] bg-(--pdr-black)/80 py-1 text-center text-[10px] tracking-wider">AGOTADO</span>}
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-start justify-between gap-3">
            <Link href={href} className="pdr-serif text-2xl leading-tight hover:text-(--pdr-gold)">{p.name}</Link>
            <Price p={p} />
          </div>
          <p className="line-clamp-2 text-xs text-(--pdr-sand)">{p.description}</p>
          <AddButton p={p} className="mt-auto self-start" />
        </div>
      </article>
    );

  if (variant === "feature")
    return (
      <article className="group flex flex-col gap-5">
        <Link href={href} className="relative block aspect-[4/5]">
          <Shot src={p.image} alt={p.name} sizes="(max-width: 768px) 100vw, 40vw" priority={priority} sold={!p.available} className="absolute inset-0" />
          {p.tag && <span className="absolute left-3 top-3 z-[3] bg-(--pdr-black) px-2.5 py-1 text-[11px] text-(--pdr-gold)">{p.tag}</span>}
          {!p.available && <span className="absolute inset-x-0 bottom-0 z-[3] bg-(--pdr-black)/80 py-2 text-center text-xs tracking-wider text-(--pdr-ivory)">AGOTADO · ejemplo</span>}
        </Link>
        <div className="grid gap-4 md:grid-cols-2 md:items-end">
          <div className="flex flex-col gap-2">
            <Link href={href} className="pdr-serif text-5xl leading-[0.95] hover:text-(--pdr-gold) md:text-6xl">{p.name}</Link>
            <p className="max-w-sm text-sm leading-relaxed text-(--pdr-sand)">{p.description}</p>
          </div>
          <div className="flex items-center gap-4">
            <Price p={p} big />
            <AddButton p={p} className="flex-1" />
          </div>
        </div>
      </article>
    );

  return (
    <article className="group flex min-w-0 flex-col gap-3">
      <Link href={href} className="relative block aspect-[4/5]">
        <Shot src={p.image} alt={p.name} sizes="(max-width: 768px) 70vw, (max-width: 1024px) 33vw, 25vw" priority={priority} sold={!p.available} className="absolute inset-0" />
        {p.tag && <span className="absolute left-3 top-3 z-[3] bg-(--pdr-black) px-2.5 py-1 text-[11px] text-(--pdr-gold)">{p.tag}</span>}
          {!p.available && <span className="absolute inset-x-0 bottom-0 z-[3] bg-(--pdr-black)/80 py-2 text-center text-xs tracking-wider text-(--pdr-ivory)">AGOTADO · ejemplo</span>}
      </Link>
      <div className="flex items-start justify-between gap-3">
        <Link href={href} className="pdr-serif min-w-0 text-2xl leading-tight hover:text-(--pdr-gold)">{p.name}</Link>
        <Price p={p} />
      </div>
      <AddButton p={p} />
    </article>
  );
}
