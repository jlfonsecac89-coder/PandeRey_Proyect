import React from "react";

export type SemanticTone = "success" | "process" | "warning" | "error" | "gold";

const TONE_MAP: Record<SemanticTone, { cls: string; icon: string }> = {
  success: {
    cls: "border-[#22C55E]/40 bg-[#22C55E]/15 text-[#4ADE80]",
    icon: "✓",
  },
  process: {
    cls: "border-[#60A5FA]/40 bg-[#60A5FA]/15 text-[#93C5FD]",
    icon: "↻",
  },
  warning: {
    cls: "border-[#F59E0B]/45 bg-[#F59E0B]/15 text-[#FBBF24]",
    icon: "!",
  },
  error: {
    cls: "border-[#EF4444]/45 bg-[#EF4444]/15 text-[#F87171]",
    icon: "✕",
  },
  gold: {
    cls: "border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#D4AF37]",
    icon: "★",
  },
};

export function orderStatusTone(status: string): SemanticTone {
  switch (status) {
    case "Entregado":
    case "Listo para retirar":
      return "success";
    case "En preparación":
      return "process";
    case "Pagado":
      return "warning";
    case "Cancelado":
      return "error";
    default:
      return "process";
  }
}

export function AdminStatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: SemanticTone;
}) {
  const cfg = TONE_MAP[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${cfg.cls}`}
    >
      <span aria-hidden="true" className="text-[10px] font-bold leading-none">
        {cfg.icon}
      </span>
      <span>{label}</span>
    </span>
  );
}
