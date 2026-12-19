import type { Metadata } from "next";
import Link from "next/link";
import { PreviewSeal } from "@/components/preview/PreviewSeal";
import { ModernHeader } from "@/components/preview/variants/modern/ModernHeader";
import { M } from "@/components/preview/variants/paths";
import { ScrollProgress, VariantDrawer } from "@/components/preview/variants/VariantKit";
import "../variants.css";

export const metadata: Metadata = { title: "Pan de Rey · B · Modern Bakery (mockup)" };

function InstagramIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden className={className}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17" cy="7" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden className={className}>
      <path d="M14 8.5h2.5V5H14c-2 0-3.5 1.5-3.5 3.5V11H8v3.5h2.5V21H14v-6.5h2.3l.7-3.5h-3V9c0-.4.3-.5.5-.5Z" />
    </svg>
  );
}

export default function ModernLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pv-modern flex min-h-full flex-col">
      <ScrollProgress />
      <ModernHeader />
      <div className="flex-1">{children}</div>

      <footer className="mt-14 border-t border-(--line) bg-[#080807]">
        <div className="pv-wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-4">
            <PreviewSeal size={68} variant="clean" />
            <p className="max-w-[26ch] text-[14px] leading-relaxed text-(--mute)">
              Panadería, pastelería y cafetería artesanal — horneado todos los días.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram de Pan de Rey"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-(--line) text-(--ivory) transition-colors hover:border-(--accent) hover:text-(--accent)"
              >
                <InstagramIcon />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook de Pan de Rey"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-(--line) text-(--ivory) transition-colors hover:border-(--accent) hover:text-(--accent)"
              >
                <FacebookIcon />
              </a>
            </div>
          </div>

          <nav aria-label="Navegar" className="flex flex-col gap-2.5 text-[14px]">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-(--accent)">Navegar</p>
            <Link href={`${M}/tienda`} className="self-start text-(--ivory) transition-colors hover:text-(--accent)">Tienda</Link>
            <Link href={`${M}/seguimiento`} className="self-start text-(--ivory) transition-colors hover:text-(--accent)">Seguir mi pedido</Link>
            <Link href={`${M}/cuenta`} className="self-start text-(--ivory) transition-colors hover:text-(--accent)">Mi cuenta</Link>
            <Link href="/terminos" className="self-start text-(--ivory) transition-colors hover:text-(--accent)">Términos y condiciones</Link>
          </nav>

          <div className="flex flex-col gap-2.5 text-[14px]">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-(--accent)">Contacto</p>
            <p className="text-(--ivory)">San Diego 699, 7760020 Santiago, Región Metropolitana</p>
            <p className="text-[13px] text-(--mute)">Lunes a sábado · 08:30 a 20:00 h</p>
            <p className="text-[13px] text-(--mute)">Retiro en tienda sin costo</p>
          </div>

          <div className="flex flex-col items-start gap-3 text-[14px]">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-(--accent)">¿Ya pediste?</p>
            <p className="leading-relaxed text-(--mute)">
              Consulta el estado de tu pedido con el código y el email de la compra.
            </p>
            <Link
              href={`${M}/seguimiento`}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-(--accent-aged)/60 bg-(--paper-2) px-4 text-[13.5px] font-medium text-(--ink) transition-colors hover:border-(--accent) hover:text-(--accent)"
            >
              Ir a seguimiento →
            </Link>
          </div>
        </div>

        <div className="pv-wrap flex flex-wrap items-center justify-between gap-3 border-t border-(--line) py-5 text-[12.5px] text-(--mute)">
          <span>© 2026 Pan de Rey - San Diego. Todos los derechos reservados.</span>
          <span>Mockup de diseño · Modern Bakery Experience</span>
        </div>
      </footer>
      <VariantDrawer base={M} shape="float" titleClass="text-[1.25rem] font-semibold tracking-[-0.02em]" />
    </div>
  );
}
