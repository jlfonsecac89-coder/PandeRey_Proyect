"use client";

import { useMemo, useState } from "react";
import { CAMPAIGN_CLOSES, categories, products } from "@/lib/preview/demo-data";
import { M } from "@/components/preview/variants/paths";
import { CampaignCarousel, SearchIcon, SharedProductCard, type CarouselSlide } from "@/components/preview/variants/VariantKit";

type SortMode = "destacados" | "precio-asc" | "precio-desc" | "categoria" | "nombre";

const SHOP_SLIDES: CarouselSlide[] = [
  {
    eyebrow: "Lo más pedido del obrador",
    title: "Marraqueta crujiente & Pan de Jamón",
    subtitle: "Horneado fresco cada mañana en San Diego. Compra online y retira sin costo en tu sucursal.",
    image: "/preview/hero.jpg",
    ctaLabel: "Encargar Pan de Jamón",
    ctaHref: `${M}/producto/pan-de-jamon`,
    badge: "Favoritos de la casa",
  },
  {
    eyebrow: "Campaña Navidad 2026",
    title: "Reserva tu Pan de Jamón por fecha",
    subtitle: `Tradicional o con queso crema. Encargos abiertos hasta el ${CAMPAIGN_CLOSES} con retiro programado.`,
    image: "/preview/jamon.jpg",
    ctaLabel: "Elegir día de retiro",
    ctaHref: `${M}/producto/pan-de-jamon`,
    badge: "Edición limitada",
  },
  {
    eyebrow: "Para compartir",
    title: "Torta de Hojarasca artesanal",
    subtitle: "Capas finas horneadas en casa con manjar artesanal para celebrar en familia.",
    image: "/preview/hojarasca.jpg",
    ctaLabel: "Ver producto",
    ctaHref: `${M}/producto/torta-hojarasca`,
    badge: "Lo más dulce",
  },
];

export function ModernShopCatalog({ initialCategory = "todos" }: { initialCategory?: string }) {
  const [selectedCat, setSelectedCat] = useState(initialCategory);
  const [sort, setSort] = useState<SortMode>("destacados");
  const [query, setQuery] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCat !== "todos" && p.category !== selectedCat) return false;
      if (onlyAvailable && !p.available) return false;
      if (q && !`${p.name} ${p.description}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (sort === "precio-asc") return [...list].sort((a, b) => a.price - b.price);
    if (sort === "precio-desc") return [...list].sort((a, b) => b.price - a.price);
    if (sort === "categoria") return [...list].sort((a, b) => a.category.localeCompare(b.category, "es") || a.name.localeCompare(b.name, "es"));
    if (sort === "nombre") return [...list].sort((a, b) => a.name.localeCompare(b.name, "es"));
    return list;
  }, [selectedCat, sort, query, onlyAvailable]);

  return (
    <div className="pv-wrap pb-16 pt-4 md:pt-6">
      {/* Carrusel compacto con lo más pedido y campaña (deja ver los filtros y productos sin scroll) */}
      <div className="mb-6">
        <CampaignCarousel slides={SHOP_SLIDES} titleClass="pvm-h2" compact />
      </div>

      {/* Barra de categorías con "Todos" primero y seleccionado por defecto */}
      <nav aria-label="Filtrar por categoría" className="pdr-rail mb-4 flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedCat("todos")}
          aria-pressed={selectedCat === "todos"}
          className={`min-h-10 shrink-0 rounded-full border px-4 text-[13.5px] font-medium transition-colors ${
            selectedCat === "todos"
              ? "border-(--accent) bg-(--accent) font-semibold text-(--on-accent)"
              : "border-(--line) bg-(--paper-2) text-(--ivory) hover:border-(--accent)/60"
          }`}
        >
          Todos ({products.length})
        </button>
        {categories.map((c) => {
          const count = products.filter((p) => p.category === c.slug).length;
          const active = selectedCat === c.slug;
          return (
            <button
              key={c.slug}
              type="button"
              onClick={() => setSelectedCat(c.slug)}
              aria-pressed={active}
              className={`min-h-10 shrink-0 rounded-full border px-4 text-[13.5px] font-medium transition-colors ${
                active
                  ? "border-(--accent) bg-(--accent) font-semibold text-(--on-accent)"
                  : "border-(--line) bg-(--paper-2) text-(--ivory) hover:border-(--accent)/60"
              }`}
            >
              {c.name} ({count})
            </button>
          );
        })}
      </nav>

      {/* Búsqueda, disponibilidad y selector de orden */}
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-(--line) bg-(--paper-2) p-3">
        <label className="pdr-field min-h-9 min-w-[200px] flex-1 border border-(--line) bg-(--paper) sm:max-w-[320px]">
          <SearchIcon className="h-4 w-4 shrink-0 text-(--mute)" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar pan, torta, dulce..."
            aria-label="Buscar productos"
            className="w-full bg-transparent text-[13.5px] text-(--ink) placeholder:text-(--mute)"
          />
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-(--line) px-3.5 py-1.5 text-[13px] text-(--ivory)">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
            className="h-4 w-4 accent-[#D4AF37]"
          />
          Solo disponibles
        </label>

        <span className="ml-auto text-[13px] text-(--mute)" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "producto" : "productos"}
        </span>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortMode)}
          aria-label="Ordenar productos"
          className="pvc-select"
        >
          <option value="destacados">Ordenar: Destacados</option>
          <option value="precio-asc">Precio: menor a mayor</option>
          <option value="precio-desc">Precio: mayor a menor</option>
          <option value="categoria">Categoría</option>
          <option value="nombre">Nombre (A–Z)</option>
        </select>
      </div>

      {filtered.length > 0 ? (
        <div className="pv-grid">
          {filtered.map((p, i) => (
            <SharedProductCard key={p.slug} p={p} base={M} flavor="modern" priority={i < 4} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-(--line) bg-(--paper-2) px-6 py-14 text-center">
          <p className="font-medium text-(--ink)">No encontramos productos con esos filtros.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCat("todos");
              setQuery("");
              setOnlyAvailable(false);
            }}
            className="pdr-btn pdr-cta mt-4 min-h-10"
          >
            Ver todos los productos
          </button>
        </div>
      )}
    </div>
  );
}
