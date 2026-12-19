import Image from "next/image";

// Foto del mockup como lámina sobre el pliego, con su tratamiento (producto /
// categoría / temporada / hero) y el sello visible de "foto IA provisional".
// Ninguna foto se presenta como real.
export function Shot({
  src,
  alt,
  kind = "product",
  sizes,
  priority,
  sold,
  className = "",
  badge = true,
}: {
  src: string;
  alt: string;
  kind?: "product" | "category" | "season" | "hero";
  sizes: string;
  priority?: boolean;
  sold?: boolean;
  className?: string;
  badge?: boolean;
}) {
  return (
    <div className={`pdr-shot pdr-shot--${kind} ${sold ? "pdr-shot--sold" : ""} ${className}`}>
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      {badge && <span className="pdr-ai">Foto IA provisional</span>}
    </div>
  );
}
