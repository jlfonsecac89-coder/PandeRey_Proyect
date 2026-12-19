import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignPicker } from "@/components/preview/CampaignPicker";
import { ProductBuy } from "@/components/preview/ProductBuy";
import { SharedProductCard } from "@/components/preview/variants/VariantKit";
import { C } from "@/components/preview/variants/paths";
import { categoryBySlug, formatPrice, products } from "@/lib/preview/demo-data";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export default async function CuratedProduct({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = products.find((x) => x.slug === slug);
  if (!p) notFound();
  const cat = categoryBySlug(p.category)!;
  const related = products.filter((x) => x.slug !== p.slug).slice(0, 4);

  return (
    <div className="pv-wrap pt-6 md:pt-8">
      <nav aria-label="Ruta" className="mb-4 text-[12.5px] text-(--mute)">
        <Link href={C} className="hover:text-(--ink)">Inicio</Link> / <Link href={`${C}/tienda`} className="hover:text-(--ink)">Tienda</Link> / <Link href={`${C}/tienda/${cat.slug}`} className="hover:text-(--ink)">{cat.name}</Link>
      </nav>
      <div className="grid gap-8 md:grid-cols-12 md:gap-10">
        <div className="min-w-0 md:col-span-6">
          <div className="relative aspect-square overflow-hidden rounded-2xl border border-(--line) bg-(--paper-2) md:sticky md:top-32">
            <Image src={p.image} alt={`${p.name} (foto IA provisional)`} fill priority sizes="(max-width: 768px) 100vw, 560px" className={`object-cover ${p.available ? "" : "grayscale brightness-75"}`} />
            <span className="pdr-ai">Foto IA provisional</span>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-5 pb-10 md:col-span-6">
          <div>
            <Link href={`${C}/tienda/${cat.slug}`} className="text-[12.5px] font-semibold uppercase tracking-wide text-(--accent) hover:underline">{cat.name}</Link>
            <h1 className="pvc-h1 mt-1 text-(--ink)">{p.name}</h1>
            <p className="mt-3 flex flex-wrap items-baseline gap-2">
              <span className="pdr-num text-[1.5rem] font-semibold text-(--accent)">{formatPrice(p.price)}</span>
              <span className="text-[12.5px] text-(--mute)">{p.demoPrice ? "precio de ejemplo" : "por unidad"}</span>
            </p>
            <p className="mt-2 flex items-center gap-2 text-[13px] text-(--ivory)">
              <span className={`h-2 w-2 rounded-full ${p.available ? "bg-(--accent)" : "bg-(--mute)"}`} />
              {p.campaign ? "Por encargo · elige día de retiro" : p.available ? "Disponible para retiro" : "No disponible"}
              {(p.demoAvailability || (!p.campaign && p.demoPrice)) && <span className="pdr-sim">ejemplo</span>}
            </p>
          </div>
          <p className="text-[15px] leading-relaxed text-(--mute)">{p.description}</p>
          <div className="rounded-2xl border border-(--line) bg-(--paper-2) p-5">{p.campaign ? <CampaignPicker withVariants /> : <ProductBuy p={p} />}</div>
          <div className="divide-y divide-(--line) border-y border-(--line) text-[14px]">
            {[
              ["Retiro y pago", "Retiro en tienda sin costo. Pagas online al confirmar. Despacho a domicilio no disponible por ahora."],
              ["Ingredientes y alérgenos", "Se cargarán desde el catálogo real (pendiente)."],
              ["Sobre las fotos", "Imágenes generadas con IA, provisionales hasta la sesión de fotografía real."],
            ].map(([t, d], i) => (
              <details key={t} open={i === 0} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-(--ivory)">{t}<span className="text-(--accent) transition-transform group-open:rotate-45">+</span></summary>
                <p className="mt-2 text-[13.5px] leading-relaxed text-(--mute)">{d}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
      <section className="border-t border-(--line) pb-8 pt-10 md:pt-12">
        <h2 className="pvc-h2 mb-5 text-(--ink)">También te puede gustar</h2>
        <div className="pv-grid">
          {related.map((r) => <SharedProductCard key={r.slug} p={r} base={C} flavor="curated" />)}
        </div>
      </section>
    </div>
  );
}
