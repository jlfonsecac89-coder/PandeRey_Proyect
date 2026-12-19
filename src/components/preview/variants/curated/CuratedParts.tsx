"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { categories, formatPrice, products } from "@/lib/preview/demo-data";
import { PreviewSeal } from "../../PreviewSeal";
import { usePreviewCart } from "../../PreviewCart";
import { C } from "../paths";
import { BagIcon, CartCount, SearchIcon, SharedProductCard } from "../VariantKit";

export function CuratedHeader() {
  const { setOpen, total, count } = usePreviewCart();
  const path = usePathname();
  const router = useRouter();
  const search = (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = new FormData(e.currentTarget).get("q");
        router.push(`${C}/tienda${q ? `?q=${encodeURIComponent(String(q))}` : ""}`);
      }}
      className="pdr-field min-h-10 flex-1 border border-(--line) bg-(--paper-2)"
    >
      <SearchIcon className="h-4 w-4 shrink-0 text-(--mute)" />
      <input name="q" type="search" placeholder="Buscar productos" aria-label="Buscar productos" className="w-full bg-transparent text-[14px] text-(--ink) placeholder:text-(--mute)" />
    </form>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-(--line) bg-(--paper)/95 backdrop-blur-md">
      <div className="pv-wrap flex h-16 items-center gap-4 md:gap-8">
        <Link href={C} className="flex shrink-0 items-center gap-2.5" aria-label="Pan de Rey, inicio">
          <PreviewSeal size={36} />
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-(--ink)">Pan de Rey</span>
        </Link>
        <div className="hidden max-w-[460px] flex-1 md:flex">{search}</div>
        <Link href={`${C}/tienda`} aria-label="Buscar en la tienda" className="ml-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-(--line) text-(--ink) md:hidden">
          <SearchIcon className="h-4 w-4" />
        </Link>
        <button type="button" onClick={() => setOpen(true)} className="md:ml-auto inline-flex h-10 items-center gap-2 rounded-full border border-(--line) bg-(--paper-2) pl-3 pr-1.5 text-[13.5px] font-medium text-(--ink) transition-colors hover:border-(--accent)">
          <BagIcon className="h-4 w-4 text-(--accent)" />
          <span className="hidden sm:inline">{count ? formatPrice(total) : "Carrito"}</span>
          <CartCount className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-(--accent) px-1.5 text-[12px] font-semibold text-(--on-accent)" />
        </button>
      </div>
      <nav aria-label="Categorías" className="border-t border-(--line) max-md:[mask-image:linear-gradient(90deg,#000_85%,transparent)]">
        <ul className="pdr-rail pv-wrap flex h-11 items-center gap-1 overflow-x-auto text-[13.5px]">
          {[["Todo", `${C}/tienda`], ...categories.map((c) => [c.name, `${C}/tienda/${c.slug}`])].map(([l, h]) => (
            <li key={h} className="shrink-0">
              <Link
                href={h}
                aria-current={path === h ? "page" : undefined}
                className="inline-flex h-8 items-center rounded-full px-3 text-(--mute) transition-colors hover:text-(--ink) aria-[current=page]:bg-(--accent) aria-[current=page]:font-semibold aria-[current=page]:text-(--on-accent)"
              >
                {l}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

type Sort = "relevancia" | "precio-asc" | "precio-desc" | "nombre";

export function CuratedShop({ category }: { category?: string }) {
  const params = useSearchParams();
  const pq = params.get("q") ?? "";
  const [q, setQ] = useState(pq);
  const [seenQ, setSeenQ] = useState(pq);
  if (pq !== seenQ) {
    setSeenQ(pq);
    setQ(pq);
  }
  const [sort, setSort] = useState<Sort>("relevancia");
  const [onlyAvail, setOnlyAvail] = useState(false);
  const cat = categories.find((c) => c.slug === category);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    let r = products.filter((p) => (!category || p.category === category) && (!onlyAvail || p.available) && (!term || `${p.name} ${p.description}`.toLowerCase().includes(term)));
    if (sort === "precio-asc") r = [...r].sort((a, b) => a.price - b.price);
    if (sort === "precio-desc") r = [...r].sort((a, b) => b.price - a.price);
    if (sort === "nombre") r = [...r].sort((a, b) => a.name.localeCompare(b.name, "es"));
    return r;
  }, [q, sort, onlyAvail, category]);

  return (
    <div className="pv-wrap pb-16 pt-6 md:pt-8">
      <nav aria-label="Ruta" className="mb-3 text-[12.5px] text-(--mute)">
        <Link href={C} className="hover:text-(--ink)">Inicio</Link> / <Link href={`${C}/tienda`} className="hover:text-(--ink)">Tienda</Link>{cat && <> / <span className="text-(--ink)">{cat.name}</span></>}
      </nav>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="pvc-h1 text-(--ink)">{cat ? cat.name : "Tienda"}</h1>
          <p className="mt-1 text-[13.5px] text-(--mute)">{cat ? cat.blurb : "Panes, pastelería, dulces, salados y Navidad"} · precios de ejemplo salvo Pan de Jamón</p>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2.5 rounded-2xl border border-(--line) bg-(--paper-2) p-3">
        <label className="pdr-field min-h-9 min-w-[200px] flex-1 border border-(--line) bg-(--paper) sm:max-w-[320px]">
          <SearchIcon className="h-4 w-4 shrink-0 text-(--mute)" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar productos..." aria-label="Filtrar productos" className="w-full bg-transparent text-[13.5px] text-(--ink) placeholder:text-(--mute)" />
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-(--line) px-3.5 py-1.5 text-[13px] text-(--ivory)">
          <input type="checkbox" checked={onlyAvail} onChange={(e) => setOnlyAvail(e.target.checked)} className="h-4 w-4 accent-[#D4AF37]" /> Solo disponibles
        </label>
        <span className="ml-auto text-[13px] text-(--mute)" aria-live="polite">{list.length} {list.length === 1 ? "resultado" : "resultados"}</span>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Ordenar" className="pvc-select">
          <option value="relevancia">Destacados</option>
          <option value="precio-asc">Precio: menor a mayor</option>
          <option value="precio-desc">Precio: mayor a menor</option>
          <option value="nombre">Nombre</option>
        </select>
      </div>

      {list.length ? (
        <div className="pv-grid">
          {list.map((p, i) => <SharedProductCard key={p.slug} p={p} base={C} flavor="curated" priority={i < 4} />)}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-(--line) bg-(--paper-2) px-6 py-14 text-center">
          <p className="font-medium text-(--ink)">Sin resultados para “{q}”.</p>
          <button type="button" onClick={() => { setQ(""); setOnlyAvail(false); }} className="pdr-btn pdr-cta mt-4 min-h-10">Limpiar filtros</button>
        </div>
      )}
    </div>
  );
}
