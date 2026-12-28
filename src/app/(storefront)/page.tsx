import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatBusinessHours, type BusinessHours } from "@/lib/stores/schedule";
import { ModernHeroCarousel } from "@/components/storefront/ModernHeroCarousel";
import { ProductGridCard, type ProductGridCardData } from "@/components/storefront/ProductGridCard";
import { ModernReviewsCarousel, type LandingReviewItem } from "@/components/storefront/ModernReviewsCarousel";
import { ModernScrollytelling } from "@/components/storefront/ModernScrollytelling";
import { Reveal } from "@/components/storefront/Reveal";
import { JsonLd } from "@/components/seo/JsonLd";

type ProductImage = { storage_path: string; sort_order: number };
type ProductRow = {
  id: string;
  name: string;
  slug: string;
  price: number;
  is_gluten_free: boolean;
  is_special_event: boolean;
  is_available: boolean;
  images: ProductImage[];
  option_groups: { is_required: boolean }[];
};

function firstImagePath(images: ProductImage[]): string | null {
  if (!images.length) return null;
  return [...images].sort((a, b) => a.sort_order - b.sort_order)[0].storage_path;
}

const SPECIALTIES = [
  {
    origin: "Raíces venezolanas",
    name: "Pan de Jamón",
    desc: "El pan de las fiestas en Caracas, horneado en temporada — masa suave enrollada con jamón, pasas y aceitunas.",
    href: "/tienda?filtro=navidad",
    image: "/preview/jamon.jpg",
  },
  {
    origin: "Raíces venezolanas",
    name: "Cachitos",
    desc: "La merienda de toda infancia venezolana: masa dorada rellena de jamón, recién salida del horno.",
    href: "/tienda",
    image: "/preview/empanada.jpg",
  },
  {
    origin: "Alma chilena",
    name: "Marraqueta Pan de Rey",
    desc: "Crocante por fuera, tibia por dentro — horneada como manda la tradición chilena, el pan de cada mesa.",
    href: "/tienda",
    image: "/preview/hero.jpg",
  },
];

