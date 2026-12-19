import { notFound } from "next/navigation";
import { CampaignPicker } from "@/components/preview/CampaignPicker";
import { ModernShopCatalog } from "@/components/preview/variants/modern/ModernShopCatalog";
import { categories, categoryBySlug } from "@/lib/preview/demo-data";

export function generateStaticParams() {
  return categories.map((c) => ({ categoria: c.slug }));
}

export default async function ModernCategory({ params }: { params: Promise<{ categoria: string }> }) {
  const { categoria } = await params;
  const cat = categoryBySlug(categoria);
  if (!cat) notFound();

  return (
    <>
      <ModernShopCatalog initialCategory={cat.slug} />
      {cat.slug === "navidad" && (
        <section className="pv-wrap pb-12">
          <div className="pvm-panel rounded-2xl p-5 md:p-7">
            <h2 className="pvm-h2 mb-4 text-(--ink)">Encarga tu Pan de Jamón</h2>
            <CampaignPicker withVariants />
          </div>
        </section>
      )}
    </>
  );
}
