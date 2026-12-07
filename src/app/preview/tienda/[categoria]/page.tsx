import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignPicker } from "@/components/preview/CampaignPicker";
import { ProductCard } from "@/components/preview/ProductCard";
import { Shot } from "@/components/preview/Shot";
import { categories, categoryBySlug, products } from "@/lib/preview/demo-data";

export function generateStaticParams() {
  return categories.map((c) => ({ categoria: c.slug }));
}

export default async function PreviewCategory({ params }: { params: Promise<{ categoria: string }> }) {
  const { categoria } = await params;
  const cat = categoryBySlug(categoria);
  if (!cat) notFound();
  const list = products.filter((p) => p.category === cat.slug);
  const season = cat.slug === "navidad";
  const others = categories.filter((c) => c.slug !== cat.slug);

  return (
    <>
      <section className="relative">
        <Shot src={cat.image} alt="" kind={season ? "season" : "category"} sizes="100vw" priority className="h-[56vh] min-h-80 w-full md:h-[62vh]" />
        <div className="absolute inset-x-0 bottom-0 z-[3]">
          <div className="mx-auto max-w-[1312px] px-5 pb-8 md:px-8 md:pb-12">
            <nav aria-label="Ruta" className="mb-4 text-xs text-(--pdr-sand)">
              <Link href="/preview/tienda" className="pdr-link">Tienda</Link> <span aria-hidden>/</span> <span aria-current="page">{cat.name}</span>
            </nav>
            <h1 className="pdr-serif text-[4.4rem] leading-[0.88] md:text-[9rem]">{cat.name}</h1>
            <p className="mt-3 text-base text-(--pdr-ivory)/85">{cat.blurb}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1312px] px-5 py-12 md:px-8 md:py-20">
        {season ? (
          <div className="grid gap-10 md:grid-cols-12 md:gap-8">
            <div className="min-w-0 md:col-span-5">
              <ProductCard p={list[0]} variant="row" />
              <p className="mt-6 text-sm leading-relaxed text-(--pdr-sand)">
                Encargos hasta el 15 de diciembre. Retiro en tienda los días 20 al 24 y 28 al 31 de diciembre.
              </p>
            </div>
            <div className="min-w-0 md:col-span-6 md:col-start-7">
              <h2 className="pdr-serif mb-6 text-4xl">Elige tu día</h2>
              <CampaignPicker withVariants />
            </div>
          </div>
        ) : (
          <>
            <p className="mb-8 text-sm text-(--pdr-sand)">{list.length} {list.length === 1 ? "producto" : "productos"} · catálogo y precios de ejemplo</p>
            <div className="hidden items-end gap-8 md:grid md:grid-cols-12">
              {list.map((p, i) => (
                <div key={p.slug} className={list.length % 3 === 0 ? "md:col-span-4" : i === 0 ? "md:col-span-6" : "md:col-span-3"}>
                  <ProductCard p={p} priority={i < 3} />
                </div>
              ))}
            </div>
            <div className="md:hidden">
              {list.map((p) => (
                <ProductCard key={p.slug} p={p} variant="row" />
              ))}
            </div>
          </>
        )}
      </section>

      <nav aria-label="Otras categorías" className="border-t border-(--pdr-line)">
        <ul className="mx-auto grid max-w-[1312px] md:grid-cols-4">
          {others.map((c) => (
            <li key={c.slug} className="border-b border-(--pdr-line) md:border-b-0 md:border-r last:border-r-0">
              <Link href={`/preview/tienda/${c.slug}`} className="pdr-index-row flex items-center justify-between px-5 py-6 md:px-8">
                <span className="pdr-serif text-3xl">{c.name}</span>
                <span aria-hidden>→</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
