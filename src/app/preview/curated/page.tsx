import Image from "next/image";
import Link from "next/link";
import { CampaignCarousel, SharedProductCard, type CarouselSlide } from "@/components/preview/variants/VariantKit";
import { C } from "@/components/preview/variants/paths";
import { CAMPAIGN_CLOSES, categories, formatPrice, productBySlug, products } from "@/lib/preview/demo-data";

const CURATED_SLIDES: CarouselSlide[] = [
  {
    eyebrow: "Campaña Navidad 2026",
    title: "Pan de Jamón artesanal",
    subtitle: `Reserva tus unidades por fecha de retiro hasta el ${CAMPAIGN_CLOSES}.`,
    image: "/preview/jamon.jpg",
    ctaLabel: "Elegir fecha",
    ctaHref: `${C}/producto/pan-de-jamon`,
    badge: "Foto IA provisional",
  },
  {
    eyebrow: "Panadería del día",
    title: "Marraqueta y hallulla recién horneadas",
    subtitle: "Compra online y retira sin filas en la sucursal que prefieras.",
    image: "/preview/hero.jpg",
    ctaLabel: "Ver panes",
    ctaHref: `${C}/tienda/panes`,
    badge: "Foto IA provisional",
  },
];

export default function CuratedHome() {
  const jamon = productBySlug("pan-de-jamon")!;
  return (
    <div className="pv-wrap pt-6 md:pt-8">
      {/* Hero comercial compacto en 12 columnas sobre #0B0B0B / #1C1915 */}
      <section className="grid gap-4 md:grid-cols-12">
        <div className="relative grid overflow-hidden rounded-2xl border border-(--line) bg-(--paper-2) md:col-span-8 md:min-h-[340px] md:grid-cols-[1.15fr_1fr]">
          <div className="flex flex-col justify-center gap-4 p-6 md:p-8">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-(--accent)">Panadería & Pastelería</p>
            <h1 className="pvc-h1 text-(--ink)">Pan del día y encargos de Navidad, con retiro en tienda.</h1>
            <p className="text-[14.5px] leading-relaxed text-(--mute)">Compra online, paga al confirmar y retira sin costo en tu sucursal.</p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link href={`${C}/tienda`} className="pdr-btn pdr-cta min-h-10 px-5">Comprar ahora</Link>
              <Link href={`${C}/tienda/panes`} className="inline-flex min-h-10 items-center rounded-full border border-(--accent-aged)/50 px-5 text-[13.5px] font-medium text-(--ivory) transition-colors hover:border-(--accent)">Ver panes</Link>
            </div>
          </div>
          <div className="relative min-h-[210px] md:min-h-full">
            <Image src="/preview/hero.jpg" alt="Hogazas del obrador (foto IA provisional)" fill priority sizes="(max-width: 768px) 100vw, 440px" className="object-cover" />
            <span className="pdr-ai">Foto IA provisional</span>
          </div>
        </div>

        <Link href={`${C}/producto/pan-de-jamon`} className="group flex flex-col overflow-hidden rounded-2xl border border-(--accent-aged)/50 bg-(--paper-2) transition-colors hover:border-(--accent) md:col-span-4 md:min-h-[340px]">
          <div className="relative h-[170px] w-full overflow-hidden">
            <Image src={jamon.image} alt="Pan de Jamón (foto IA provisional)" fill sizes="(max-width: 768px) 100vw, 380px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
            <span className="pdr-ai">Foto IA</span>
          </div>
          <div className="flex flex-1 flex-col justify-between gap-3 p-5">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wide text-(--accent)">Navidad 2026 · por encargo</p>
              <p className="mt-1 text-[17px] font-semibold text-(--ink)">Pan de Jamón</p>
              <p className="mt-1 text-[13px] text-(--mute)">Encargos hasta el {CAMPAIGN_CLOSES}. Elige día de retiro.</p>
            </div>
            <div className="flex items-center justify-between">
              <span className="pdr-num text-[17px] font-semibold text-(--ink)">{formatPrice(jamon.price)}</span>
              <span className="pv-card-btn">Encargar</span>
            </div>
          </div>
        </Link>
      </section>

      {/* Carrusel controlado de novedades y campaña */}
      <section className="pt-8 md:pt-10">
        <CampaignCarousel slides={CURATED_SLIDES} titleClass="pvc-h2" />
      </section>

      {/* Categorías compactas */}
      <section className="pt-10 md:pt-12">
        <h2 className="pvc-h2 mb-4 text-(--ink)">Categorías</h2>
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5 md:gap-3">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link href={`${C}/tienda/${c.slug}`} className="flex items-center gap-3 rounded-xl border border-(--line) bg-(--paper-2) p-2.5 transition-colors hover:border-(--accent)">
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg"><Image src={c.image} alt="" fill sizes="48px" className="object-cover" /></span>
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium text-(--ink)">{c.name}</span>
                  <span className="block text-[12px] text-(--mute)">{(() => { const n = products.filter((p) => p.category === c.slug).length; return `${n} ${n === 1 ? "producto" : "productos"}`; })()}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Catálogo unificado 2 / 3 / 4 */}
      <section className="pt-10 md:pt-12">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="pvc-h2 text-(--ink)">Todo el catálogo</h2>
          <Link href={`${C}/tienda`} className="text-[13.5px] font-medium text-(--accent) hover:underline">Ver con filtros →</Link>
        </div>
        <div className="pv-grid">
          {products.slice(0, 8).map((p, i) => <SharedProductCard key={p.slug} p={p} base={C} flavor="curated" priority={i < 4} />)}
        </div>
      </section>

      <section className="grid gap-3 pt-10 sm:grid-cols-3 md:pt-12">
        {[
          ["Retiro en tienda", "Sin costo, en la sucursal que elijas."],
          ["Pago online", "Pagas al confirmar el pedido."],
          ["Despacho", "No disponible por ahora."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-xl border border-(--line) bg-(--paper-2) px-4 py-3.5">
            <p className="text-[14px] font-semibold text-(--ink)">{t}</p>
            <p className="mt-0.5 text-[12.5px] text-(--mute)">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
