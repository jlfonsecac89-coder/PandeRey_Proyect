// Sello del mockup: el logo original (public/logo.png) sin modificar, dentro
// de un círculo negro con aro de luz dorada, como el letrero real del local.
// No altera Seal.tsx ni el archivo del logo.
export function PreviewSeal({ size = 56, glow = false, className = "" }: { size?: number; glow?: boolean; className?: string }) {
  return (
    <span
      className={`pdr-ring relative inline-flex shrink-0 items-center justify-center bg-(--pdr-black) ${className}`}
      style={{ width: size, height: size }}
    >
      {glow && <span aria-hidden className="pdr-glow pdr-ring pointer-events-none absolute -inset-1.5" />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Pan de Rey" width={size * 0.66} height={size * 0.66} className="object-contain" style={{ width: size * 0.66, height: size * 0.66 }} />
    </span>
  );
}
