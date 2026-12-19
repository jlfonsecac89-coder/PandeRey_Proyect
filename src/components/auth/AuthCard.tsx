import Link from "next/link";
import { Logo } from "@/components/storefront/Logo";

export function AuthCard({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="relative flex min-h-screen flex-1 items-center justify-center overflow-hidden bg-[#0B0B0B] px-6 py-14 text-white">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(55% 45% at 50% 0%, rgba(212, 175, 55, 0.16), transparent 70%)",
        }}
      />
      <div className="relative w-full max-w-md">
        <Link href="/" className="mb-5 flex justify-center">
          <Logo iconClassName="h-24 w-24" />
        </Link>
        {eyebrow && (
          <p className="mb-1.5 text-center text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
            {eyebrow}
          </p>
        )}
        <h1 className="mb-1 text-center font-display text-3xl font-medium text-white">{title}</h1>
        {subtitle && (
          <p className="mb-6 text-center text-sm text-[#B2A996]">{subtitle}</p>
        )}
        <div className="mt-6 rounded-2xl border border-[#2E2820] bg-[#141412] p-6 shadow-2xl sm:p-8">
          {children}
        </div>
        <p className="mt-5 text-center text-xs text-[#B2A996]">
          <Link href="/" className="hover:text-[#D4AF37]">
            ← Volver a Pan de Rey
          </Link>
        </p>
      </div>
    </main>
  );
}

export function FormMessage({ error, success }: { error?: string; success?: string }) {
  if (!error && !success) return null;
  return (
    <p
      role="status"
      className={`mb-4 rounded-md px-3 py-2 text-sm ${
        error
          ? "bg-burgundy/10 text-burgundy-hover border border-burgundy/25"
          : "bg-gold/10 text-gold-hover border border-gold/20"
      }`}
    >
      {error ?? success}
    </p>
  );
}
