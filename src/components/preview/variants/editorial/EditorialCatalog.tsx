import Link from "next/link";
import { categories, products, type PreviewCategory } from "@/lib/preview/demo-data";
import { E, ROMAN } from "../paths";
import { SharedProductCard } from "../VariantKit";

export function EditorialChapter({ cat, priority }: { cat: PreviewCategory; figStart?: number; priority?: boolean }) {
  const i = categories.findIndex((c) => c.slug === cat.slug);
  const list = products.filter((p) => p.category === cat.slug);
  return (
    <section id={cat.slug} className="scroll-mt-24">
      <header className="mb-8 flex flex-wrap items-baseline justify-between gap-4 border-t border-(--accent-aged)/50 pt-5 md:mb-10">
        <div className="flex items-baseline gap-4">
          <span className="pve-roman text-[1.5rem]">{ROMAN[i]}</span>
          <h2 className="pve-serif pv-h2 text-(--ivory)">
            <Link href={`${E}/tienda/${cat.slug}`} className="transition-colors hover:text-(--accent)">{cat.name}</Link>
          </h2>
        </div>
        <p className="pv-cap">{cat.blurb} · {list.length} {list.length === 1 ? "pieza" : "piezas"}</p>
      </header>
      <div className="pv-grid">
        {list.map((p, k) => (
          <SharedProductCard key={p.slug} p={p} base={E} flavor="editorial" priority={priority && k < 2} />
        ))}
      </div>
    </section>
  );
}

export function figStartFor(slug: string) {
  let n = 1;
  for (const c of categories) {
    if (c.slug === slug) return n;
    n += products.filter((p) => p.category === c.slug).length;
  }
  return n;
}
