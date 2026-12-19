import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignPicker } from "@/components/preview/CampaignPicker";
import { ProductCard } from "@/components/preview/ProductCard";
import { PreviewSeal } from "@/components/preview/PreviewSeal";
import { Shot } from "@/components/preview/Shot";
import { CAMPAIGN_CLOSES, categories, categoryBySlug, formatPrice, productBySlug, products } from "@/lib/preview/demo-data";

export function generateStaticParams() {
  return categories.map((c) => ({ categoria: c.slug }));
}

export default async function PreviewCategory({ params }: { params: Promise<{ categoria: string }> }) {
  const { categoria } = await params;
  const cat = categoryBySlug(categoria);
  if (!cat) notFound();
  const list = products.filter((p) => p.category === cat.slug);
  const others = categories.filter((c) => c.slug !== cat.slug);

  // Navidad es el capítulo nocturno: la página entera pasa a noche y el
  // producto insignia vuelve a ser protagonista.
  if (cat.slug === "navidad") {
    const jamon = productBySlug("pan-de-jamon")!;
    return (
      <div className="pdr-night -mb-24 pb-24 md:mb-0 md:pb-0">
        <section className="mx-auto max-w-[1280px] px-5 pb-20 pt-10 md:px-10 md:pb-28 md:pt-14">
          <nav aria-label="Ruta" className="mb-8 text-[14px] text-(--mute)">
            <Link href="/preview/tienda" className="pdr-link">La carta</Link> <span aria-hidden>/</span> <span aria-current="page">Navidad</span>
          </nav>
          <div className="grid gap-10 md:grid-cols-12 md:gap-6">
            <div className="min-w-0 md:col-span-6">
              <Shot src={jamon.image} alt="Pan de Jamón cortado (foto IA provisional)" kind="season" sizes="(max-width: 768px) 100vw, 50vw" priority className="aspect-[4/5] w-full md:sticky md:top-24 lg:aspect-square" />
            </div>
            <div className="flex min-w-0 flex-col gap-8 md:col-span-5 md:col-start-8">
              <PreviewSeal size={56} />
              <div className="flex flex-col gap-4">
                <h1 className="pdr-serif pdr-title">Navidad 2026: <i className="text-(--accent)">Pan de Jamón por encargo.</i></h1>
                <p className="max-w-[46ch] text-[16px] leading-relaxed text-(--mute)">{jamon.description}</p>
              </div>
              <dl className="grid grid-cols-3 border-y border-(--line)">
                {[["Precio", formatPrice(jamon.price)], ["Encargos hasta", CAMPAIGN_CLOSES.replace(" de diciembre", " dic")], ["Retiros", "20–24 · 28–31 dic"]].map(([k, v], i) => (
                  <div key={k} className={`flex flex-col gap-1 py-4 ${i ? "border-l border-(--line) pl-4" : "pr-4"}`}>
                    <dt className="text-[13px] text-(--mute)">{k}</dt>
                    <dd className="pdr-serif pdr-num text-[1.25rem] leading-tight md:text-[1.5rem] [text-wrap:balance]">{v}</dd>
                  </div>
                ))}
              </dl>
              <CampaignPicker withVariants />
              <Link href="/preview/producto/pan-de-jamon" className="pdr-link self-start text-[15px] text-(--accent)">Ver la ficha completa →</Link>
            </div>
          </div>
        </section>
        <OtherCategories others={others} />
      </div>
    );
  }

  return (
    <>
      <section className="mx-auto max-w-[1280px] px-5 pt-8 md:px-10 md:pt-12">
        <nav aria-label="Ruta" className="mb-6 text-[14px] text-(--mute)">
          <Link href="/preview/tienda" className="pdr-link">La carta</Link> <span aria-hidden>/</span> <span aria-current="page">{cat.name}</span>
        </nav>
        <div className="grid gap-6 md:grid-cols-12 md:items-end">
          <h1 className="pdr-serif pdr-title md:col-span-6">{cat.name}</h1>
          <p className="text-[16px] text-(--mute) md:col-span-6 md:text-right">{cat.blurb} · {list.length} {list.length === 1 ? "producto" : "productos"} · precios de ejemplo</p>
        </div>
        <Shot src={cat.image} alt="" kind="category" sizes="(max-width: 1280px) 100vw, 1200px" priority className="pdr-unwrap mt-8 aspect-[2/1] w-full md:aspect-[4/1]" />
      </section>

      <section className="mx-auto max-w-[1280px] px-5 pb-20 pt-10 md:px-10 md:pb-28">
        <ul className="border-t border-(--ink) md:grid md:grid-cols-2 md:gap-x-16 md:border-t-0">
          {list.map((p, i) => (
            <li key={p.slug} className={`border-b border-(--line) ${i < 2 ? "md:border-t md:border-t-(--ink)" : ""}`}>
              <ProductCard p={p} priority={i < 2} />
            </li>
          ))}
        </ul>
      </section>
      <OtherCategories others={others} />
    </>
  );
}

function OtherCategories({ others }: { others: { slug: string; name: string }[] }) {
  return (
    <nav aria-label="Otras categorías" className="border-t border-(--line)">
      <ul className="mx-auto grid max-w-[1280px] grid-cols-2 md:grid-cols-4">
        {others.map((c) => (
          <li key={c.slug} className="border-b border-(--line) odd:border-r md:border-b-0 md:border-r md:last:border-r-0">
            <Link href={`/preview/tienda/${c.slug}`} className="group flex items-center justify-between px-5 py-6 md:px-10">
              <span className="pdr-serif text-[1.5rem] transition-colors group-hover:text-(--accent)">{c.name}</span>
              <span aria-hidden className="transition-transform duration-500 group-hover:translate-x-1">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
