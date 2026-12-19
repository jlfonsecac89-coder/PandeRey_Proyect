import type { Metadata } from "next";
import Link from "next/link";
import { PreviewSeal } from "@/components/preview/PreviewSeal";
import { EditorialHeader } from "@/components/preview/variants/editorial/EditorialHeader";
import { E, ROMAN } from "@/components/preview/variants/paths";
import { ScrollProgress, VariantDrawer } from "@/components/preview/variants/VariantKit";
import { categories, stores } from "@/lib/preview/demo-data";
import "../variants.css";

export const metadata: Metadata = { title: "Pan de Rey · A · Editorial Atelier (mockup)" };

export default function EditorialLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pv-editorial flex min-h-full flex-col">
      <ScrollProgress />
      <EditorialHeader />
      <div className="flex-1">{children}</div>
      <footer className="border-t border-(--line) bg-(--paper-2)/50">
        <div className="pv-wrap grid gap-10 py-14 md:grid-cols-12 md:gap-6">
          <div className="flex flex-col gap-5 md:col-span-5">
            <PreviewSeal size={56} />
            <p className="pve-serif text-[1.75rem] leading-[1.1] text-(--ivory)">Raíces venezolanas, <i className="text-(--accent)">alma chilena.</i></p>
          </div>
          <nav aria-label="Capítulos" className="flex flex-col gap-2 text-[14px] md:col-span-3 md:col-start-7">
            <span className="pv-cap mb-1">Capítulos</span>
            {categories.map((c, i) => (
              <Link key={c.slug} href={`${E}/tienda/${c.slug}`} className="pdr-link self-start text-(--ivory)"><span className="pve-roman mr-2">{ROMAN[i]}</span>{c.name}</Link>
            ))}
          </nav>
          <div className="flex flex-col gap-2 text-[14px] md:col-span-3">
            <span className="pv-cap mb-1">Sucursales</span>
            {stores.map((s) => (
              <span key={s.id} className="text-(--ivory)">{s.name} · <span className="text-(--mute)">{s.note}</span></span>
            ))}
          </div>
        </div>
        <p className="pv-wrap pv-cap border-t border-(--line) py-5">
          Colofón — Mockup de diseño, dirección A (Editorial Atelier). No procesa pedidos ni pagos. Retiro en tienda.
        </p>
      </footer>
      <VariantDrawer base={E} shape="edge" titleClass="pve-serif text-[1.75rem]" />
    </div>
  );
}
