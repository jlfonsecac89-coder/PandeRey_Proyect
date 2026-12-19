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
      {/* HERO · titular a lo ancho, bajada y acciones alineadas a su línea base */}
      <section className="mx-auto max-w-[1280px] px-5 pt-10 md:px-10 md:pt-14">
        <div className="grid gap-6 md:grid-cols-12 md:items-end md:gap-6">
          <h1 className="pdr-serif pdr-display pdr-in md:col-span-8">
            Pan para la mesa <i className="text-(--accent)">de cada día.</i>
          </h1>
          <div className="pdr-in pdr-in-2 flex flex-col gap-5 md:col-span-4 md:pb-1.5">
            <p className="max-w-[38ch] text-[16px] leading-relaxed text-(--mute)">
              Pide online, paga en el momento y retira en tu sucursal. En diciembre, encarga tu Pan de Jamón con día de retiro.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link href="/preview/tienda" className="pdr-btn pdr-cta">Ver la carta <span aria-hidden className="pdr-arrow">→</span></Link>
              <Link href="#navidad" className="pdr-btn pdr-ghost">Pan de Jamón</Link>
            </div>
          </div>
        </div>
        {/* Lámina del hero: el pliego se abre al bajar */}
        <Shot src="/preview/hero.jpg" alt="Panes recién horneados sobre mesón (foto IA provisional)" kind="hero" sizes="(max-width: 1280px) 100vw, 1200px" priority
          className="pdr-unwrap mt-8 aspect-[4/3] w-full md:mt-10 md:aspect-[3/1]" />
      </section>

      {/* HOY EN LA VITRINA · la carta del día en el primer recorrido */}
      <section className="mx-auto max-w-[1280px] px-5 pb-16 pt-14 md:px-10 md:pb-24 md:pt-16">
        <div className="mb-4 flex items-end justify-between gap-6 border-b border-(--ink) pb-4">
          <h2 className="pdr-serif pdr-h2">Hoy en la vitrina</h2>
          <Link href="/preview/tienda" className="pdr-link text-[15px] text-(--accent)">Toda la carta →</Link>
        </div>
        <div className="grid md:grid-cols-2 md:gap-x-16">
          {daily.slice(0, 6).map((p, i) => (
            <div key={p.slug} className="border-b border-(--line)">
              <ProductCard p={p} priority={i < 2} />
            </div>
          ))}
        </div>
        <p className="mt-4 text-[13px] text-(--mute)">Catálogo y precios de ejemplo.</p>
      </section>

      {/* CATEGORÍAS */}
      <section className="mx-auto max-w-[1280px] px-5 pb-20 md:px-10 md:pb-28">
        <h2 className="pdr-serif pdr-h2 mb-6">Por categoría</h2>
        <CategoryIndex items={index} />
      </section>

      {/* NAVIDAD · el único capítulo en negro; la noche entra desde el sello */}
      <section id="navidad" aria-labelledby="navidad-t" className="pdr-night pdr-nightfall relative scroll-mt-16">
        <div className="flex justify-center pt-12 md:pt-16"><PreviewSeal size={56} /></div>
        <div className="mx-auto max-w-[1280px] px-5 pb-20 pt-10 md:px-10 md:pb-28 md:pt-12">
          <div className="grid gap-10 md:grid-cols-12 md:gap-6">
            <div className="min-w-0 md:col-span-6">
              <Shot src={jamon.image} alt="Pan de Jamón cortado (foto IA provisional)" kind="season" sizes="(max-width: 768px) 100vw, 50vw" className="aspect-[4/5] w-full md:sticky md:top-24 lg:aspect-square" />
            </div>
            <div className="flex min-w-0 flex-col gap-8 md:col-span-5 md:col-start-8">
              <div className="flex flex-col gap-4">
                <h2 id="navidad-t" className="pdr-serif pdr-title">Pan de Jamón, <i className="text-(--accent)">por encargo.</i></h2>
                <p className="max-w-[46ch] text-[16px] leading-relaxed text-(--mute)">{jamon.description}</p>
              </div>
              <dl className="grid grid-cols-3 border-y border-(--line)">
                {[
                  ["Precio", formatPrice(jamon.price)],
                  ["Encargos hasta", CAMPAIGN_CLOSES.replace(" de diciembre", " dic")],
                  ["Retiros", "20–24 · 28–31 dic"],
                ].map(([k, v], i) => (
                  <div key={k} className={`flex flex-col gap-1 py-4 ${i ? "border-l border-(--line) pl-4" : "pr-4"}`}>
                    <dt className="text-[13px] text-(--mute)">{k}</dt>
                    <dd className="pdr-serif pdr-num text-[1.25rem] leading-tight md:text-[1.5rem] [text-wrap:balance]">{v}</dd>
                  </div>
                ))}
              </dl>
              <CampaignPicker withVariants />
            </div>
          </div>
        </div>
      </section>

      {/* NOSOTROS · el pliego vuelve; texto y lámina en asimetría */}
      <section id="nosotros" className="scroll-mt-16 bg-(--paper-2)">
        <div className="mx-auto grid max-w-[1280px] items-center gap-10 px-5 py-20 md:grid-cols-12 md:gap-6 md:px-10 md:py-28">
          <div className="md:col-span-6">
            <p className="pdr-serif text-[2.5rem] leading-[1.02] md:text-[3.5rem]">
              Dos tradiciones, <i className="text-(--accent)">una vitrina.</i>
            </p>
            <p className="mt-6 max-w-[44ch] text-[16px] leading-relaxed text-(--mute)">
              La marraqueta de cada mañana y el Pan de Jamón de cada diciembre, en la misma vitrina.
            </p>
            <span className="pdr-sim mt-5">texto de ejemplo · reemplazar por la historia real</span>
          </div>
          <div className="md:col-span-4 md:col-start-9">
            <Shot src="/preview/obrador.jpg" alt="Obrador de panadería (foto IA provisional)" kind="category" sizes="(max-width: 768px) 100vw, 30vw" className="pdr-drift aspect-[4/5] w-full" />
          </div>
        </div>
      </section>

      {/* CÓMO PEDIR · una franja, no una sección entera */}
      <section aria-labelledby="como-t" className="mx-auto max-w-[1280px] px-5 py-14 md:px-10 md:py-16">
        <div className="grid gap-8 md:grid-cols-12 md:gap-6">
          <h2 id="como-t" className="pdr-serif pdr-h2 md:col-span-3">Cómo pedir</h2>
          <ol className="grid gap-6 sm:grid-cols-3 md:col-span-9 md:gap-6">
            {[
              ["Elige", "Arma tu pedido en la carta. Lo de Navidad lleva día de retiro."],
              ["Elige sucursal", "Retiro en tienda, sin costo. Despacho a domicilio: no disponible por ahora."],
              ["Paga y retira", "Pagas online al confirmar y retiras en la sucursal elegida."],
            ].map(([t, d], i) => (
              <li key={t} className="flex flex-col gap-2 border-t border-(--ink) pt-4">
                <span className="flex items-baseline gap-2.5 text-[17px] font-medium"><span className="pdr-num text-(--accent)">{i + 1}.</span>{t}</span>
                <span className="text-[15px] leading-relaxed text-(--mute)">{d}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
