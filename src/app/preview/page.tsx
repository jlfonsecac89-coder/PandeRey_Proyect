import Link from "next/link";
import { CampaignPicker } from "@/components/preview/CampaignPicker";
import { CategoryIndex } from "@/components/preview/CategoryIndex";
import { ProductCard } from "@/components/preview/ProductCard";
import { PreviewSeal } from "@/components/preview/PreviewSeal";
import { Shot } from "@/components/preview/Shot";
import { CAMPAIGN_CLOSES, categories, formatPrice, productBySlug, products } from "@/lib/preview/demo-data";

export default function PreviewHome() {
  const jamon = productBySlug("pan-de-jamon")!;
  const daily = products.filter((p) => !p.campaign && p.available);
  const index = categories.map((c) => ({ ...c, count: products.filter((p) => p.category === c.slug).length }));

  return (
    <>
      {/* HERO · desktop: asimétrico 5/7, el aro de luz del letrero cruza la foto */}
      <section className="mx-auto hidden max-w-[1312px] grid-cols-12 gap-8 px-8 pb-20 pt-10 md:grid">
        <div className="col-span-5 flex flex-col justify-center gap-10 py-6">
          <p className="pdr-eyebrow pdr-in text-(--pdr-sand)">Panadería · Pastelería · Café</p>
          <h1 className="pdr-serif pdr-in pdr-in-2 text-[clamp(3.75rem,7.2vw,7.5rem)] leading-[0.9]">
            Pan para la mesa <i className="text-(--pdr-gold)">de cada día.</i>
          </h1>
          <div className="pdr-in pdr-in-3 flex flex-col gap-8">
            <p className="max-w-sm text-base leading-relaxed text-(--pdr-sand)">
              Pide online, paga en el momento y retira en tu sucursal. En diciembre, encarga tu Pan de Jamón con día de retiro.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/preview/tienda" className="pdr-cta min-h-14">Ver la tienda</Link>
              <Link href="/preview/producto/pan-de-jamon" className="pdr-ghost min-h-14">Encargar Pan de Jamón</Link>
            </div>
          </div>
        </div>
        <div className="relative col-span-7">
          <Shot src="/preview/hero.jpg" alt="Panes recién horneados sobre mesón oscuro" kind="hero" sizes="58vw" priority className="aspect-[5/6] w-full lg:aspect-[6/6]" />
          <div className="absolute -left-14 bottom-14 z-[3] hidden lg:block">
            <PreviewSeal size={120} glow />
          </div>
        </div>
      </section>

      {/* HERO · móvil: foto a sangre con el titular encima, no el desktop comprimido */}
      <section className="relative md:hidden">
        <Shot src="/preview/hero.jpg" alt="Panes recién horneados sobre mesón oscuro" kind="hero" sizes="100vw" priority className="aspect-[4/5] w-full" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-(--pdr-black)" />
        <div className="relative -mt-40 flex flex-col gap-6 px-5 pb-12">
          <PreviewSeal size={64} glow />
          <h1 className="pdr-serif text-[3.4rem] leading-[0.92]">
            Pan para la mesa <i className="text-(--pdr-gold)">de cada día.</i>
          </h1>
          <p className="text-[15px] leading-relaxed text-(--pdr-sand)">Pide online, paga y retira en tu sucursal.</p>
          <div className="flex flex-col gap-2.5">
            <Link href="/preview/tienda" className="pdr-cta min-h-14">Ver la tienda</Link>
            <Link href="/preview/producto/pan-de-jamon" className="pdr-ghost min-h-14">Encargar Pan de Jamón</Link>
          </div>
        </div>
      </section>

      {/* Franja de hechos: reglas comerciales reales */}
      <section aria-label="Cómo funciona" className="border-y border-(--pdr-line)">
        <ul className="pdr-rail mx-auto flex max-w-[1312px] overflow-x-auto md:grid md:grid-cols-3 md:overflow-visible">
          {[
            ["Retiro en tienda", "Eliges sucursal y retiras sin costo."],
            ["Pago online", "Pagas al confirmar el pedido."],
            ["Navidad por encargo", `Pan de Jamón hasta el ${CAMPAIGN_CLOSES}.`],
          ].map(([t, d], i) => (
            <li key={t} className={`flex w-[78vw] shrink-0 flex-col gap-1 px-5 py-6 md:w-auto md:px-8 ${i ? "border-l border-(--pdr-line)" : ""}`}>
              <span className="text-sm">{t}</span>
              <span className="text-xs text-(--pdr-sand)">{d}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* NAVIDAD · tratamiento de temporada, el Pan de Jamón como protagonista */}
      <section id="jamon" className="relative overflow-hidden bg-(--pdr-warm)">
        <div className="mx-auto grid max-w-[1312px] gap-10 px-5 py-16 md:grid-cols-12 md:gap-8 md:px-8 md:py-24">
          <div className="relative min-w-0 md:col-span-6 lg:col-span-7">
            <div className="relative md:sticky md:top-28">
              <Shot src={jamon.image} alt="Pan de Jamón (foto provisional)" kind="season" sizes="(max-width: 768px) 100vw, 55vw" className="aspect-[4/5] w-full lg:aspect-[5/5]" />
              <p className="pdr-serif absolute bottom-4 left-5 z-[3] text-[4.5rem] leading-none text-(--pdr-gold) md:bottom-6 md:left-8 md:text-[7.5rem]" aria-hidden>
                24·12
              </p>
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-8 md:col-span-6 lg:col-span-5">
            <div className="flex flex-col gap-4">
              <p className="pdr-eyebrow text-(--pdr-gold)">Navidad 2026 · por encargo</p>
              <h2 className="pdr-serif text-6xl leading-[0.9] md:text-7xl">Pan de Jamón</h2>
              <p className="max-w-md text-sm leading-relaxed text-(--pdr-sand)">{jamon.description}</p>
              <p className="pdr-num text-2xl">{formatPrice(jamon.price)}</p>
            </div>
            <CampaignPicker withVariants tone="season" />
          </div>
        </div>
      </section>

      {/* VITRINA · índice editorial de categorías */}
      <section className="mx-auto max-w-[1312px] px-5 py-20 md:px-8 md:py-28">
        <div className="mb-10 flex items-end justify-between gap-6 md:mb-14">
          <h2 className="pdr-serif text-5xl leading-none md:text-7xl">La vitrina</h2>
          <Link href="/preview/tienda" className="pdr-link text-sm text-(--pdr-gold)">Ver todo →</Link>
        </div>
        <CategoryIndex items={index} />
      </section>

      {/* LO DE TODOS LOS DÍAS · composición asimétrica: un protagonista + secundarios */}
      <section className="border-t border-(--pdr-line)">
        <div className="mx-auto max-w-[1312px] px-5 py-20 md:px-8 md:py-28">
          <div className="mb-10 grid gap-4 md:mb-14 md:grid-cols-12">
            <h2 className="pdr-serif text-5xl leading-none md:col-span-7 md:text-7xl">Lo de todos <i>los días</i></h2>
            <p className="self-end text-sm text-(--pdr-sand) md:col-span-4 md:col-start-9">Lo que más se lleva, para pedir en dos toques. Catálogo y precios de ejemplo.</p>
          </div>
          <div className="hidden gap-8 lg:grid lg:grid-cols-12">
            <div className="lg:col-span-6">
              <ProductCard p={daily[0]} variant="feature" />
            </div>
            <div className="grid grid-cols-2 content-start gap-x-6 gap-y-10 lg:col-span-6">
              {daily.slice(1, 5).map((p) => (
                <ProductCard key={p.slug} p={p} />
              ))}
            </div>
          </div>
          <div className="hidden grid-cols-2 gap-x-6 gap-y-12 md:grid lg:hidden">
            {daily.slice(0, 4).map((p) => (
              <ProductCard key={p.slug} p={p} />
            ))}
          </div>
          <div className="pdr-rail -mx-5 flex gap-4 overflow-x-auto px-5 md:hidden">
            {daily.slice(0, 5).map((p) => (
              <div key={p.slug} className="w-[68vw] shrink-0">
                <ProductCard p={p} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ORIGEN · sección clara para cambiar el ritmo */}
      <section id="origen" className="bg-(--pdr-cream) text-(--pdr-black)">
        <div className="mx-auto grid max-w-[1312px] gap-10 px-5 py-20 md:grid-cols-12 md:gap-8 md:px-8 md:py-28">
          <div className="md:col-span-7">
            <p className="pdr-eyebrow mb-6 text-(--pdr-gold-ink)">Nosotros</p>
            <p className="pdr-serif text-[3.2rem] leading-[0.95] md:text-[6.5rem]">
              Raíces venezolanas, <i className="text-(--pdr-gold-ink)">alma chilena.</i>
            </p>
          </div>
          <div className="flex flex-col gap-6 md:col-span-4 md:col-start-9 md:pt-16">
            <Shot src="/preview/obrador.jpg" alt="Obrador de panadería (foto provisional)" kind="category" sizes="(max-width: 768px) 100vw, 30vw" className="aspect-[4/5] w-full" />
            <p className="text-sm leading-relaxed text-(--pdr-black)/80">
              La marraqueta de cada mañana y el Pan de Jamón de cada diciembre, en la misma vitrina.
            </p>
            <span className="self-start border border-dashed border-(--pdr-gold-ink) px-1.5 text-[10px] uppercase tracking-wider text-(--pdr-gold-ink)">Texto de ejemplo · reemplazar por la historia real</span>
          </div>
        </div>
      </section>

      {/* CÓMO COMPRAR */}
      <section className="mx-auto max-w-[1312px] px-5 py-20 md:px-8 md:py-28">
        <h2 className="pdr-serif mb-12 text-5xl leading-none md:text-7xl">Cómo pedir</h2>
        <ol className="grid gap-px bg-(--pdr-line) md:grid-cols-3">
          {[
            ["Elige", "Arma tu pedido en la tienda. Lo de Navidad lleva día de retiro."],
            ["Elige sucursal", "Retiro en tienda, sin costo. Despacho a domicilio: no disponible por ahora."],
            ["Paga y retira", "Pagas online al confirmar y retiras en la sucursal elegida."],
          ].map(([t, d], i) => (
            <li key={t} className="flex flex-col gap-4 bg-(--pdr-black) p-6 md:p-8">
              <span className="pdr-serif text-7xl leading-none text-(--pdr-gold)">{i + 1}</span>
              <span className="text-lg">{t}</span>
              <span className="text-sm leading-relaxed text-(--pdr-sand)">{d}</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
