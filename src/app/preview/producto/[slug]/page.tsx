import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignPicker } from "@/components/preview/CampaignPicker";
import { ProductBuy } from "@/components/preview/ProductBuy";
import { ProductCard } from "@/components/preview/ProductCard";
import { Shot } from "@/components/preview/Shot";
import { categoryBySlug, formatPrice, products } from "@/lib/preview/demo-data";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export default async function PreviewProduct({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = products.find((x) => x.slug === slug);
  if (!p) notFound();
  const cat = categoryBySlug(p.category)!;
  const related = products.filter((x) => x.slug !== p.slug && !x.campaign && x.available).slice(0, 4);

  return (
    // El Pan de Jamón vive en el capítulo nocturno; el resto, en el pliego.
    <div className={p.campaign ? "pdr-night -mb-24 pb-24 md:mb-0 md:pb-0" : ""}>
      <div className="mx-auto grid max-w-[1280px] gap-8 px-5 pt-6 md:grid-cols-12 md:gap-6 md:px-10 md:pt-10">
        <div className="min-w-0 md:col-span-6">
          <div className="md:sticky md:top-24">
            <Shot src={p.image} alt={`${p.name} (foto IA provisional)`} kind={p.campaign ? "season" : "product"} sizes="(max-width: 768px) 100vw, 50vw" priority sold={!p.available} className="aspect-[4/5] w-full lg:aspect-square" />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-7 pb-16 md:col-span-5 md:col-start-8 md:pb-24 md:pt-2">
          <nav aria-label="Ruta" className="text-[14px] text-(--mute)">
            <Link href="/preview/tienda" className="pdr-link">La carta</Link> <span aria-hidden>/</span>{" "}
            <Link href={`/preview/tienda/${cat.slug}`} className="pdr-link">{cat.name}</Link>
          </nav>
          <div className="flex flex-col gap-3">
            <h1 className="pdr-serif pdr-title [overflow-wrap:anywhere]">{p.name}</h1>
            <p className="flex flex-wrap items-baseline gap-3">
              <span className="pdr-num text-[1.75rem] font-medium leading-none">{formatPrice(p.price)}</span>
              {p.demoPrice ? <span className="pdr-sim">precio de ejemplo</span> : <span className="text-[14px] text-(--mute)">por unidad</span>}
            </p>
          </div>
          <p className="max-w-[48ch] text-[16px] leading-relaxed">{p.description}</p>

          <dl className="border-t border-(--ink) text-[15px]">
            {[
              ["Disponibilidad", p.campaign ? "Por encargo" : p.available ? "Disponible" : "No disponible", p.demoAvailability || (!p.campaign && p.demoPrice) ? "ejemplo" : ""],
              ["Entrega", "Retiro en tienda", ""],
              ["Ingredientes y alérgenos", "Se cargan desde el catálogo real", "pendiente"],
            ].map(([k, v, tag]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 border-b border-(--line) py-3">
                <dt className="text-(--mute)">{k}</dt>
                <dd className="flex items-baseline gap-2 text-right">
                  {k === "Disponibilidad" && <span className={`inline-block h-2 w-2 rounded-full ${p.available ? "bg-(--accent)" : "bg-(--mute)/50"}`} />}
                  {v}
                  {tag && <span className="pdr-sim">{tag}</span>}
                </dd>
              </div>
            ))}
          </dl>

          {p.campaign ? <CampaignPicker withVariants /> : <ProductBuy p={p} />}

          <p className="text-[13px] leading-relaxed text-(--mute)">
            Despacho a domicilio no disponible por ahora. {p.demoPrice ? "Descripción genérica y precio de ejemplo hasta conectar el catálogo real." : "Descripción provisional; precio y variantes según la campaña vigente."}
          </p>
        </div>
      </div>

      <section className="border-t border-(--line)">
        <div className="mx-auto max-w-[1280px] px-5 py-14 md:px-10 md:py-20">
          <h2 className="pdr-serif pdr-h2 mb-8">También se lleva</h2>
          <div className="pdr-rail -mx-5 flex gap-4 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
            {related.map((r) => (
              <div key={r.slug} className="w-[58vw] shrink-0 md:w-auto">
                <ProductCard p={r} variant="plate" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
