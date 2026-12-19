import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PreviewSeal } from "@/components/preview/PreviewSeal";
import { CuratedHeader } from "@/components/preview/variants/curated/CuratedParts";
import { C } from "@/components/preview/variants/paths";
import { ScrollProgress, VariantDrawer } from "@/components/preview/variants/VariantKit";
import { categories, stores } from "@/lib/preview/demo-data";
import "../variants.css";

export const metadata: Metadata = { title: "Pan de Rey · C · Curated Commerce (mockup)" };

export default function CuratedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pv-curated flex min-h-full flex-col">
      <ScrollProgress />
      <Suspense fallback={<div className="h-[109px] border-b border-(--line)" />}>
        <CuratedHeader />
      </Suspense>
      <div className="flex-1">{children}</div>
      <footer className="mt-10 border-t border-(--line) bg-(--paper-2)/60">
        <div className="pv-wrap grid gap-8 py-12 text-[13.5px] sm:grid-cols-2 md:grid-cols-4">
          <div className="flex flex-col gap-3">
            <PreviewSeal size={48} />
            <p className="font-medium text-(--ivory)">Raíces venezolanas, <span className="text-(--accent)">alma chilena.</span></p>
          </div>
          <nav aria-label="Tienda" className="flex flex-col gap-1.5">
            <p className="mb-1 font-semibold text-(--ink)">Tienda</p>
            {categories.map((c) => <Link key={c.slug} href={`${C}/tienda/${c.slug}`} className="text-(--mute) transition-colors hover:text-(--accent)">{c.name}</Link>)}
          </nav>
          <div className="flex flex-col gap-1.5">
            <p className="mb-1 font-semibold text-(--ink)">Compra</p>
            <span className="text-(--mute)">Retiro en tienda sin costo</span>
            <span className="text-(--mute)">Pago online al confirmar</span>
            <span className="text-(--mute)">Despacho: no disponible por ahora</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <p className="mb-1 font-semibold text-(--ink)">Sucursales</p>
            {stores.map((s) => <span key={s.id} className="text-(--mute)">{s.name}: {s.note.toLowerCase()}</span>)}
          </div>
        </div>
        <p className="pv-wrap pv-cap border-t border-(--line) py-4">Mockup de diseño, dirección C (Curated Commerce) · no procesa pedidos ni pagos.</p>
      </footer>
      <VariantDrawer base={C} shape="edge" titleClass="text-[1.125rem] font-semibold" />
    </div>
  );
}
