"use client";

import Link from "next/link";
import { useState } from "react";
import { categories, formatPrice, productBySlug, products } from "@/lib/preview/demo-data";
import { ProductCard } from "./ProductCard";
import { Shot } from "./Shot";

// Tienda: descubrimiento primero. Filtro por categoría + búsqueda en vivo,
// la campaña como banda propia y no como una tarjeta más.
export function ShopBrowser() {
  const [cat, setCat] = useState("todo");
  const [q, setQ] = useState("");
  const jamon = productBySlug("pan-de-jamon")!;

  const term = q.trim().toLowerCase();
  const list = products
      .filter((p) => !p.campaign || term.length > 1)
      .filter((p) => term.length > 0 || cat === "todo" || p.category === cat)
      .filter((p) => !term || p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term))
      .sort((a, b) => Number(b.available) - Number(a.available));

  const chips = [{ slug: "todo", name: "Todo" }, ...categories.filter((c) => c.slug !== "navidad")];
  const showJamon = cat === "todo" && !term;

  return (
    <>
      <div className="sticky top-16 z-20 border-b border-(--pdr-line) bg-(--pdr-black)/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1312px] flex-col gap-3 px-5 py-3 md:flex-row md:items-center md:px-8">
          <div role="group" aria-label="Categorías" className="pdr-rail -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
            {chips.map((c) => (
              <button key={c.slug} type="button" aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)}
                className={`min-h-10 shrink-0 rounded-full border px-4 text-sm transition-colors ${cat === c.slug ? "border-(--pdr-gold) bg-(--pdr-gold) text-(--pdr-black)" : "border-(--pdr-line) hover:border-(--pdr-sand)"}`}>
                {c.name}
              </button>
            ))}
            <Link href="/preview/tienda/navidad" className="flex min-h-10 shrink-0 items-center rounded-full border border-dashed border-(--pdr-aged) px-4 text-sm text-(--pdr-gold) hover:border-(--pdr-gold)">
              Navidad
            </Link>
          </div>
          <label className="flex min-h-10 items-center gap-2 border-b border-(--pdr-line) md:ml-auto md:w-64">
            <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-(--pdr-sand)"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <span className="sr-only">Buscar</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar marraqueta, torta…" className="w-full bg-transparent text-sm outline-none placeholder:text-(--pdr-sand)/70" />
          </label>
        </div>
      </div>

      <div className="mx-auto max-w-[1312px] px-5 py-10 md:px-8 md:py-14">
        {showJamon && (
          <Link href="/preview/producto/pan-de-jamon" className="group mb-14 grid overflow-hidden border border-(--pdr-line) bg-(--pdr-warm) md:grid-cols-12">
            <Shot src={jamon.image} alt="Pan de Jamón (foto provisional)" kind="season" sizes="(max-width: 768px) 100vw, 40vw" className="aspect-[16/10] md:col-span-5 md:aspect-auto md:min-h-72" />
            <div className="flex flex-col justify-center gap-3 p-6 md:col-span-7 md:p-10">
              <p className="pdr-eyebrow text-(--pdr-gold)">Navidad · encargos hasta el 15 de diciembre</p>
              <p className="pdr-serif text-5xl leading-none md:text-6xl">Pan de Jamón</p>
              <p className="text-sm text-(--pdr-sand)">Tradicional o con queso crema · retiro 20–24 y 28–31 de diciembre</p>
              <p className="mt-2 flex items-center gap-4">
                <span className="pdr-num text-xl">{formatPrice(jamon.price)}</span>
                <span className="pdr-link text-sm text-(--pdr-gold)">Elegir día de retiro →</span>
              </p>
            </div>
          </Link>
        )}

        <div className="mb-6 flex items-baseline justify-between">
          <p className="text-sm text-(--pdr-sand)" aria-live="polite">{list.length} {list.length === 1 ? "producto" : "productos"}{term ? " · buscando en toda la tienda" : ""}</p>
          {(q || cat !== "todo") && (
            <button type="button" onClick={() => { setQ(""); setCat("todo"); }} className="text-sm text-(--pdr-gold) underline-offset-4 hover:underline">Limpiar filtros</button>
          )}
        </div>

        {list.length === 0 ? (
          <div className="flex flex-col items-start gap-4 border border-dashed border-(--pdr-line) p-10">
            <p className="pdr-serif text-4xl">No encontramos “{q}”.</p>
            <p className="text-sm text-(--pdr-sand)">Prueba con otra palabra o revisa todas las categorías.</p>
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-3 gap-x-6 gap-y-14 md:grid lg:grid-cols-4">
              {list.map((p, i) => (
                <ProductCard key={p.slug} p={p} priority={i < 4} />
              ))}
            </div>
            <div className="md:hidden">
              {list.map((p) => (
                <ProductCard key={p.slug} p={p} variant="row" />
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
