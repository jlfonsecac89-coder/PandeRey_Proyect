"use client";

import Link from "next/link";
import { formatPrice, type PreviewProduct } from "@/lib/preview/demo-data";
import { Shot } from "../../Shot";
import { E } from "../paths";
import { CheckIcon, PlusIcon, useAdd } from "../VariantKit";

// Pieza de revista: lámina con proporción propia, pie de foto con número de
// figura, nombre en serif y precio en cifras tabulares.
export function EditorialItem({ p, ratio, fig, sizes, priority, lead = false }: {
  p: PreviewProduct; ratio: string; fig: number; sizes: string; priority?: boolean; lead?: boolean;
}) {
  const { go, done, inCart } = useAdd(p.slug);
  const href = `${E}/producto/${p.slug}`;
  return (
    <article className="group flex min-w-0 flex-col">
      <Link href={href} className="block">
        <Shot src={p.image} alt={`${p.name} (foto IA provisional)`} sizes={sizes} priority={priority} sold={!p.available} className={`pve-plate w-full ${ratio}`} />
      </Link>
      <p className="pve-cap mt-2">fig. {fig} — {p.tag ?? (p.demoPrice ? "precio de ejemplo" : "")}</p>
      <div className="mt-3 flex items-baseline justify-between gap-4 border-t border-(--ink) pt-3">
        <h3 className={`pve-serif ${lead ? "text-[1.75rem] leading-[1.05] md:text-[2rem]" : "pve-name"}`}>
          <Link href={href} className="transition-colors hover:text-(--accent)">{p.name}</Link>
        </h3>
        <span className="pdr-num shrink-0 text-[15px]">{formatPrice(p.price)}</span>
      </div>
      <p className={`mt-1.5 max-w-[42ch] text-(--mute) ${lead ? "text-[15px]" : "text-[14px]"}`}>{p.description}</p>
      <div className="mt-3">
        {p.campaign ? (
          <Link href={href} className="pve-add">Elegir día de retiro →</Link>
        ) : !p.available ? (
          <span className="pve-cap italic">No disponible por ahora · estado de ejemplo</span>
        ) : (
          <button type="button" onClick={() => go()} data-done={done} className="pve-add" aria-label={`Añadir ${p.name} al pedido`}>
            {done ? <CheckIcon className="h-3.5 w-3.5" /> : <PlusIcon className="h-3.5 w-3.5" />}
            {done ? "Añadido" : inCart ? `Añadir otro · ${inCart} en pedido` : "Añadir"}
          </button>
        )}
      </div>
    </article>
  );
}
