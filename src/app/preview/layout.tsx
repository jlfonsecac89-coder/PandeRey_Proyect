import type { Metadata } from "next";
import Link from "next/link";
import { Instrument_Serif, Geist } from "next/font/google";
import { BaseOnly } from "@/components/preview/BaseOnly";
import { PreviewCartProvider } from "@/components/preview/PreviewCart";
import { PreviewHeader } from "@/components/preview/PreviewHeader";
import { MobileCartBar, PreviewCartDrawer } from "@/components/preview/PreviewCartDrawer";
import { PreviewSeal } from "@/components/preview/PreviewSeal";
import { PreviewCookieDemo } from "@/components/preview/PreviewCookieDemo";
import { DEMO_NOTICE, categories, stores } from "@/lib/preview/demo-data";
import "./preview.css";

// Mockup navegable, dirección B "El pliego". Aislado de producción: sin
// Supabase, sin Mercado Pago, sin Server Actions, carrito propio. No indexar.
// Las fuentes se cargan solo en /preview.
const instrumentSerif = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pan de Rey · Mockup",
  robots: { index: false, follow: false },
};

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`preview-pande-rey ${instrumentSerif.variable} ${geist.variable} flex min-h-screen flex-col`}>
      <PreviewCartProvider>
        <div role="note" className="bg-[#0b0b0b] px-4 py-2 text-center text-[12px] leading-snug text-[#d6ccb7]">
          <span className="mr-2 rounded-full bg-[#d4af37] px-2 py-0.5 font-medium text-[#0b0b0b]">Mockup</span>
          {DEMO_NOTICE}
        </div>
        <BaseOnly><PreviewHeader /></BaseOnly>
        <main className="flex-1">
          {children}
          <BaseOnly><div aria-hidden className="h-24 md:hidden" /></BaseOnly>
        </main>
        <BaseOnly>
        <footer className="pdr-night">
          <div className="mx-auto grid max-w-[1280px] gap-12 px-5 pb-12 pt-16 md:grid-cols-12 md:gap-6 md:px-10 md:pt-20">
            <div className="flex flex-col gap-6 md:col-span-5">
              <PreviewSeal size={64} />
              <p className="pdr-serif pdr-title">
                Raíces venezolanas,
                <br />
                <i className="text-(--accent)">alma chilena.</i>
              </p>
            </div>
            <nav aria-label="Pie" className="flex flex-col gap-2.5 text-[15px] md:col-span-2 md:col-start-7">
              <span className="mb-1 text-[13px] text-(--mute)">Tienda</span>
              <Link href="/preview/tienda" className="pdr-link self-start">Toda la carta</Link>
              {categories.map((c) => (
                <Link key={c.slug} href={`/preview/tienda/${c.slug}`} className="pdr-link self-start">{c.name}</Link>
              ))}
            </nav>
            {stores.map((s) => (
              <div key={s.id} className="flex flex-col gap-1.5 text-[15px] md:col-span-2">
                <span className="mb-1 text-[13px] text-(--mute)">{s.name}</span>
                <span className="text-(--mute)">{s.note}</span>
                <span className="pdr-sim mt-1 self-start">marcador</span>
              </div>
            ))}
          </div>
          <div className="mx-auto flex max-w-[1280px] flex-wrap justify-between gap-3 border-t border-(--line) px-5 py-6 text-[13px] text-(--mute) md:px-10">
            <span>Mockup de diseño · no procesa pedidos ni pagos.</span>
            <span>Retiro en tienda · despacho no disponible por ahora</span>
          </div>
        </footer>
        <PreviewCartDrawer />
        <MobileCartBar />
        </BaseOnly>
        <PreviewCookieDemo />
      </PreviewCartProvider>
    </div>
  );
}
