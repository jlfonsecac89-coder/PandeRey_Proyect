import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignPicker } from "@/components/preview/CampaignPicker";
import { ProductBuy } from "@/components/preview/ProductBuy";
import { ModernGallery } from "@/components/preview/variants/modern/ModernParts";
import { SharedProductCard } from "@/components/preview/variants/VariantKit";
import { M } from "@/components/preview/variants/paths";
import { categoryBySlug, formatPrice, products } from "@/lib/preview/demo-data";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export default async function ModernProduct({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = products.find((x) => x.slug === slug);
  if (!p) notFound();
  const cat = categoryBySlug(p.category)!;
  const related = products.filter((x) => x.slug !== p.slug && !x.campaign).slice(0, 4);

  return (
    <>
      <div className="pv-wrap grid gap-8 pt-6 md:grid-cols-12 md:gap-10 md:pt-10">
        <div className="min-w-0 md:col-span-6">
          <ModernGallery src={p.image} images={p.images} name={p.name} sold={!p.available} />
        </div>
        <div className="flex min-w-0 flex-col gap-6 pb-10 md:col-span-6 md:pt-2">
          <nav aria-label="Ruta" className="text-[13px] text-(--mute)">
            <Link href={`${M}/tienda`} className="pdr-link">Tienda</Link> / <Link href={`${M}/tienda/${cat.slug}`} className="pdr-link">{cat.name}</Link>
          </nav>
          <div>
            <h1 className="pvm-display text-(--ink)">{p.name}</h1>
            <p className="mt-3 flex flex-wrap items-center gap-3">
              <span className="pdr-num text-[1.5rem] font-semibold text-(--accent)">{formatPrice(p.price)}</span>
              {p.demoPrice && <span className="pdr-sim">precio de ejemplo</span>}
            </p>
          </div>
          <p className="max-w-[46ch] leading-relaxed text-(--mute)">{p.description}</p>
          <ul className="flex flex-wrap gap-2 text-[13px]">
            <li className="rounded-full border border-(--line) bg-(--paper-2) px-3.5 py-2 text-(--ivory)">
              <span className={`mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle ${p.available ? "bg-(--accent)" : "bg-(--mute)"}`} />
              {p.campaign ? "Por encargo" : p.available ? "Disponible" : "No disponible"}
            </li>
            <li className="rounded-full border border-(--line) bg-(--paper-2) px-3.5 py-2 text-(--ivory)">Retiro en tienda · sin costo</li>
            <li className="rounded-full border border-dashed border-(--line) px-3.5 py-2 text-(--mute)">Ingredientes: pendiente</li>
          </ul>
          <div className="pvm-panel rounded-2xl p-5">{p.campaign ? <CampaignPicker withVariants /> : <ProductBuy p={p} />}</div>
          <p className="text-[12.5px] text-(--mute)">Despacho a domicilio no disponible por ahora.</p>
        </div>
      </div>
      <section className="pv-wrap border-t border-(--line) pt-12 md:pt-16">
        <h2 className="pvm-h2 mb-6 text-(--ink)">Sigue explorando</h2>
        <div className="pv-grid">
          {related.map((r) => <SharedProductCard key={r.slug} p={r} base={M} flavor="modern" />)}
        </div>
      </section>
    </>
  );
}
