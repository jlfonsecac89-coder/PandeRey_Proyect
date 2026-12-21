"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { ProductGridCard, type ProductGridCardData } from "@/components/storefront/ProductGridCard";
import { Reveal } from "@/components/storefront/Reveal";

export type ShopDepartment = {
  id: string;
  name: string;
  slug: string;
  count: number;
};

export type ShopProductItem = ProductGridCardData & {
  departmentSlug: string | null;
  categorySlug: string | null;
  isOffered: boolean;
  createdAt: string;
};

export type ShopCarouselSlide = {
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  ctaLabel: string;
  ctaHref: string;
  badge?: string;
};

type SortMode = "destacados" | "precio-asc" | "precio-desc" | "nombre";

export function ModernShopView({
  products,
  departments,
  publicBaseUrl,
  slides,
  initialDepartment = "todos",
  initialFilter = "",
  initialGlutenFree = false,
}: {
  products: ShopProductItem[];
  departments: ShopDepartment[];
  publicBaseUrl: string;
  slides: ShopCarouselSlide[];
  initialDepartment?: string;
  initialFilter?: string;
  initialGlutenFree?: boolean;
}) {
  const [selectedDept, setSelectedDept] = useState(initialDepartment || "todos");
  const [query, setQuery] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [onlyGlutenFree, setOnlyGlutenFree] = useState(initialGlutenFree);
  const [onlyOffers, setOnlyOffers] = useState(initialFilter === "ofertas");
  const [sort, setSort] = useState<SortMode>("destacados");

  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const bannerRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress: bannerScroll } = useScroll({
    target: bannerRef,
    offset: ["start start", "end start"],
  });
  const bannerImgY = useTransform(bannerScroll, [0, 1], [0, reduceMotion ? 0 : 42]);
  const bannerImgScale = useTransform(bannerScroll, [0, 1], [1.02, reduceMotion ? 1.02 : 1.1]);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const t = window.setTimeout(() => setSlideIdx((n) => (n + 1) % slides.length), 6000);
    return () => window.clearTimeout(t);
  }, [slideIdx, paused, slides.length]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedDept !== "todos" && p.departmentSlug !== selectedDept) return false;
      if (onlyAvailable && !p.isAvailable) return false;
      if (onlyGlutenFree && !p.isGlutenFree) return false;
      if (onlyOffers && !p.isOffered) return false;
      if (q && !`${p.name} ${p.description ?? ""}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (sort === "precio-asc") return [...list].sort((a, b) => a.discountedPrice - b.discountedPrice);
    if (sort === "precio-desc") return [...list].sort((a, b) => b.discountedPrice - a.discountedPrice);
    if (sort === "nombre") return [...list].sort((a, b) => a.name.localeCompare(b.name, "es"));
    return list;
  }, [products, selectedDept, onlyAvailable, onlyGlutenFree, onlyOffers, query, sort]);

  const currentSlide = slides[slideIdx];

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-16 pt-4 md:px-6 md:pt-6 2xl:max-w-[1600px]">
      {/* Carrusel compacto de novedades / campaña (igual que maqueta Modern) */}
      {currentSlide && (
        <section
          ref={bannerRef}
          aria-label="Novedades y campaña"
          className="relative mb-6 overflow-hidden rounded-2xl border border-[#A3835B]/45 bg-[#1C1915]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <div className="grid min-h-[210px] md:min-h-[248px] md:grid-cols-12 lg:h-[256px]">
            <div className="relative z-10 flex flex-col p-5 md:col-span-6 md:px-7 md:py-6">
              <div>
                <p className="inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D4AF37]" />
                  {currentSlide.eyebrow}
                </p>
                <h1 className="mt-1.5 line-clamp-2 min-h-[2.45em] font-display text-[1.35rem] font-semibold leading-tight text-[#FFFFFF] md:text-[1.6rem]">
                  {currentSlide.title}
                </h1>
                <p className="mt-1.5 line-clamp-2 min-h-[2.7em] max-w-[46ch] text-[13.5px] leading-snug text-[#F5F1E6]/85">
                  {currentSlide.subtitle}
                </p>
              </div>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-3">
                <Link
                  href={currentSlide.ctaHref}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#D4AF37] px-5 text-[13px] font-semibold text-[#0B0B0B] transition-colors hover:bg-[#E0BE52]"
                >
                  {currentSlide.ctaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>

                {slides.length > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSlideIdx((n) => (n - 1 + slides.length) % slides.length)}
                      aria-label="Slide anterior"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#2E2820] bg-[#0B0B0B]/70 text-[#F5F1E6] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <div className="flex items-center gap-1.5">
                      {slides.map((s, k) => (
                        <button
                          key={s.title}
                          type="button"
                          onClick={() => setSlideIdx(k)}
                          aria-label={`Ir a slide ${k + 1}`}
                          className={`h-1.5 rounded-full transition-all ${
                            k === slideIdx ? "w-5 bg-[#D4AF37]" : "w-1.5 bg-[#FFFFFF]/40 hover:bg-[#FFFFFF]/70"
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSlideIdx((n) => (n + 1) % slides.length)}
                      aria-label="Siguiente slide"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#2E2820] bg-[#0B0B0B]/70 text-[#F5F1E6] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="relative min-h-[160px] overflow-hidden md:col-span-6">
              <motion.div
                style={{ y: bannerImgY, scale: bannerImgScale }}
                className="relative h-full w-full will-change-transform"
              >
                <Image
                  src={currentSlide.image}
                  alt={currentSlide.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                  priority
                />
              </motion.div>
              <div className="absolute inset-0 bg-gradient-to-r from-[#1C1915] via-[#1C1915]/30 to-transparent md:block hidden" />
              {currentSlide.badge && (
                <span className="absolute right-3 top-3 rounded-full border border-[#D4AF37]/40 bg-[#0B0B0B]/85 px-3 py-1 text-[11px] font-medium text-[#D4AF37]">
                  {currentSlide.badge}
                </span>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Barra sticky inteligente de departamentos y filtros (sticky desde tablet) */}
      <div className="-mx-2 mb-5 rounded-2xl bg-[#0B0B0B]/92 px-2 py-2.5 backdrop-blur-md md:sticky md:top-2 md:z-30">
        <nav aria-label="Filtrar por departamento" className="mb-3 flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedDept("todos")}
          aria-pressed={selectedDept === "todos"}
          className={`min-h-10 shrink-0 rounded-full border px-4 text-[13.5px] font-medium transition-colors ${
            selectedDept === "todos"
              ? "border-[#D4AF37] bg-[#D4AF37] font-semibold text-[#0B0B0B]"
              : "border-[#2E2820] bg-[#141412] text-[#F5F1E6] hover:border-[#D4AF37]/60"
          }`}
        >
          Todos ({products.length})
        </button>
        {departments.map((d) => {
          const active = selectedDept === d.slug;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedDept(d.slug)}
              aria-pressed={active}
              className={`min-h-10 shrink-0 rounded-full border px-4 text-[13.5px] font-medium transition-colors ${
                active
                  ? "border-[#D4AF37] bg-[#D4AF37] font-semibold text-[#0B0B0B]"
                  : "border-[#2E2820] bg-[#141412] text-[#F5F1E6] hover:border-[#D4AF37]/60"
              }`}
            >
              {d.name} ({d.count})
            </button>
          );
        })}
      </nav>

      {/* Búsqueda, disponibilidad y selector de orden */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#2E2820] bg-[#141412] p-3">
        <label className="flex min-h-9 min-w-[200px] flex-1 items-center gap-2 rounded-full border border-[#2E2820] bg-[#0B0B0B] px-3.5 sm:max-w-[320px]">
          <Search className="h-4 w-4 shrink-0 text-[#A8A095]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar pan, torta, dulce..."
            aria-label="Buscar productos"
            className="w-full bg-transparent text-[13.5px] text-[#FFFFFF] placeholder:text-[#A8A095] focus:outline-none"
          />
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#2E2820] px-3.5 py-1.5 text-[13px] text-[#F5F1E6] hover:border-[#D4AF37]/50">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
            className="h-4 w-4 accent-[#D4AF37]"
          />
          Solo disponibles
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#2E2820] px-3.5 py-1.5 text-[13px] text-[#F5F1E6] hover:border-[#D4AF37]/50">
          <input
            type="checkbox"
            checked={onlyGlutenFree}
            onChange={(e) => setOnlyGlutenFree(e.target.checked)}
            className="h-4 w-4 accent-[#D4AF37]"
          />
          Sin gluten
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#2E2820] px-3.5 py-1.5 text-[13px] text-[#F5F1E6] hover:border-[#D4AF37]/50">
          <input
            type="checkbox"
            checked={onlyOffers}
            onChange={(e) => setOnlyOffers(e.target.checked)}
            className="h-4 w-4 accent-[#D4AF37]"
          />
          Ofertas
        </label>

        <span className="ml-auto text-[13px] text-[#A8A095]" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "producto" : "productos"}
        </span>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortMode)}
          aria-label="Ordenar productos"
          className="min-h-9 rounded-full border border-[#2E2820] bg-[#0B0B0B] px-3.5 text-[13px] text-[#F5F1E6] focus:border-[#D4AF37] focus:outline-none"
        >
          <option value="destacados">Destacados</option>
          <option value="precio-asc">Precio: menor a mayor</option>
          <option value="precio-desc">Precio: mayor a menor</option>
          <option value="nombre">Nombre A-Z</option>
        </select>
      </div>
      </div>

      {/* Grilla 2 / 3 / 4 columnas */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-5">
          {filtered.map((product, idx) => (
            <Reveal key={product.id} delayMs={(idx % 4) * 55}>
              <ProductGridCard product={product} publicBaseUrl={publicBaseUrl} />
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#2E2820] bg-[#141412] px-6 py-16 text-center">
          <p className="font-medium text-[#FFFFFF]">No hay productos que coincidan con este filtro.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedDept("todos");
              setQuery("");
              setOnlyAvailable(false);
              setOnlyGlutenFree(false);
              setOnlyOffers(false);
            }}
            className="mt-4 inline-flex min-h-10 items-center justify-center rounded-full bg-[#D4AF37] px-5 text-[13px] font-semibold text-[#0B0B0B] hover:bg-[#E0BE52]"
          >
            Limpiar filtros
          </button>
        </div>
      )}
    </div>
  );
}
