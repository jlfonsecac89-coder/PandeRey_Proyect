import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignPicker } from "@/components/preview/CampaignPicker";
import { Shot } from "@/components/preview/Shot";
import { EditorialChapter } from "@/components/preview/variants/editorial/EditorialCatalog";
import { E, ROMAN } from "@/components/preview/variants/paths";
import { categories, categoryBySlug } from "@/lib/preview/demo-data";

export function generateStaticParams() {
  return categories.map((c) => ({ categoria: c.slug }));
}

export default async function EditorialCategory({ params }: { params: Promise<{ categoria: string }> }) {
  const { categoria } = await params;
  const cat = categoryBySlug(categoria);
  if (!cat) notFound();
  const i = categories.findIndex((c) => c.slug === cat.slug);
  const night = cat.slug === "navidad";

  return (
    <div>
      <div className="pv-wrap pb-16 pt-8 md:pb-24 md:pt-12">
        <nav aria-label="Ruta" className="pv-cap mb-6"><Link href={`${E}/tienda`} className="pdr-link">La tienda</Link> / Capítulo {ROMAN[i]}</nav>
        <div className="mb-12 grid items-end gap-6 md:mb-16 md:grid-cols-12">
          <h1 className="pve-serif pv-display text-(--ivory) md:col-span-5"><span className="pve-roman mr-3">{ROMAN[i]}.</span>{cat.name}</h1>
          <figure className="md:col-span-6 md:col-start-7">
            <Shot src={cat.image} alt="" kind="category" sizes="(max-width: 768px) 100vw, 560px" priority className="pve-plate aspect-[16/7] w-full" />
            <figcaption className="pv-cap mt-2">{cat.blurb}.</figcaption>
          </figure>
        </div>
        {night ? (
          <div className="grid gap-10 md:grid-cols-12 md:gap-8">
            <div className="md:col-span-6"><EditorialChapter cat={cat} priority /></div>
            <div className="min-w-0 rounded-2xl border border-(--accent-aged)/40 bg-(--paper-2) p-5 md:col-span-6 md:p-7"><CampaignPicker withVariants /></div>
          </div>
        ) : (
          <EditorialChapter cat={cat} priority />
        )}
      </div>
      <nav aria-label="Otros capítulos" className="border-t border-(--line)">
        <ol className="pv-wrap grid grid-cols-2 md:grid-cols-4">
          {categories.filter((c) => c.slug !== cat.slug).map((c) => (
            <li key={c.slug} className="border-b border-(--line) odd:border-r md:border-b-0 md:border-r md:last:border-r-0">
              <Link href={`${E}/tienda/${c.slug}`} className="group flex items-baseline gap-3 px-4 py-5">
                <span className="pve-roman">{ROMAN[categories.indexOf(c)]}</span>
                <span className="pve-serif text-[1.375rem] text-(--ivory) transition-colors group-hover:text-(--accent)">{c.name}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
