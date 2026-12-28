import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth/session";
import { formatCLP } from "@/lib/format";
import { getClearanceDiscounts, applyClearanceDiscount } from "@/lib/catalog/clearance";
import { getProductCampaigns } from "@/lib/campaigns/campaigns";
import { AddToCartForm } from "@/components/storefront/AddToCartForm";
import { RedeemPointsButton } from "@/components/storefront/RedeemPointsButton";
import { ProductReviews } from "@/components/storefront/ProductReviews";
import { ModernProductGallery } from "@/components/storefront/ModernProductGallery";
import { JsonLd } from "@/components/seo/JsonLd";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select("name, description, slug, images:product_images(storage_path, sort_order)")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (!product) {
    return { title: "Producto no encontrado" };
  }

  const sortedImgs = [...(product.images ?? [])].sort(
    (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order
  );
  const ogImg = sortedImgs[0]?.storage_path
    ? `/api/media/product-images/${sortedImgs[0].storage_path}`
    : "/preview/hero.jpg";

  return {
    title: product.name,
    description:
      product.description ||
      `${product.name} artesanal en Pan de Rey. Disponible para retiro en sucursal o despacho a domicilio.`,
    alternates: { canonical: `/tienda/${product.slug}` },
    openGraph: {
      title: `${product.name} | Pan de Rey`,
      description: product.description || `${product.name} — Panadería artesanal Pan de Rey.`,
      images: [ogImg],
    },
  };
}

