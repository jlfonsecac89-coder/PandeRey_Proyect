"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { M } from "../paths";
import { ArrowIcon, ChevronIcon } from "../VariantKit";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const SLIDES = [
  { src: "/preview/hero.jpg", label: "Pan del obrador", href: `${M}/tienda/panes` },
  { src: "/preview/jamon.jpg", label: "Pan de Jamón · Navidad", href: `${M}/producto/pan-de-jamon` },
  { src: "/preview/hojarasca.jpg", label: "Torta de hojarasca", href: `${M}/producto/torta-hojarasca` },
  { src: "/preview/empanada.jpg", label: "Empanada de pino", href: `${M}/producto/empanada-de-pino` },
];

export function HeroStream() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || reduced()) return;
    const t = window.setTimeout(() => setI((n) => (n + 1) % SLIDES.length), 6000);
    return () => window.clearTimeout(t);
  }, [i, paused]);

  return (
    <section
      aria-label="Portada"
      className="relative -mt-[88px] h-[min(74svh,640px)] min-h-[500px] overflow-hidden border-b border-(--line) sm:-mt-[106px] lg:-mt-[134px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {SLIDES.map((s, k) => (
        <div key={s.src} data-on={k === i} aria-hidden={k !== i} className={`pvm-slide absolute inset-0 ${k === i ? "opacity-100" : "opacity-0"}`}>
          <Image src={s.src} alt="" fill priority={k === 0} sizes="100vw" className="object-cover" />
        </div>
      ))}
      <div className="pvm-shade absolute inset-0" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(11_11_11/0.82)_0%,rgb(11_11_11/0.35)_55%,transparent_100%)]" />
      <span className="pdr-ai top-[88px]! right-5! md:right-8!">Foto IA provisional</span>

      <div className="pv-wrap absolute inset-x-0 bottom-0 flex flex-col gap-6 pb-7 md:flex-row md:items-end md:justify-between md:pb-10">
        <div className="max-w-[580px]">
          <p className="mb-3 inline-flex items-center gap-2 text-[12.5px] font-semibold uppercase tracking-wider text-(--accent)" aria-live="polite">
            <span className="h-1.5 w-1.5 rounded-full bg-(--accent)" /> {SLIDES[i].label}
          </p>
          <h1 className="pvm-display text-(--ink)">
            Pan del día y Pan de Jamón <span className="text-(--accent)">por encargo.</span>
          </h1>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`${M}/tienda`} className="pdr-btn pdr-cta min-h-11">
              Explorar la tienda <ArrowIcon className="pdr-arrow h-4 w-4" />
            </Link>
            <Link href={SLIDES[i].href} className="pdr-btn pvm-panel min-h-11 text-(--ivory) hover:border-(--accent)">
              Ver {SLIDES[i].label.split(" · ")[0].toLowerCase()}
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-2" role="group" aria-label="Elegir toma">
          <button
            type="button"
            onClick={() => setI((n) => (n - 1 + SLIDES.length) % SLIDES.length)}
            aria-label="Toma anterior"
            className="pvm-panel hidden h-10 w-10 rotate-180 items-center justify-center rounded-full text-(--ink) transition-colors hover:border-(--accent) md:inline-flex"
          >
            <ChevronIcon />
          </button>
          {SLIDES.map((s, k) => (
            <button
              key={s.src}
              type="button"
              onClick={() => setI(k)}
              aria-label={s.label}
              aria-pressed={k === i}
              className={`group relative h-14 w-[21%] overflow-hidden rounded-xl border transition-[opacity,border-color] duration-300 md:h-16 md:w-24 ${k === i ? "border-(--accent) opacity-100" : "border-white/15 opacity-60 hover:opacity-95"}`}
            >
              <Image src={s.src} alt="" fill sizes="96px" className="object-cover" />
              <span className="absolute inset-x-1.5 bottom-1.5 h-0.5 overflow-hidden rounded-full bg-black/50">
                {k === i && <span key={`${i}-${paused}`} className={`block h-full bg-(--accent) ${paused ? "" : "pvm-progress"}`} />}
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setI((n) => (n + 1) % SLIDES.length)}
            aria-label="Siguiente toma"
            className="pvm-panel hidden h-10 w-10 items-center justify-center rounded-full text-(--ink) transition-colors hover:border-(--accent) md:inline-flex"
          >
            <ChevronIcon />
          </button>
        </div>
      </div>
    </section>
  );
}

const VIEWS = [
  { label: "Vista completa", cls: "" },
  { label: "Detalle", cls: "scale-[1.7] origin-[35%_45%]" },
  { label: "Textura", cls: "scale-[2.3] origin-[65%_60%]" },
];

export function ModernGallery({ src, images, name, sold }: { src: string; images?: string[]; name: string; sold?: boolean }) {
  const [v, setV] = useState(0);
  const hasMultiple = Boolean(images && images.length > 1);
  const slides = hasMultiple
    ? images!.map((imgSrc, idx) => ({ label: `Foto ${idx + 1}`, img: imgSrc, cls: "" }))
    : VIEWS.map((x) => ({ label: x.label, img: src, cls: x.cls }));

  return (
    <div className="flex flex-col gap-3 md:sticky md:top-[84px]">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-(--line) bg-(--paper-2)">
        {slides.map((x, k) => (
          <div key={x.label + k} aria-hidden={k !== v} className={`absolute inset-0 transition-opacity duration-500 ${k === v ? "opacity-100" : "opacity-0"}`}>
            <Image src={x.img} alt={k === 0 ? `${name} (foto IA provisional)` : ""} fill priority={k === 0} sizes="(max-width: 768px) 100vw, 640px"
              className={`object-cover ${x.cls} ${sold ? "grayscale brightness-75" : ""}`} />
          </div>
        ))}
        <span className="pdr-ai">{hasMultiple ? `${v + 1} / ${slides.length} · Foto IA` : "Foto IA provisional"}</span>
      </div>
      <div className="grid grid-cols-3 gap-3" role="group" aria-label="Galería de fotos">
        {slides.map((x, k) => (
          <button key={x.label + k} type="button" onClick={() => setV(k)} aria-pressed={k === v}
            className={`group text-left transition-opacity ${k === v ? "opacity-100" : "opacity-60 hover:opacity-100"}`}>
            <span className={`relative block aspect-[4/3] overflow-hidden rounded-xl ring-1 ${k === v ? "ring-(--accent)" : "ring-(--line)"}`}>
              <Image src={x.img} alt="" fill sizes="200px" className={`object-cover ${x.cls}`} />
            </span>
            <span className="mt-1.5 block text-[12px] text-(--mute)">{x.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
