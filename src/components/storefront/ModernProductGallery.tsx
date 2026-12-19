"use client";

import { useState } from "react";
import { DepartmentIcon } from "@/components/storefront/DepartmentIcon";

const SINGLE_VIEWS = [
  { label: "Vista completa", cls: "" },
  { label: "Detalle", cls: "scale-[1.7] origin-[35%_45%]" },
  { label: "Textura", cls: "scale-[2.2] origin-[65%_60%]" },
];

export function ModernProductGallery({
  images,
  publicBaseUrl,
  name,
  soldOut,
}: {
  images: string[];
  publicBaseUrl: string;
  name: string;
  soldOut?: boolean;
}) {
  const [idx, setIdx] = useState(0);

  if (images.length === 0) {
    return (
      <div className="md:sticky md:top-24">
        <div
          className="flex aspect-square items-center justify-center rounded-2xl border border-[#2E2820] bg-[#141412] text-[#D4AF37]/40"
          style={{
            background:
              "radial-gradient(circle at 50% 40%, color-mix(in srgb, #D4AF37 14%, transparent), transparent 70%)",
          }}
        >
          <DepartmentIcon name={name} className="h-20 w-20" />
        </div>
      </div>
    );
  }

  const hasMultiple = images.length > 1;
  const slides = hasMultiple
    ? images.map((path, i) => ({ label: `Foto ${i + 1}`, src: `${publicBaseUrl}/${path}`, cls: "" }))
    : SINGLE_VIEWS.map((v) => ({ label: v.label, src: `${publicBaseUrl}/${images[0]}`, cls: v.cls }));

  return (
    <div className="flex flex-col gap-3 md:sticky md:top-24">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-[#2E2820] bg-[#141412]">
        {slides.map((s, k) => (
          <div
            key={s.label + k}
            aria-hidden={k !== idx}
            className={`absolute inset-0 transition-opacity duration-500 ${k === idx ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={s.src}
              alt={k === 0 ? name : ""}
              className={`h-full w-full object-cover ${s.cls} ${soldOut ? "grayscale brightness-75" : ""}`}
            />
          </div>
        ))}
        {soldOut && (
          <span className="absolute left-3 top-3 rounded-full border border-[#A3835B]/50 bg-[#0B0B0B]/90 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#F5F1E6]">
            No disponible
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {slides.map((s, k) => (
          <button
            key={s.label + k}
            type="button"
            onClick={() => setIdx(k)}
            aria-pressed={k === idx}
            className={`group relative aspect-square overflow-hidden rounded-xl border transition-all ${
              k === idx
                ? "border-[#D4AF37] ring-1 ring-[#D4AF37]"
                : "border-[#2E2820] opacity-70 hover:border-[#D4AF37]/50 hover:opacity-100"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.src} alt={s.label} className={`h-full w-full object-cover ${s.cls}`} />
            <span className="absolute inset-x-1 bottom-1 rounded-full bg-[#0B0B0B]/80 px-2 py-0.5 text-[10px] font-medium text-[#F5F1E6]">
              {s.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
