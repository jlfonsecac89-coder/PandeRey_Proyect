"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight, ChevronRight } from "lucide-react";

const SLIDES = [
  { src: "/preview/hero.jpg", label: "Pan del obrador", href: "/tienda" },
  { src: "/preview/jamon.jpg", label: "Pan de Jamón · Navidad", href: "/tienda?filtro=navidad" },
  { src: "/preview/hojarasca.jpg", label: "Pastelería artesanal", href: "/tienda?categoria=pasteleria" },
  { src: "/preview/empanada.jpg", label: "Salados recién horneados", href: "/tienda?categoria=salados" },
];

export function ModernHeroCarousel() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], [0, reduceMotion ? 0 : 110]);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.04, reduceMotion ? 1.04 : 1.13]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, reduceMotion ? 0 : -28]);

  useEffect(() => {
    if (paused) return;
    const t = window.setTimeout(() => setI((n) => (n + 1) % SLIDES.length), 6000);
    return () => window.clearTimeout(t);
  }, [i, paused]);

  return (
    <section
      ref={sectionRef}
      aria-label="Portada Pan de Rey"
      className="relative -mt-[88px] h-[min(74svh,640px)] min-h-[480px] overflow-hidden border-b border-[#2E2820] sm:-mt-[106px] lg:-mt-[130px] 2xl:h-[min(74svh,760px)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <motion.div style={{ y: bgY, scale: bgScale }} className="pointer-events-none absolute inset-0 will-change-transform">
        {SLIDES.map((s, k) => (
          <div key={s.src} aria-hidden={k !== i} className={`absolute inset-0 transition-opacity duration-700 ${k === i ? "opacity-100" : "opacity-0"}`}>
            <Image src={s.src} alt={s.label} fill priority={k === 0} sizes="100vw" className="object-cover" />
          </div>
        ))}
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/35 to-transparent" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(11_11_11/0.85)_0%,rgb(11_11_11/0.35)_55%,transparent_100%)]" />

      <div className="mx-auto flex h-full max-w-6xl items-end px-4 pb-8 sm:px-6 md:pb-12 2xl:max-w-[1440px]">
        <motion.div
          style={{ y: contentY }}
          className="relative z-10 flex w-full flex-col gap-6 will-change-transform md:flex-row md:items-end md:justify-between"
        >
          <div className="max-w-[580px]">
            <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D4AF37]" /> {SLIDES[i].label}
            </p>
            <h1 className="font-display text-4xl font-medium tracking-tight text-white sm:text-5xl md:text-6xl">
              Pan del día y Pan de Jamón <span className="text-[#D4AF37]">por encargo.</span>
            </h1>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/tienda" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-2.5 text-sm font-semibold text-[#0B0B0B] transition hover:bg-[#E2C15A]">
                Explorar la tienda <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href={SLIDES[i].href} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#2E2820] bg-[#141412]/80 px-5 py-2.5 text-sm font-medium text-[#F5F1E6] backdrop-blur hover:border-[#D4AF37]">
                Ver {SLIDES[i].label.split(" · ")[0].toLowerCase()}
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {SLIDES.map((s, k) => (
              <button
                key={s.src}
                type="button"
                onClick={() => setI(k)}
                aria-label={s.label}
                aria-pressed={k === i}
                className={`relative h-12 w-14 overflow-hidden rounded-xl border transition sm:h-14 sm:w-16 md:h-16 md:w-24 ${
                  k === i ? "border-[#D4AF37] opacity-100" : "border-white/15 opacity-60 hover:opacity-95"
                }`}
              >
                <Image src={s.src} alt="" fill sizes="96px" className="object-cover" />
              </button>
            ))}
            <button
              type="button"
              onClick={() => setI((n) => (n + 1) % SLIDES.length)}
              aria-label="Siguiente imagen"
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-[#2E2820] bg-[#141412]/80 text-white hover:border-[#D4AF37] md:inline-flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
