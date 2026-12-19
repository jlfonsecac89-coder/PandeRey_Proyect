"use client";

import Link from "next/link";
import { useState } from "react";
import { categories, formatPrice, productBySlug, products } from "@/lib/preview/demo-data";
import { ProductCard } from "./ProductCard";
import { Shot } from "./Shot";

function SearchIcon() {
  return <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="shrink-0 text-(--mute)"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;
}

// La carta: índice de categorías fijo a la izquierda (escritorio) o chips
// fijos arriba (móvil), y el listado agrupado por categoría como una pizarra
// de precios. Búsqueda en vivo sobre toda la carta.
export function ShopBrowser() {
  const [cat, setCat] = useState("todo");
  const [q, setQ] = useState("");
  const jamon = productBySlug("pan-de-jamon")!;

  const term = q.trim().toLowerCase();
  const match = (p: (typeof products)[number]) => !term || p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term);
  const groups = categories
    .filter((c) => c.slug !== "navidad")
    .filter((c) => term.length > 0 || cat === "todo" || c.slug === cat)
    .map((c) => ({ c, items: products.filter((p) => p.category === c.slug && match(p)).sort((a, b) => Number(b.available) - Number(a.available)) }))
    .filter((g) => g.items.length);
  const total = groups.reduce((s, g) => s + g.items.length, 0);
  const showJamon = (cat === "todo" && !term) || (term.length > 1 && match(jamon));
  const chips = [{ slug: "todo", name: "Todo", count: products.filter((p) => !p.campaign).length }, ...categories.filter((c) => c.slug !== "navidad").map((c) => ({ slug: c.slug, name: c.name, count: products.filter((p) => p.category === c.slug).length }))];

  const search = (
    <label className="pdr-field w-full">
      <SearchIcon />
      <span className="sr-only">Buscar en la carta</span>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar marraqueta, torta…" className="w-full bg-transparent text-[16px] placeholder:text-(--mute)/75" />
      {q && <button type="button" onClick={() => setQ("")} className="text-[13px] text-(--mute) hover:text-(--ink)">Borrar</button>}
    </label>
  );

  return (
    <div className="mx-auto max-w-[1280px] px-5 pb-20 pt-8 md:px-10 md:pt-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 md:mb-10">
        <h1 className="pdr-serif pdr-title">La carta</h1>
        <p className="text-[14px] text-(--mute)" aria-live="polite">
          {total} {total === 1 ? "producto" : "productos"}{term ? " · buscando en toda la carta" : ""} · precios de ejemplo
        </p>
      </div>

      {/* Móvil: chips y búsqueda fijos bajo la cabecera */}
      <div className="pdr-frost sticky top-16 z-20 -mx-5 mb-4 flex flex-col gap-3 border-b border-(--line) px-5 py-3 md:hidden">
        <div role="group" aria-label="Categorías" className="pdr-rail -mx-5 flex gap-2 overflow-x-auto px-5">
          {chips.map((c) => (
            <button key={c.slug} type="button" aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)} className="pdr-chip shrink-0">{c.name}</button>
          ))}
          <Link href="/preview/tienda/navidad" className="pdr-chip shrink-0 border-dashed text-(--accent)">Navidad</Link>
        </div>
        {search}
      </div>

      <div className="grid gap-10 md:grid-cols-12 md:gap-6">
        {/* Escritorio: índice de la carta */}
        <aside className="hidden md:col-span-3 md:block">
          <div className="sticky top-24 flex flex-col gap-6">
            {search}
            <nav aria-label="Categorías">
              <ul className="border-t border-(--ink)">
                {chips.map((c) => (
                  <li key={c.slug} className="border-b border-(--line)">
                    <button type="button" aria-pressed={cat === c.slug} onClick={() => { setCat(c.slug); setQ(""); }}
                      className={`group flex w-full items-baseline justify-between py-3 text-left text-[16px] transition-colors ${cat === c.slug ? "font-medium text-(--ink)" : "text-(--mute) hover:text-(--ink)"}`}>
                      <span className="flex items-center gap-2.5">
                        <span className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${cat === c.slug ? "scale-100 bg-(--accent)" : "scale-0 bg-(--mute)"}`} />
                        {c.name}
                      </span>
                      <span className="pdr-num text-[13px]">{c.count}</span>
                    </button>
                  </li>
                ))}
                <li className="border-b border-(--line)">
                  <Link href="/preview/tienda/navidad" className="flex items-baseline justify-between py-3 text-[16px] text-(--accent)">
                    <span className="pl-4">Navidad</span><span aria-hidden>→</span>
                  </Link>
                </li>
              </ul>
            </nav>
            {(q || cat !== "todo") && (
              <button type="button" onClick={() => { setQ(""); setCat("todo"); }} className="pdr-link self-start text-[14px] text-(--accent)">Ver toda la carta</button>
            )}
          </div>
        </aside>

        <div className="min-w-0 md:col-span-9">
          {showJamon && (
            <Link href="/preview/producto/pan-de-jamon" className="pdr-night group mb-10 grid overflow-hidden rounded-2xl sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <Shot src={jamon.image} alt="Pan de Jamón (foto IA provisional)" kind="season" sizes="(max-width: 768px) 100vw, 30vw" className="aspect-[16/10] rounded-none! sm:aspect-auto sm:min-h-56" />
              <div className="flex flex-col justify-center gap-3 p-6 md:p-8">
                <p className="text-[14px] text-(--accent)">Navidad · encargos hasta el 15 de diciembre</p>
                <p className="pdr-serif text-[2rem] leading-none md:text-[2.5rem]">Pan de Jamón</p>
                <p className="text-[14px] text-(--mute)">Tradicional o con queso crema · retiro 20–24 y 28–31 de diciembre</p>
                <p className="mt-2 flex flex-wrap items-center gap-4">
                  <span className="pdr-num text-[1.25rem]">{formatPrice(jamon.price)}</span>
                  <span className="pdr-btn pdr-cta min-h-10">Elegir día de retiro <span aria-hidden className="pdr-arrow">→</span></span>
                </p>
              </div>
            </Link>
          )}

          {groups.length === 0 ? (
            <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-(--line) p-10">
              <p className="pdr-serif text-[2rem]">No encontramos “{q}”.</p>
              <p className="text-[15px] text-(--mute)">Prueba con otra palabra o revisa toda la carta.</p>
              <button type="button" onClick={() => { setQ(""); setCat("todo"); }} className="pdr-btn pdr-ghost">Ver toda la carta</button>
            </div>
          ) : (
            <div className="flex flex-col gap-12">
              {groups.map(({ c, items }) => (
                <section key={c.slug} aria-labelledby={`g-${c.slug}`}>
                  <div className="flex items-baseline justify-between border-b border-(--ink) pb-3">
                    <h2 id={`g-${c.slug}`} className="pdr-serif pdr-h2">{c.name}</h2>
                    <Link href={`/preview/tienda/${c.slug}`} className="pdr-link text-[14px] text-(--mute)">{c.blurb} →</Link>
                  </div>
                  <ul>
                    {items.map((p, i) => (
                      <li key={p.slug} className="border-b border-(--line)">
                        <ProductCard p={p} priority={i < 2} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
