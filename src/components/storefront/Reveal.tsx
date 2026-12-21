"use client";

import type { ReactNode } from "react";
import { useScrollReveal } from "@/lib/hooks/useScrollReveal";

// Wrapper cliente para envolver secciones de una página server-rendered
// (Landing, Tienda) con el reveal-on-scroll — la página en sí sigue siendo
// un Server Component, solo esta cáscara necesita el hook.
export function Reveal({
  children,
  className,
  delayMs = 0,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const { ref, visible } = useScrollReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`transition-all duration-700 ease-out motion-reduce:transition-none motion-reduce:transform-none ${
        visible ? "translate-y-0 scale-100 opacity-100" : "translate-y-8 scale-[0.98] opacity-0"
      } ${className ?? ""}`}
    >
      {children}
    </div>
  );
}