const CATEGORY_PHOTOS = [
  "/preview/hero.jpg",
  "/preview/jamon.jpg",
  "/preview/hojarasca.jpg",
  "/preview/empanada.jpg",
];

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; next?: string }>;
}) {
  const sp = await searchParams;
  if (sp?.code) {
    redirect(
      `/auth/callback?code=${encodeURIComponent(sp.code)}${sp.next ? `&next=${encodeURIComponent(sp.next)}` : ""}`,
    );
  }
  const supabase = await createClient();
  const publicBaseUrl = "/api/media/product-images";

  const [
    { data: bestSellerIds },
    { data: fallbackProducts },
    { data: store },
    { data: departments },
    { data: reviews },
    { data: activeCampaign },
  ] = await Promise.all([
    supabase.rpc("get_best_selling_product_ids", { days: 30, limit_count: 8 }),
    supabase
      .from("products")
      .select("id, name, slug, price, is_gluten_free, is_special_event, is_available, images:product_images(storage_path, sort_order), option_groups:product_option_groups(is_required)")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("stores")
      .select("name, contact_address, contact_phone, contact_email, business_hours")
      .eq("is_active", true)
      .order("name")
      .limit(1)
      .maybeSingle(),
    supabase.from("departments").select("id, name, slug").eq("is_active", true).order("sort_order"),
    supabase
      .from("product_reviews")
      .select(
        "id, rating, comment, product:products(name, slug, category:categories(name)), profile:profiles!product_reviews_user_id_fkey(full_name)",
      )
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("campaigns")
      .select("id, name, orders_open_at, orders_close_at")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle(),
  ]);

  const bestSellerProductIds = (bestSellerIds ?? []).map((r: { product_id: string }) => r.product_id);
  let featuredRows: ProductRow[] = (fallbackProducts ?? []) as ProductRow[];
  if (bestSellerProductIds.length > 0) {
    const { data } = await supabase
      .from("products")
      .select("id, name, slug, price, is_gluten_free, is_special_event, is_available, images:product_images(storage_path, sort_order), option_groups:product_option_groups(is_required)")
      .in("id", bestSellerProductIds)
      .eq("is_active", true);
    if (data && data.length > 0) {
      const byId = new Map((data as ProductRow[]).map((p) => [p.id, p]));
      featuredRows = bestSellerProductIds.map((id: string) => byId.get(id)).filter((p: ProductRow | undefined): p is ProductRow => Boolean(p));
    }
  }

  const featuredCards: ProductGridCardData[] = featuredRows.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: Number(p.price),
    discountedPrice: Number(p.price),
    clearancePct: undefined,
    isGlutenFree: Boolean(p.is_gluten_free),
    isSpecialEvent: Boolean(p.is_special_event),
    isAvailable: Boolean(p.is_available),
    imagePath: firstImagePath(p.images ?? []),
    canQuickAdd: !(p.option_groups ?? []).some((g) => g.is_required),
  }));

  type RawReview = {
    id: string;
    rating: number;
    comment: string | null;
    product:
      | { name: string; slug: string; category: { name: string } | { name: string }[] | null }
      | { name: string; slug: string; category: { name: string } | { name: string }[] | null }[]
      | null;
    profile: { full_name: string } | { full_name: string }[] | null;
  };

  const parsedReviews: LandingReviewItem[] = ((reviews ?? []) as RawReview[])
    .map((r) => {
      const prod = Array.isArray(r.product) ? r.product[0] : r.product;
      const cat = prod?.category ? (Array.isArray(prod.category) ? prod.category[0] : prod.category) : null;
      const prof = Array.isArray(r.profile) ? r.profile[0] : r.profile;
      if (!prod) return null;
      return {
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        productName: prod.name,
        productSlug: prod.slug,
        categoryName: cat?.name ?? null,
        authorName: prof?.full_name ?? null,
      };
    })
    .filter((r): r is LandingReviewItem => r !== null);

  // Máximo 6 reseñas, priorizando 2 por cada una de hasta 3 categorías distintas.
  const curatedReviews: LandingReviewItem[] = [];
  const perCategoryCount = new Map<string, number>();
  const usedIds = new Set<string>();
  for (const r of parsedReviews) {
    if (curatedReviews.length >= 6) break;
    const catKey = r.categoryName ?? "General";
    const count = perCategoryCount.get(catKey) ?? 0;
    if (count < 2 && (perCategoryCount.size < 3 || perCategoryCount.has(catKey))) {
      curatedReviews.push(r);
      perCategoryCount.set(catKey, count + 1);
      usedIds.add(r.id);
    }
  }
  if (curatedReviews.length < 6) {
    for (const r of parsedReviews) {
      if (curatedReviews.length >= 6) break;
      if (!usedIds.has(r.id)) {
        curatedReviews.push(r);
        usedIds.add(r.id);
      }
    }
  }

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://panderey.cl").replace(/\/$/, "");
  const bakerySchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Bakery", "LocalBusiness"],
        "@id": `${siteUrl}/#bakery`,
        name: "Pan de Rey",
        url: siteUrl,
        image: `${siteUrl}/preview/hero.jpg`,
        logo: `${siteUrl}/logo.png`,
        description:
          "Panadería y pastelería artesanal chilena y venezolana en Santiago. Marraqueta crujiente, pan de jamón por encargo, hallullas, cachitos y golfeados.",
        servesCuisine: ["Chilena", "Venezolana", "Panadería Artesanal", "Pastelería"],
        priceRange: "$$",
        address: {
          "@type": "PostalAddress",
          streetAddress: store?.address || "Santiago",
          addressLocality: "Santiago",
          addressCountry: "CL",
        },
        telephone: store?.phone || undefined,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "Pan de Rey",
        inLanguage: "es-CL",
        potentialAction: {
          "@type": "SearchAction",
          target: `${siteUrl}/tienda?buscar={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "¿Cómo comprar Pan de Jamón o pan artesanal en Pan de Rey?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Puedes comprar online en panderey.cl/tienda eligiendo retiro en sucursal (con día y bloque horario) o despacho a domicilio, pagando con Mercado Pago o en local según campaña.",
            },
          },
          {
            "@type": "Question",
            name: "¿Qué especialidades ofrece Pan de Rey?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Combinamos panadería chilena (marraqueta crujiente, hallulla, pan amasado, empanadas) y venezolana (pan de jamón artesanal, cachitos, golfeados, tequeños) junto a pastelería de autor.",
            },
          },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={bakerySchema} />
      <ModernHeroCarousel />

      {/* Departamentos / Categorías desde Supabase */}
      {departments && departments.length > 0 && (
        <Reveal>
          <section className="mx-auto max-w-6xl px-4 sm:px-6 2xl:max-w-[1440px] pt-12 md:pt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="font-display text-2xl font-medium text-white md:text-3xl">Elige por antojo</h2>
            <Link href="/tienda" className="text-sm font-medium text-[#D4AF37] hover:underline">
              Toda la tienda →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4">
            {departments.map((d, idx) => (
              <Link
                key={d.id}
                href={`/tienda?departamento=${d.slug}`}
                className="group relative block aspect-[4/3] overflow-hidden rounded-2xl border border-[#2E2820] bg-[#161616] transition-colors hover:border-[#D4AF37]"
              >
                <Image
                  src={CATEGORY_PHOTOS[idx % CATEGORY_PHOTOS.length]}
                  alt={d.name}
                  fill
                  sizes="(max-width: 768px) 46vw, 260px"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B]/90 via-[#0B0B0B]/35 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 p-3.5">
                  <span className="block text-[15.5px] font-semibold text-white">{d.name}</span>
                  <span className="block text-[12px] text-[#B2A996]">Explorar catálogo</span>
                </span>
              </Link>
            ))}
          </div>
          </section>
        </Reveal>
      )}

      {/* Tres emblemas */}
      <Reveal delayMs={60}>
        <section id="especialidades" className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6 2xl:max-w-[1440px] pt-14 md:pt-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Especialidades de la casa</p>
            <h2 className="mt-1 font-display text-2xl font-medium text-white md:text-3xl">Tres emblemas, dos tradiciones en un mismo horno</h2>
          </div>
          <Link href="/tienda" className="text-sm font-medium text-[#D4AF37] hover:underline">
            Ver carta completa →
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {SPECIALTIES.map((s) => (
            <Link key={s.name} href={s.href} className="group overflow-hidden rounded-2xl border border-[#2E2820] bg-[#141412] transition-colors hover:border-[#D4AF37]">
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image src={s.image} alt={s.name} fill sizes="(max-width: 768px) 92vw, 360px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
              </div>
              <div className="p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">{s.origin}</p>
                <h3 className="mt-1 font-display text-xl text-white">{s.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#B2A996]">{s.desc}</p>
              </div>
            </Link>
          ))}
        </div>
        </section>
      </Reveal>

      {/* Scrollytelling: Del obrador a tu mesa */}
      <ModernScrollytelling />

      {/* Navidad / Campaña activa */}
      <Reveal delayMs={60}>
        <section id="navidad" className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6 2xl:max-w-[1440px] pt-14 md:pt-20">
        <div className="grid overflow-hidden rounded-3xl border border-[#A3835B]/45 bg-[#141412] lg:grid-cols-2">
          <div className="relative min-h-[280px]">
            <Image src="/preview/jamon.jpg" alt="Pan de Jamón Pan de Rey" fill sizes="(max-width: 1024px) 100vw, 560px" className="object-cover" />
          </div>
          <div className="flex flex-col justify-center p-7 md:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              {activeCampaign ? `Campaña activa · ${activeCampaign.name}` : "Temporada · Por encargo"}
            </p>
            <h2 className="mt-2 font-display text-3xl text-white">Pan de Jamón recién horneado para tu mesa</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#B2A996]">
              Reserva con anticipación eligiendo tu día y bloque horario de retiro en sucursal. Cupos diarios limitados para garantizar masa tibia y horneado del día.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/tienda?filtro=navidad" className="rounded-full bg-[#D4AF37] px-6 py-2.5 text-sm font-semibold text-[#0B0B0B] hover:bg-[#E2C15A]">
                Reservar Pan de Jamón →
              </Link>
              <Link href="/seguimiento" className="rounded-full border border-[#2E2820] px-5 py-2.5 text-sm text-[#F5F1E6] hover:border-[#D4AF37]">
                Seguir mi pedido
              </Link>
            </div>
          </div>
        </div>
        </section>
      </Reveal>

      {/* Productos destacados reales de Supabase (con + / - directo al carrito) */}
      {featuredCards.length > 0 && (
        <Reveal delayMs={60}>
          <section className="mx-auto max-w-6xl px-4 sm:px-6 2xl:max-w-[1440px] pt-14 md:pt-20">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Catálogo en vivo</p>
              <h2 className="mt-1 font-display text-2xl font-medium text-white md:text-3xl">Lo más pedido del obrador</h2>
            </div>
            <Link href="/tienda" className="text-sm font-medium text-[#D4AF37] hover:underline">
              Ir a la tienda →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {featuredCards.map((product) => (
              <ProductGridCard key={product.id} product={product} publicBaseUrl={publicBaseUrl} />
            ))}
          </div>
          </section>
        </Reveal>
      )}

      {/* 1. Reseñas aprobadas en carrusel (máx. 6, hasta 3 categorías) */}
      <Reveal delayMs={60}>
        <ModernReviewsCarousel reviews={curatedReviews} />
      </Reveal>

      {/* 2. Visítanos (sección independiente) */}
      <Reveal delayMs={80}>
        <section id="visitanos" className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6 2xl:max-w-[1440px] pt-12 pb-10 md:pt-16">
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[#2E2820] bg-[#141412] p-6 md:flex-row md:items-center md:p-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Visítanos</p>
            <h2 className="mt-1.5 font-display text-2xl text-white md:text-3xl">
              {store?.name ?? "Pan de Rey · Sucursal Principal"}
            </h2>
            <p className="mt-2 text-sm text-[#B2A996]">
              {store?.contact_address ?? "San Diego 699, Santiago Centro"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#A8A29E]">
              <span>
                {store?.business_hours
                  ? formatBusinessHours(store.business_hours as BusinessHours)
                  : "Lun–Sáb 08:30–20:00"}
              </span>
              {store?.contact_phone && <span className="text-[#F5F1E6]">Tel: {store.contact_phone}</span>}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/tienda"
              className="rounded-full bg-[#D4AF37] px-6 py-2.5 text-sm font-semibold text-[#0B0B0B] transition-colors hover:bg-[#E2C15A]"
            >
              Ver catálogo →
            </Link>
            <Link
              href="/seguimiento"
              className="rounded-full border border-[#2E2820] px-5 py-2.5 text-sm text-[#F5F1E6] transition-colors hover:border-[#D4AF37]"
            >
              Seguir mi pedido
            </Link>
          </div>
        </div>
        </section>
      </Reveal>
    </>
  );
}
