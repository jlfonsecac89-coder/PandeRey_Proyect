"use client";

import { usePathname } from "next/navigation";

// Las tres direcciones comparativas (/preview/editorial, /modern, /curated)
// traen su propia cabecera, pie y panel de pedido. Este filtro solo oculta los
// del preview base en esas rutas; en el resto del preview no cambia nada.
const VARIANTS = ["/preview/editorial", "/preview/modern", "/preview/curated", "/preview/admin"];

export function BaseOnly({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return VARIANTS.some((v) => path === v || path.startsWith(v + "/")) ? null : <>{children}</>;
}
