import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CampaignPicker } from "@/components/preview/CampaignPicker";
import { CuratedShop } from "@/components/preview/variants/curated/CuratedParts";
import { categories, categoryBySlug } from "@/lib/preview/demo-data";

export function generateStaticParams() {
  return categories.map((c) => ({ categoria: c.slug }));
}

export default async function CuratedCategory({ params }: { params: Promise<{ categoria: string }> }) {
  const { categoria } = await params;
  const cat = categoryBySlug(categoria);
  if (!cat) notFound();
  return (
    <>
      <Suspense>
        <CuratedShop category={cat.slug} />
      </Suspense>
      {cat.slug === "navidad" && (
        <section className="pv-wrap pb-12">
          <div className="rounded-2xl border border-(--accent-aged)/45 bg-(--paper-2) p-5 md:p-6">
            <h2 className="pvc-h2 mb-4 text-(--ink)">Encarga tu Pan de Jamón</h2>
            <CampaignPicker withVariants />
          </div>
        </section>
      )}
    </>
  );
}
