"use client";

import { usePathname } from "next/navigation";
import { CookieConsentBanner } from "./CookieConsentBanner";

// El mockup /preview no monta el banner real (ni puede ejecutar su Server
// Action): usa su propio banner de demostración. En cualquier otra ruta se
// renderiza exactamente el mismo <CookieConsentBanner /> de siempre.
export function isPreviewPath(path: string | null) {
  return path === "/preview" || !!path?.startsWith("/preview/");
}

export function CookieConsentGate() {
  const path = usePathname();
  if (isPreviewPath(path)) return null;
  return <CookieConsentBanner />;
}
