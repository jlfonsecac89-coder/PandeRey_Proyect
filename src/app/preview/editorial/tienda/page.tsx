import Link from "next/link";
import { EditorialChapter } from "@/components/preview/variants/editorial/EditorialCatalog";
import { E, ROMAN } from "@/components/preview/variants/paths";
import { categories, products } from "@/lib/preview/demo-data";

export default function EditorialShop() {
  return (
    <div className="pv-wrap pb-20 pt-8 md:pb-24 md:pt-12">
      <div className="mb-12 grid gap-6 md:mb-16 md:grid-cols-12">
        <div className="md:col-span-6">
          <h1 className="pve-serif pv-display text-(--ivory)">La tienda</h1>
          <p className="mt-4 max-w-[42ch] leading-relaxed text-(--mute)">
            {products.length} piezas en {categories.length} capítulos. Catálogo y precios de ejemplo, salvo el Pan de Jamón.
          </p>
        </div>
        <nav aria-label="Capítulos" className="md:col-span-5 md:col-start-8">
          <ol className="border-t border-(--line) text-[15px]">
            {categories.map((c, i) => (
              <li key={c.slug} className="border-b border-(--line)">
                <Link href={`#${c.slug}`} className="group flex items-baseline gap-4 py-2.5 text-(--ivory)">
                  <span className="pve-roman w-7">{ROMAN[i]}</span>
                  <span className="pve-serif flex-1 text-[1.25rem] transition-colors group-hover:text-(--accent)">{c.name}</span>
                  <span className="pv-cap">{products.filter((p) => p.category === c.slug).length}</span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      <div className="flex flex-col gap-16 md:gap-20">
        {categories.map((c, i) => (
          <EditorialChapter key={c.slug} cat={c} priority={i === 0} />
        ))}
      </div>
      <p className="pv-cap mt-14"><Link href={E} className="pdr-link">← Portada</Link></p>
    </div>
  );
}
