"use client";

import Link from "next/link";
import { useState } from "react";
import type { PreviewCategory } from "@/lib/preview/demo-data";
import { Shot } from "./Shot";

// Índice editorial de categorías: filas tipográficas numeradas; en desktop la
// foto de la fila activa aparece a la derecha. En móvil es un riel de fotos.
export function CategoryIndex({ items }: { items: (PreviewCategory & { count: number })[] }) {
  const [active, setActive] = useState(0);
  return (
    <>
      <div className="hidden grid-cols-12 gap-8 md:grid">
        <ol className="col-span-7 border-t border-(--pdr-line)">
          {items.map((c, i) => (
            <li key={c.slug}>
              <Link href={`/preview/tienda/${c.slug}`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}
                className={`pdr-index-row flex items-baseline gap-6 border-b border-(--pdr-line) py-6 ${active === i ? "text-(--pdr-gold)" : ""}`}>
                <span className="pdr-num w-8 text-xs text-(--pdr-sand)">0{i + 1}</span>
                <span className="pdr-serif text-6xl leading-none lg:text-7xl">{c.name}</span>
                <span className="ml-auto hidden text-sm text-(--pdr-sand) lg:block">{c.blurb}</span>
                <span className="pdr-num text-xs text-(--pdr-sand)">{c.count}</span>
              </Link>
            </li>
          ))}
        </ol>
        <div className="relative col-span-5">
          <div className="sticky top-28 aspect-[4/5]">
            {items.map((c, i) => (
              <Shot key={c.slug} src={c.image} alt="" kind={c.slug === "navidad" ? "season" : "category"} sizes="40vw"
                className={`absolute inset-0 transition-opacity duration-500 ${active === i ? "opacity-100" : "opacity-0"}`} />
            ))}
            <p className="pdr-serif absolute bottom-6 left-6 z-[1] text-3xl">{items[active].blurb}</p>
          </div>
        </div>
      </div>
      <div className="pdr-rail -mx-5 flex gap-3 overflow-x-auto px-5 md:hidden">
        {items.map((c, i) => (
          <Link key={c.slug} href={`/preview/tienda/${c.slug}`} className="group relative block aspect-[3/4] w-[62vw] shrink-0">
            <Shot src={c.image} alt="" kind={c.slug === "navidad" ? "season" : "category"} sizes="62vw" className="absolute inset-0" />
            <span className="absolute inset-x-4 bottom-4 z-[1] flex items-end justify-between">
              <span className="pdr-serif text-4xl leading-none">{c.name}</span>
              <span className="pdr-num text-xs text-(--pdr-sand)">0{i + 1}</span>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
