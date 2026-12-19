import Link from "next/link";
import { CampaignPicker } from "@/components/preview/CampaignPicker";
import { Shot } from "@/components/preview/Shot";
import { CampaignCarousel, SharedProductCard, type CarouselSlide } from "@/components/preview/variants/VariantKit";
import { E, ROMAN } from "@/components/preview/variants/paths";
import { CAMPAIGN_CLOSES, categories, productBySlug, products } from "@/lib/preview/demo-data";

const pick = (slug: string) => productBySlug(slug)!;

const EDITORIAL_SLIDES: CarouselSlide[] = [
  {
    eyebrow: "Edición Navidad 2026",
    title: "Pan de Jamón por encargo",
    subtitle: `Reserva tus unidades y elige tu día de retiro en tienda hasta el ${CAMPAIGN_CLOSES}.`,
    image: "/preview/jamon.jpg",
    ctaLabel: "Encargar ahora",
    ctaHref: `${E}/producto/pan-de-jamon`,
    badge: "Foto IA provisional",
  },
  {
    eyebrow: "Horneado de la mañana",
    title: "Marraqueta crujiente y pan del día",
    subtitle: "Fermentación cuidada, miga aireada y corteza dorada lista para retirar en sucursal.",
    image: "/preview/hero.jpg",
    ctaLabel: "Ver panes",
    ctaHref: `${E}/tienda/panes`,
    badge: "Foto IA provisional",
  },
  {
    eyebrow: "Pastelería de autor",
    title: "Torta de hojarasca y clásicos",
    subtitle: "Capas finas horneadas en casa con manjar artesanal para compartir en familia.",
    image: "/preview/hojarasca.jpg",
    ctaLabel: "Ver pastelería",
    ctaHref: `${E}/tienda/pasteleria`,
    badge: "Foto IA provisional",
  },
];

