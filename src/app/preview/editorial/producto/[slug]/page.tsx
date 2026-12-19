import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignPicker } from "@/components/preview/CampaignPicker";
import { ProductBuy } from "@/components/preview/ProductBuy";
import { Shot } from "@/components/preview/Shot";
import { SharedProductCard } from "@/components/preview/variants/VariantKit";
import { E, ROMAN } from "@/components/preview/variants/paths";
import { categories, categoryBySlug, formatPrice, products } from "@/lib/preview/demo-data";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export default async function EditorialProduct({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = products.find((x) => x.slug === slug);
  if (!p) notFound();
  const cat = categoryBySlug(p.category)!;
  const ci = categories.indexOf(cat);
  const related = products.filter((x) => x.slug !== p.slug && !x.campaign && x.available).slice(0, 4);

  return (
    <div>
      <article className="pv-wrap grid gap-10 pb-16 pt-8 md:grid-cols-12 md:gap-8 md:pb-24 md:pt-12">
        <figure className="min-w-0 md:col-span-6">
          <div className="md:sticky md:top-24">
            <Shot src={p.image} alt={`${p.name} (foto IA provisional)`} kind={p.campaign ? "season" : "product"} sizes="(max-width: 768px) 100vw, 640px" priority sold={!p.available} className="pve-plate aspect-square w-full" />
            <figcaption className="pv-cap mt-2">Lámina — {p.name}. Fotografía generada con IA, provisional.</figcaption>
          </div>
        </figure>
        <div className="flex min-w-0 flex-col gap-6 md:col-span-5 md:col-start-8 md:pt-2">
          <nav aria-label="Ruta" className="pv-cap">
            <Link href={`${E}/tienda`} className="pdr-link">La tienda</Link> / <Link href={`${E}/tienda/${cat.slug}`} className="pdr-link">{ROMAN[ci]}. {cat.name}</Link>
          </nav>
          <div>
            <h1 className="pve-serif pv-display text-(--ivory)">{p.name}</h1>
            <p className="mt-3 flex flex-wrap items-baseline gap-3">
              <span className="pdr-num text-[1.5rem] font-semibold text-(--accent)">{formatPrice(p.price)}</span>
              {p.demoPrice && <span className="pdr-sim">precio de ejemplo</span>}
            </p>
          </div>
          <p className="pve-drop leading-relaxed text-(--ivory)/90">{p.description}</p>
          <dl className="border-t border-(--line) text-[14px]">
            {[
              ["Disponibilidad", p.campaign ? "Por encargo" : p.available ? "Disponible" : "No disponible", p.demoAvailability || (!p.campaign && p.demoPrice) ? "ejemplo" : ""],
              ["Entrega", "Retiro en tienda", ""],
              ["Ingredientes y alérgenos", "Desde el catálogo real", "pendiente"],
            ].map(([k, v, tag]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 border-b border-(--line) py-2.5">
                <dt className="pv-cap">{k}</dt>
                <dd className="flex items-baseline gap-2 text-right text-(--ivory)">{v}{tag && <span className="pdr-sim">{tag}</span>}</dd>
              </div>
            ))}
          </dl>
          <div className="rounded-2xl border border-(--accent-aged)/40 bg-(--paper-2) p-5">
            {p.campaign ? <CampaignPicker withVariants /> : <ProductBuy p={p} />}
          </div>
          <p className="pv-cap">Despacho a domicilio no disponible por ahora.</p>
        </div>
      </article>
      <section className="border-t border-(--line)">
        <div className="pv-wrap py-14 md:py-20">
          <h2 className="pve-serif pv-h2 mb-8 text-(--ivory)">También en la tienda</h2>
          <div className="pv-grid">
            {related.map((r) => (
              <SharedProductCard key={r.slug} p={r} base={E} flavor="editorial" />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
