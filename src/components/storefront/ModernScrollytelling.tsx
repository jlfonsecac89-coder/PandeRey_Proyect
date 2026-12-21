"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";

const CHAPTERS = [
  {
    step: "01",
    eyebrow: "Masa y fermentación",
    title: "Tiempo real para lograr corteza y miga",
    desc: "Cada hornada parte con masa reposada y fermentación controlada, respetando los tiempos del pan chileno y la suavidad del pan dulce venezolano.",
    image: "/preview/hero.jpg",
  },
  {
    step: "02",
    eyebrow: "Horneado del día",
    title: "Sale tibio del horno, sin congelados",
    desc: "Horneamos por tandas diarias en San Diego para que tu marraqueta, cachito o Pan de Jamón llegue recién hecho a tu mesa.",
    image: "/preview/jamon.jpg",
  },
  {
    step: "03",
    eyebrow: "Retiro programado",
    title: "Tu pedido listo en el bloque que elijas",
    desc: "Pide online con código de retiro en tienda o reserva con anticipación en campañas especiales, sin filas ni esperas.",
    image: "/preview/hojarasca.jpg",
  },
];

export function ModernScrollytelling() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start center", "end center"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const idx = latest < 0.34 ? 0 : latest < 0.68 ? 1 : 2;
    setActiveIdx(idx);
  });

  const imageScale = useTransform(scrollYProgress, [0, 0.5, 1], reduceMotion ? [1, 1, 1] : [1.02, 1.08, 1.03]);

  return (
    <section ref={containerRef} className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 md:pt-20 2xl:max-w-[1440px]">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
            Nuestro oficio paso a paso
          </p>
          <h2 className="mt-1 font-display text-2xl font-medium text-white md:text-3xl">
            Del obrador a tu mesa
          </h2>
        </div>
        <Link href="/tienda" className="text-sm font-medium text-[#D4AF37] hover:underline">
          Ver horneado de hoy →
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-6">
          {CHAPTERS.map((c, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={c.step}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`w-full rounded-2xl border p-5 text-left transition-all duration-300 ${
                  active
                    ? "border-[#D4AF37] bg-[#141412] shadow-[0_12px_32px_rgba(212,175,55,0.08)]"
                    : "border-[#2E2820] bg-[#141412]/50 opacity-70 hover:opacity-100"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                      active ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] text-[#D4AF37]"
                    }`}
                  >
                    {c.step}
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
                    {c.eyebrow}
                  </span>
                </div>
                <h3 className="mt-2.5 font-display text-xl text-white">{c.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#B2A996]">{c.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="lg:sticky lg:top-24 lg:col-span-6">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-[#2E2820] bg-[#141412]">
            <motion.div style={{ scale: imageScale }} className="relative h-full w-full will-change-transform">
              {CHAPTERS.map((c, idx) => (
                <div
                  key={c.step}
                  aria-hidden={idx !== activeIdx}
                  className={`absolute inset-0 transition-opacity duration-500 ${
                    idx === activeIdx ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <Image src={c.image} alt={c.title} fill sizes="(max-width: 1024px) 100vw, 560px" className="object-cover" />
                </div>
              ))}
            </motion.div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0B]/85 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
                Paso {CHAPTERS[activeIdx].step} · {CHAPTERS[activeIdx].eyebrow}
              </p>
              <p className="mt-1 font-display text-lg text-white">{CHAPTERS[activeIdx].title}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
