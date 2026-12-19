// Logo de Pan de Rey para /preview.
// Soporta "clean" (sin círculo, usando el logo limpio) y "seal" (disco negro con aro dorado).
export function PreviewSeal({
  size = 56,
  variant = "seal",
  className = "",
}: {
  size?: number;
  variant?: "seal" | "clean";
  className?: string;
}) {
  if (variant === "clean") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/preview/logo-clean.png"
        alt="Pan de Rey"
        width={size}
        height={size}
        className={`shrink-0 object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.65)] ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className={`pdr-ring relative inline-flex shrink-0 items-center justify-center bg-[#0b0b0b] ${className}`}
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt="Pan de Rey"
        width={size * 0.66}
        height={size * 0.66}
        className="object-contain"
        style={{ width: size * 0.66, height: size * 0.66 }}
      />
    </span>
  );
}
