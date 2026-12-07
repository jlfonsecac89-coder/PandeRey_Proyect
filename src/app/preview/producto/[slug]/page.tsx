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
    <>
      <div className="mx-auto grid max-w-[1312px] gap-8 md:grid-cols-12 md:px-8 md:pt-8">
        <div className="min-w-0 md:col-span-7">
          <div className="md:sticky md:top-24">
            <Shot src={p.image} alt={`${p.name} (foto provisional)`} kind={p.campaign ? "season" : "product"} sizes="(max-width: 768px) 100vw, 58vw" priority sold={!p.available} className="aspect-[4/5] w-full md:aspect-[5/6]" />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-8 px-5 pb-16 md:col-span-5 md:px-0 md:pb-24 md:pt-6">
          <nav aria-label="Ruta" className="text-xs text-(--pdr-sand)">
            <Link href="/preview/tienda" className="pdr-link">Tienda</Link> <span aria-hidden>/</span>{" "}
            <Link href={`/preview/tienda/${cat.slug}`} className="pdr-link">{cat.name}</Link>
          </nav>
          <div className="flex flex-col gap-4">
            {p.tag && <p className="pdr-eyebrow text-(--pdr-gold)">{p.tag}</p>}
            <h1 className="pdr-serif text-[clamp(3rem,6.4vw,5.5rem)] leading-[0.9] [overflow-wrap:anywhere]">{p.name}</h1>
            <p className="flex items-baseline gap-3">
              <span className="pdr-num text-3xl">{formatPrice(p.price)}</span>
              {p.demoPrice ? <span className="pdr-sim">precio demo</span> : <span className="text-xs text-(--pdr-sand)">por unidad</span>}
            </p>
          </div>
          <p className="max-w-md text-base leading-relaxed text-(--pdr-ivory)/85">{p.description}</p>

          <dl className="grid grid-cols-2 border-y border-(--pdr-line) text-sm">
            <div className="flex flex-col gap-1 border-r border-(--pdr-line) py-4 pr-4">
              <dt className="pdr-eyebrow text-(--pdr-sand)">Disponibilidad</dt>
              <dd className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${p.available ? "bg-(--pdr-gold)" : "bg-(--pdr-sand)/50"}`} />
                {p.campaign ? "Por encargo" : p.available ? "Disponible" : "No disponible"}
                {p.demoAvailability || (!p.campaign && p.demoPrice) ? <span className="pdr-sim">ejemplo</span> : null}
              </dd>
            </div>
            <div className="flex flex-col gap-1 py-4 pl-4">
              <dt className="pdr-eyebrow text-(--pdr-sand)">Entrega</dt>
              <dd>Retiro en tienda</dd>
            </div>
          </dl>

          {p.campaign ? <CampaignPicker withVariants /> : <ProductBuy p={p} />}

          <div className="flex flex-col gap-3 border border-dashed border-(--pdr-line) p-5 text-sm">
            <p className="flex items-center gap-2"><span className="pdr-eyebrow text-(--pdr-sand)">Ficha del producto</span><span className="pdr-sim">pendiente</span></p>
            <p className="text-(--pdr-sand)">Ingredientes, alérgenos, formato y porciones se cargan desde el catálogo real. Este bloque muestra dónde irán.</p>
          </div>

          <p className="text-xs leading-relaxed text-(--pdr-sand)">
            Despacho a domicilio no disponible por ahora. {p.demoPrice ? "Descripción genérica y precio de ejemplo hasta conectar el catálogo real." : "Descripción provisional; precio y variantes según la campaña vigente."}
          </p>
        </div>
      </div>

      <section className="border-t border-(--pdr-line)">
        <div className="mx-auto max-w-[1312px] px-5 py-16 md:px-8 md:py-20">
          <h2 className="pdr-serif mb-10 text-4xl md:text-5xl">También se lleva</h2>
          <div className="pdr-rail -mx-5 flex gap-4 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
            {related.map((r) => (
              <div key={r.slug} className="w-[62vw] shrink-0 md:w-auto">
                <ProductCard p={r} />
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
