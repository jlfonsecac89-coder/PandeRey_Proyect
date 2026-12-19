import Link from "next/link";
import type { PreviewCategory } from "@/lib/preview/demo-data";
import { Shot } from "./Shot";

// Tira de categorías: láminas pequeñas con nombre y cantidad. En escritorio,
// cinco columnas; en móvil, un riel que se desliza con el pulgar.
export function CategoryIndex({ items }: { items: (PreviewCategory & { count: number })[] }) {
  return (
    <ul className="pdr-rail -mx-5 flex gap-3 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-5 md:gap-6 md:overflow-visible md:px-0">
      {items.map((c) => (
        <li key={c.slug} className="w-[38vw] shrink-0 md:w-auto">
          <Link href={`/preview/tienda/${c.slug}`} className="group flex flex-col gap-3">
            <Shot src={c.image} alt="" kind={c.slug === "navidad" ? "season" : "category"} sizes="(max-width: 768px) 38vw, 18vw" badge={false} className="aspect-square w-full" />
            <span className="flex items-baseline justify-between gap-2">
              <span className="pdr-serif text-[1.25rem] leading-none transition-colors group-hover:text-(--accent)">{c.name}</span>
              <span className="pdr-num text-[13px] text-(--mute)">{c.count}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
