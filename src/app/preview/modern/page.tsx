import Image from "next/image";
import Link from "next/link";
import { CampaignPicker } from "@/components/preview/CampaignPicker";
import { HeroStream } from "@/components/preview/variants/modern/ModernParts";
import { SharedProductCard } from "@/components/preview/variants/VariantKit";
import { M } from "@/components/preview/variants/paths";
import { categories, formatPrice, productBySlug, products } from "@/lib/preview/demo-data";

const SPECIALTIES = [
  {
    origin: "Raíces venezolanas",
    name: "Pan de Jamón",
    desc: "El pan de las fiestas en Caracas, horneado en temporada — masa suave enrollada con jamón, pasas y aceitunas.",
    href: `${M}/producto/pan-de-jamon`,
    image: "/preview/jamon.jpg",
  },
  {
    origin: "Raíces venezolanas",
    name: "Cachitos",
    desc: "La merienda de toda infancia venezolana: masa dorada rellena de jamón, recién salida del horno.",
    href: `${M}/tienda/salados`,
    image: "/preview/empanada.jpg",
  },
  {
    origin: "Alma chilena",
    name: "Marraqueta Pan de Rey",
    desc: "Crocante por fuera, tibia por dentro — horneada como manda la tradición chilena, el pan de cada mesa.",
    href: `${M}/producto/marraqueta`,
    image: "/preview/hero.jpg",
  },
];