export default function EditorialHome() {
  const jamon = pick("pan-de-jamon");
  const featured = products.slice(0, 8);

  return (
    <>
      {/* Hero asimétrico controlado sobre negro #0B0B0B */}
      <section className="pv-wrap grid gap-10 pb-14 pt-8 md:grid-cols-12 md:items-center md:gap-8 md:pb-20 md:pt-12">
        <div className="flex flex-col justify-between gap-8 md:col-span-5">
          <div className="pdr-in">
            <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.16em] text-(--accent)">
              Obrador artesanal · Santiago
            </p>
            <h1 className="pve-serif pv-display text-(--ivory)">
              Raíces venezolanas, <i className="text-(--accent)">alma chilena.</i>
            </h1>
            <p className="mt-5 max-w-[38ch] leading-relaxed text-(--mute)">
              Los panes de todos los días y el Pan de Jamón de cada diciembre. Pide online, paga y retira en tu sucursal.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link href={`${E}/tienda`} className="pdr-btn pdr-cta min-h-11">Recorrer la tienda</Link>
              <Link href={`${E}/producto/pan-de-jamon`} className="pdr-link text-[15px] text-(--accent)">Encargar Pan de Jamón →</Link>
            </div>
          </div>
          <dl className="grid grid-cols-2 border-t border-(--line) text-[14px]">
            <div className="py-3 pr-4">
              <dt className="pv-cap">Encargos de Navidad</dt>
              <dd className="pve-serif mt-1 text-[1.25rem] text-(--ivory)">hasta el {CAMPAIGN_CLOSES}</dd>
            </div>
            <div className="border-l border-(--line) py-3 pl-4">
              <dt className="pv-cap">Entrega</dt>
              <dd className="pve-serif mt-1 text-[1.25rem] text-(--ivory)">retiro en tienda</dd>
            </div>
          </dl>
        </div>

        <div className="relative md:col-span-7">
          <figure className="ml-auto w-[86%]">
            <Shot src="/preview/hero.jpg" alt="Hogazas recién horneadas (foto IA provisional)" kind="hero" sizes="(max-width: 768px) 86vw, 640px" priority className="pve-plate aspect-[4/3] w-full md:aspect-[5/4]" />
            <figcaption className="pv-cap mt-2 text-right">fig. 1 — Hogazas del obrador.</figcaption>
          </figure>
          <figure className="absolute -bottom-4 left-0 z-10 w-[38%] md:bottom-4">
            <Shot src={jamon.image} alt="Pan de Jamón cortado (foto IA provisional)" kind="season" sizes="(max-width: 768px) 38vw, 240px" badge={false} className="pve-plate aspect-square w-full outline-[6px] outline-(--paper) outline-solid" />
            <figcaption className="pv-cap mt-1.5 inline-block bg-(--paper) px-2 py-0.5">fig. 2 — Pan de Jamón.</figcaption>
          </figure>
        </div>
      </section>

      {/* Índice de capítulos */}
      <nav aria-label="Capítulos de la tienda" className="border-y border-(--line) bg-(--paper-2)/40">
        <ol className="pv-wrap grid sm:grid-cols-2 md:grid-cols-5">
          {categories.map((c, i) => (
            <li key={c.slug} className="border-b border-(--line) last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0">
              <Link href={`${E}/tienda/${c.slug}`} className="group flex items-baseline gap-4 py-4 transition-colors hover:bg-(--paper-2) md:flex-col md:gap-1 md:px-5 md:py-5">
                <span className="pve-roman w-6 text-[1rem]">{ROMAN[i]}</span>
                <span className="pve-serif flex-1 text-[1.375rem] leading-none text-(--ivory) transition-colors group-hover:text-(--accent)">{c.name}</span>
                <span className="pv-cap">{c.blurb.toLowerCase()} · {products.filter((p) => p.category === c.slug).length}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      {/* Carrusel controlado de campaña y novedades */}
      <section className="pv-wrap pt-12 md:pt-16">
        <CampaignCarousel slides={EDITORIAL_SLIDES} titleClass="pve-serif pv-h2" />
      </section>

      {/* De la vitrina: grilla comercial 1:1 unificada */}
      <section className="pv-wrap py-14 md:py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-(--line) pb-4">
          <div>
            <h2 className="pve-serif pv-h2 text-(--ivory)">De la vitrina</h2>
            <p className="pv-cap mt-1">Selección de la tienda · mismo sistema de cuadros 1:1.</p>
          </div>
          <Link href={`${E}/tienda`} className="pdr-link text-[14px] text-(--accent)">Toda la tienda →</Link>
        </div>
        <div className="pv-grid">
          {featured.map((p, i) => (
            <SharedProductCard key={p.slug} p={p} base={E} flavor="editorial" priority={i < 4} />
          ))}
        </div>
      </section>

      {/* Encargo directo de Pan de Jamón */}
      <section id="navidad" className="border-y border-(--line) bg-(--paper-2)/50 py-14 md:py-20">
        <div className="pv-wrap grid items-start gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="text-[12px] font-semibold uppercase tracking-widest text-(--accent)">Navidad 2026 · por encargo</p>
            <h2 className="pve-serif pv-h2 mt-2 text-(--ivory)">Reserva tu Pan de Jamón</h2>
            <p className="mt-4 leading-relaxed text-(--mute)">{jamon.description}</p>
            <blockquote className="mt-6 border-l border-(--accent) pl-5">
              <p className="pve-serif text-[1.25rem] italic leading-snug text-(--ivory)">«La marraqueta de cada mañana y el Pan de Jamón de cada diciembre, en la misma vitrina.»</p>
            </blockquote>
          </div>
          <div className="min-w-0 rounded-2xl border border-(--accent-aged)/40 bg-(--paper) p-5 md:col-span-7 md:p-7">
            <CampaignPicker withVariants />
          </div>
        </div>
      </section>

      {/* Cómo pedir */}
      <section id="como-pedir" className="pv-wrap py-14 md:py-16">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ["I", "Elige", "Arma tu pedido en la tienda. Los encargos de Navidad eligen fecha de retiro."],
            ["II", "Sucursal", "Retiro sin costo en la sucursal seleccionada."],
            ["III", "Paga y retira", "Confirmas tu compra online y retiras con tu número de pedido."],
          ].map(([n, t, d]) => (
            <div key={n} className="rounded-2xl border border-(--line) bg-(--paper-2) p-5">
              <p className="pve-roman text-[1.125rem]">{n}</p>
              <h3 className="pve-serif mt-1 text-[1.375rem] text-(--ivory)">{t}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-(--mute)">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