export default async function ProductoDetallePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: product } = await supabase
    .from("products")
    .select(
      "id, name, slug, description, price, points_cost, is_gluten_free, is_available, images:product_images(storage_path, sort_order)",
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (!product) notFound();

  const { data: groups } = await supabase
    .from("product_option_groups")
    .select("id, name, selection_type, is_required, values:product_option_values(id, name, price_delta, is_active)")
    .eq("product_id", product.id)
    .order("sort_order");

  const optionGroups = (groups ?? []).map((g) => ({
    ...g,
    values: (g.values ?? []).filter((v: { is_active: boolean }) => v.is_active),
  }));

  const campaign = (await getProductCampaigns([product.id])).get(product.id);
  const ordersClosed = campaign?.phase === "closed";

  const publicBaseUrl = "/api/media/product-images";
  const images = [...product.images].sort((a, b) => a.sort_order - b.sort_order);

  const { data: store } = await supabase
    .from("stores")
    .select("id")
    .eq("is_active", true)
    .order("name")
    .limit(1)
    .maybeSingle();

  const redeemable = product.is_available && campaign?.phase !== "open" && campaign?.phase !== "closed";

  let redeemInfo: { pointsBalance: number; storeId: string } | null = null;
  if (product.points_cost && redeemable) {
    const profile = await getCurrentProfile();
    if (profile && store) {
      redeemInfo = { pointsBalance: profile.points_balance, storeId: store.id };
    }
  }

  const clearanceDiscounts = store
    ? await getClearanceDiscounts(supabase, store.id, [product.id])
    : new Map<string, number>();
  const clearancePct = clearanceDiscounts.get(product.id);
  const discountedPrice = applyClearanceDiscount(product.price, clearancePct);

  const { data: reviews } = await supabase
    .from("product_reviews")
    .select("id, rating, comment, created_at, profile:profiles!product_reviews_user_id_fkey(full_name)")
    .eq("product_id", product.id)
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  const available = product.is_available && !ordersClosed;
  const byOrder = campaign?.phase === "open";

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6 md:py-10">
      <div className="grid gap-8 md:grid-cols-12 md:gap-10">
        <div className="min-w-0 md:col-span-6">
          <ModernProductGallery
            images={images.map((i) => i.storage_path)}
            publicBaseUrl={publicBaseUrl}
            name={product.name}
            soldOut={!available}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-6 md:col-span-6 md:pt-2">
          <nav aria-label="Ruta" className="text-[13px] text-[#A8A095]">
            <Link href="/" className="hover:text-[#D4AF37]">
              Inicio
            </Link>{" "}
            /{" "}
            <Link href="/tienda" className="hover:text-[#D4AF37]">
              Tienda
            </Link>{" "}
            / <span className="text-[#F5F1E6]">{product.name}</span>
          </nav>

          <div>
            <h1 className="font-display text-3xl font-semibold text-[#FFFFFF] md:text-4xl">{product.name}</h1>
            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              {clearancePct ? (
                <>
                  <span className="text-2xl font-semibold text-[#D4AF37] tabular-nums">
                    {formatCLP(discountedPrice)}
                  </span>
                  <span className="text-sm text-[#A8A095] line-through tabular-nums">
                    {formatCLP(product.price)}
                  </span>
                  <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-semibold text-[#FFFFFF]">
                    Liquidación -{clearancePct}%
                  </span>
                </>
              ) : (
                <span className="text-2xl font-semibold text-[#D4AF37] tabular-nums">
                  {formatCLP(product.price)}
                </span>
              )}
            </div>
          </div>

          {product.description && (
            <p className="max-w-[50ch] text-[15px] leading-relaxed text-[#A8A095]">{product.description}</p>
          )}

          <ul className="flex flex-wrap gap-2 text-[13px]">
            <li className="rounded-full border border-[#2E2820] bg-[#141412] px-3.5 py-1.5 text-[#F5F1E6]">
              <span
                className={`mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle ${
                  available ? "bg-[#D4AF37]" : "bg-[#A8A095]"
                }`}
              />
              {byOrder ? "Por encargo" : available ? "Disponible" : ordersClosed ? "Pedidos cerrados" : "No disponible"}
            </li>
            <li className="rounded-full border border-[#2E2820] bg-[#141412] px-3.5 py-1.5 text-[#F5F1E6]">
              Retiro en tienda · sin costo
            </li>
            {product.is_gluten_free && (
              <li className="rounded-full border border-[#2E2820] bg-[#141412] px-3.5 py-1.5 text-[#F5F1E6]">
                Sin gluten
              </li>
            )}
          </ul>

          <div className="rounded-2xl border border-[#2E2820] bg-[#141412] p-5">
            <AddToCartForm
              product={{
                id: product.id,
                name: product.name,
                slug: product.slug,
                price: discountedPrice,
                imagePath: images[0]?.storage_path ?? null,
              }}
              available={available}
              unavailableLabel={ordersClosed ? "Pedidos cerrados" : undefined}
              byOrderNote={
                byOrder
                  ? "Producto por encargo: pagas ahora y eliges en qué días retiras al finalizar la compra."
                  : undefined
              }
              optionGroups={optionGroups}
            />
          </div>

          {product.points_cost != null && redeemable && (
            <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 p-4">
              <p className="text-sm text-[#F5F1E6]">
                Canjeable por <span className="font-semibold text-[#D4AF37]">{product.points_cost} puntos</span>
              </p>
              {redeemInfo ? (
                <RedeemPointsButton
                  productId={product.id}
                  storeId={redeemInfo.storeId}
                  pointsCost={product.points_cost}
                  pointsBalance={redeemInfo.pointsBalance}
                />
              ) : (
                <p className="mt-1 text-xs text-[#A8A095]">
                  Inicia sesión para canjear este producto con tus puntos.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <section className="mt-12 border-t border-[#2E2820] pt-8">
        <h2 className="font-display text-xl font-semibold text-[#FFFFFF]">Reseñas</h2>
        <ProductReviews reviews={reviews ?? []} />
      </section>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          description: product.description || `${product.name} artesanal de Pan de Rey.`,
          image: images.map((im: { storage_path: string }) => `/api/media/product-images/${im.storage_path}`),
          brand: { "@type": "Brand", name: "Pan de Rey" },
          offers: {
            "@type": "Offer",
            priceCurrency: "CLP",
            price: product.price,
            availability: product.is_available
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
            url: `https://panderey.cl/tienda/${product.slug}`,
          },
          ...(reviews && reviews.length > 0
            ? {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: (
                    reviews.reduce((acc: number, r: { rating: number }) => acc + Number(r.rating), 0) /
                    reviews.length
                  ).toFixed(1),
                  reviewCount: reviews.length,
                },
              }
            : {}),
        }}
      />
    </div>
  );
}