export default function ModernHome() {
  const jamon = productBySlug("pan-de-jamon")!;
  const featured = products.filter((p) => !p.campaign).slice(0, 8);

  return (
    <>
      <HeroStream />

      {/* Categorías con fotografía cálida y jerarquía limpia */}
      <section className="pv-wrap pt-12 md:pt-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="pvm-h2 text-(--ink)">Elige por antojo</h2>
          <Link href={`${M}/tienda`} className="pdr-link text-[14px] text-(--accent)">Toda la tienda →</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 md:gap-4">
          {categories.map((c) => (
            <Link key={c.slug} href={`${M}/tienda/${c.slug}`} className="group relative block aspect-[4/3] overflow-hidden rounded-2xl border border-(--line) bg-(--paper-2) transition-colors hover:border-(--accent)">
              <Image src={c.image} alt="" fill sizes="(max-width: 768px) 46vw, 240px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
              <span className="pvm-shade absolute inset-0" />
              <span className="absolute inset-x-0 bottom-0 p-3.5">
                <span className={`block text-[15.5px] font-semibold tracking-[-0.01em] ${c.slug === "navidad" ? "text-(--accent)" : "text-(--ink)"}`}>{c.name}</span>
                <span className="block truncate text-[12px] text-(--mute)">{c.blurb}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Nuestra historia: intro de marca Pan de Rey */}
      <section id="historia" className="pv-wrap scroll-mt-24 pt-14 md:pt-20">
        <div className="grid items-center gap-8 rounded-2xl border border-(--line) bg-(--paper-2) p-6 md:grid-cols-12 md:gap-10 md:p-10">
          <div className="space-y-4 md:col-span-7">
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-(--accent)">Nuestra historia</p>
            <h2 className="pvm-h2 text-(--ink)">Hecho a mano, todos los días</h2>
            <p className="leading-relaxed text-(--ivory)/90">
              En Pan de Rey - San Diego amasamos, horneamos y decoramos cada producto en nuestro propio obrador — sin atajos industriales. Empezamos con pan del día para el barrio y fuimos sumando pastelería y café a medida que nuestros vecinos nos lo pedían.
            </p>
            <p className="leading-relaxed text-(--mute)">
              El mismo cariño con el que se amasa un pan de casa, todos los días, para que cada visita se sienta como llegar a la mesa familiar.
            </p>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-(--accent-aged)/40 md:col-span-5">
            <Image src="/preview/obrador.jpg" alt="Manos amasando en el obrador de Pan de Rey (foto IA provisional)" fill sizes="(max-width: 768px) 100vw, 480px" className="object-cover" />
            <span className="pdr-ai">Foto IA provisional</span>
          </div>
        </div>
      </section>

      {/* Catálogo con grilla 2/3/4 1:1 unificada */}
      <section className="pv-wrap pt-14 md:pt-20">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <h2 className="pvm-h2 text-(--ink)">Hoy en la vitrina</h2>
            <p className="mt-1 text-[13.5px] text-(--mute)">Horneado del día listo para retirar en sucursal.</p>
          </div>
          <Link href={`${M}/tienda`} className="pdr-link text-[14px] text-(--accent)">Ver todo →</Link>
        </div>
        <div className="pv-grid">
          {featured.map((p, i) => (
            <SharedProductCard key={p.slug} p={p} base={M} flavor="modern" priority={i < 4} />
          ))}
        </div>
      </section>

      {/* Especialidades: Dos hornos, una misma casa */}
      <section id="especialidades" className="pv-wrap scroll-mt-24 pt-14 md:pt-20">
        <div className="mb-7 max-w-[66ch]">
          <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-(--accent)">Especialidades</p>
          <h2 className="pvm-h2 mt-2 text-(--ink)">Dos hornos, una misma casa</h2>
          <p className="mt-2 leading-relaxed text-(--mute)">
            Traemos las recetas con las que crecimos en Venezuela y las horneamos con el mismo respeto por la tradición panadera que encontramos en Chile — dos culturas del pan, en la misma vitrina.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3 md:gap-5">
          {SPECIALTIES.map((s) => (
            <article key={s.name} className="group flex flex-col overflow-hidden rounded-2xl border border-(--line) bg-(--paper-2) transition-colors hover:border-(--accent)/65">
              <div className="relative aspect-[16/10] overflow-hidden bg-(--paper)">
                <Image src={s.image} alt={`${s.name} (foto IA provisional)`} fill sizes="(max-width: 768px) 100vw, 440px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                <span className="pdr-ai">Foto IA provisional</span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-(--accent)">{s.origin}</p>
                <h3 className="mt-1.5 text-[1.125rem] font-semibold text-(--ink)">{s.name}</h3>
                <p className="mt-2 flex-1 text-[14px] leading-relaxed text-(--mute)">{s.desc}</p>
                <Link href={s.href} className="mt-4 inline-flex items-center gap-1.5 self-start text-[13.5px] font-medium text-(--accent) hover:underline">
                  Ver en la tienda →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Pan de Jamón: fotografía cinematográfica + calendario por semanas */}
      <section id="navidad" className="relative mt-16 overflow-hidden border-y border-(--line) md:mt-20">
        <div className="absolute inset-0">
          <Image src={jamon.image} alt="" fill sizes="100vw" className="object-cover opacity-45" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(11_11_11/0.95)_0%,rgb(11_11_11/0.78)_55%,rgb(11_11_11/0.94)_100%)]" />
        </div>
        <div className="pv-wrap relative grid gap-8 py-14 md:grid-cols-12 md:py-20">
          <div className="flex flex-col justify-center gap-5 md:col-span-5">
            <p className="inline-flex items-center gap-2 text-[12.5px] font-semibold uppercase tracking-wider text-(--accent)">
              <span className="h-1.5 w-1.5 rounded-full bg-(--accent)" /> Navidad 2026 · por encargo
            </p>
            <h2 className="pvm-display text-(--ink)">Pan de Jamón para tu mesa de diciembre.</h2>
            <p className="max-w-[44ch] leading-relaxed text-(--mute)">{jamon.description}</p>
            <div className="flex flex-wrap gap-2 text-[13px]">
              {[formatPrice(jamon.price), "Encargos hasta el 15 dic", "Retiros 20–24 y 28–31 dic"].map((t) => (
                <span key={t} className="pvm-panel pdr-num rounded-full px-3.5 py-1.5 text-(--ivory)">{t}</span>
              ))}
            </div>
          </div>
          <div className="pvm-panel min-w-0 rounded-2xl p-5 md:col-span-7 md:p-7">
            <CampaignPicker withVariants />
          </div>
        </div>
      </section>

      {/* Visítanos o escríbenos + redes sociales */}
      <section id="visitanos" className="pv-wrap scroll-mt-24 pt-14 md:pt-16">
        <div className="grid gap-6 rounded-2xl border border-(--line) bg-(--paper-2) p-6 md:grid-cols-12 md:items-center md:p-8">
          <div className="space-y-2 md:col-span-7">
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-(--accent)">Visítanos o escríbenos</p>
            <h2 className="pvm-h2 text-(--ink)">Pan de Rey · San Diego 699</h2>
            <p className="text-[14.5px] text-(--mute)">
              Santiago, Región Metropolitana · Retiro en tienda sin costo. Síguenos en Instagram y Facebook para ver hornadas del día y avisos de campaña.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 md:col-span-5 md:justify-end">
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-(--accent-aged)/60 bg-(--paper) px-5 text-[13.5px] font-medium text-(--ivory) transition-colors hover:border-(--accent) hover:text-(--accent)">
              Instagram
            </a>
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-(--accent-aged)/60 bg-(--paper) px-5 text-[13.5px] font-medium text-(--ivory) transition-colors hover:border-(--accent) hover:text-(--accent)">
              Facebook
            </a>
            <Link href={`${M}/seguimiento`} className="pdr-btn pdr-cta min-h-11">
              Seguir mi pedido →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
