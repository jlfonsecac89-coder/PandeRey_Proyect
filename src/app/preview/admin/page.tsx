import Link from "next/link";
import { PreviewSeal } from "@/components/preview/PreviewSeal";

const PROPOSALS = [
  {
    id: "obrador",
    title: "A · Obrador Control",
    badge: "Operación primero",
    desc: "Alta densidad operativa: KPIs de cocina arriba, sidebar compacto con indicador lateral dorado, acciones de 1 clic en pedidos/retiros y acceso directo a comandas 80mm.",
    href: "/preview/admin/obrador",
  },
  {
    id: "atelier",
    title: "B · Royal Atelier",
    badge: "Marca y Campañas",
    desc: "Estética editorial premium alineada al Storefront: encabezados en Instrument Serif, filetes oro envejecido, protagonismo de campaña Pan de Jamón y vitrina visual.",
    href: "/preview/admin/atelier",
  },
  {
    id: "reyos",
    title: "C · ReyOS Command Center",
    badge: "Arquitectura 7 dominios",
    desc: "Navegación modular escalable organizada en los 7 grupos propuestos (Dashboard, Operación, Catálogo, Comercial, Clientes, Analítica y Administración).",
    href: "/preview/admin/reyos",
  },
];

export default function AdminProposalsHubPage() {
  return (
    <div className="mx-auto max-w-[1320px] space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2E2820] pb-6">
        <div className="flex items-center gap-4">
          <PreviewSeal size={56} variant="clean" />
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">PMO · Fase 1 · Comparador CMS</p>
            <h1 className="mt-1 text-[1.75rem] font-semibold text-[#FFFFFF]">Tres propuestas comparables del CMS Pan de Rey</h1>
          </div>
        </div>
        <Link href="/preview/modern" className="rounded-full border border-[#A3835B]/60 px-4 py-2 text-[13px] text-[#F5F1E6] hover:border-[#D4AF37] hover:text-[#D4AF37]">
          ← Volver a la tienda mockup
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {PROPOSALS.map((p) => (
          <article key={p.id} className="flex flex-col justify-between rounded-2xl border border-[#2E2820] bg-[#161616] p-6 transition-colors hover:border-[#D4AF37]/70">
            <div>
              <span className="inline-block rounded-full bg-[#D4AF37]/15 px-3 py-1 text-[11px] font-semibold text-[#D4AF37]">{p.badge}</span>
              <h2 className="mt-3 text-[1.25rem] font-semibold text-[#FFFFFF]">{p.title}</h2>
              <p className="mt-2.5 text-[14px] leading-relaxed text-[#B2A996]">{p.desc}</p>
            </div>
            <Link href={p.href} className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-[#D4AF37] px-5 text-[13.5px] font-semibold text-[#0B0B0B] hover:bg-[#F5F1E6]">
              Abrir propuesta →
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
