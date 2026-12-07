import type { Metadata } from "next";
import Link from "next/link";
import { Instrument_Serif, Geist } from "next/font/google";
import { PreviewCartProvider } from "@/components/preview/PreviewCart";
import { PreviewHeader } from "@/components/preview/PreviewHeader";
import { MobileCartBar, PreviewCartDrawer } from "@/components/preview/PreviewCartDrawer";
import { PreviewSeal } from "@/components/preview/PreviewSeal";
import { PreviewCookieDemo } from "@/components/preview/PreviewCookieDemo";
import { DEMO_NOTICE, stores } from "@/lib/preview/demo-data";
import "./preview.css";

// Mockup navegable de la ruta "Horno de noche". Aislado de producción: sin
// Supabase, sin Mercado Pago, sin Server Actions, carrito propio. No indexar.
// Las fuentes se cargan solo en /preview.
const instrumentSerif = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Pan de Rey · Mockup",
  robots: { index: false, follow: false },
};

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`preview-pande-rey ${instrumentSerif.variable} ${geist.variable} flex min-h-screen flex-col`}>
      <PreviewCartProvider>
        <div role="note" className="border-b border-(--pdr-line) bg-(--pdr-raised) px-4 py-2 text-center text-[11px] leading-snug text-(--pdr-sand)">
          <span className="mr-2 bg-(--pdr-gold) px-1.5 py-0.5 font-medium text-(--pdr-black)">MOCKUP</span>
          {DEMO_NOTICE}
        </div>
        <PreviewHeader />
        <main className="flex-1 pb-24 md:pb-0">{children}</main>
        <footer className="border-t border-(--pdr-line) bg-(--pdr-warm)">
          <div className="mx-auto grid max-w-[1312px] gap-10 px-5 py-16 md:grid-cols-12 md:px-8">
            <div className="flex flex-col gap-6 md:col-span-5">
              <PreviewSeal size={72} />
              <p className="pdr-serif text-4xl leading-none md:text-5xl">
                Raíces venezolanas,
                <br />
                <i className="text-(--pdr-gold)">alma chilena.</i>
              </p>
            </div>
            <nav aria-label="Pie" className="flex flex-col gap-2 text-sm md:col-span-2 md:col-start-7">
              <span className="pdr-eyebrow mb-2 text-(--pdr-sand)">Tienda</span>
              <Link href="/preview/tienda" className="pdr-link self-start">Todo</Link>
              <Link href="/preview/tienda/panes" className="pdr-link self-start">Panes</Link>
              <Link href="/preview/tienda/pasteleria" className="pdr-link self-start">Pastelería</Link>
              <Link href="/preview/tienda/dulces" className="pdr-link self-start">Dulces</Link>
              <Link href="/preview/tienda/salados" className="pdr-link self-start">Salados</Link>
              <Link href="/preview/tienda/navidad" className="pdr-link self-start">Navidad</Link>
            </nav>
            {stores.map((s) => (
              <div key={s.id} className="flex flex-col gap-1 text-sm md:col-span-2">
                <span className="pdr-eyebrow mb-2 text-(--pdr-sand)">{s.name}</span>
                <span className="text-(--pdr-sand)">{s.note}</span>
                <span className="pdr-sim mt-1 self-start">marcador</span>
              </div>
            ))}
          </div>
          <div className="mx-auto max-w-[1312px] border-t border-(--pdr-line) px-5 py-5 text-[11px] text-(--pdr-sand) md:px-8">
            Mockup de diseño · no procesa pedidos ni pagos.
          </div>
        </footer>
        <PreviewCartDrawer />
        <MobileCartBar />
        <PreviewCookieDemo />
      </PreviewCartProvider>
    </div>
  );
}
