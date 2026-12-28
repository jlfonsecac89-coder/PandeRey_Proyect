import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getClearanceDiscounts, getClearanceProductIds, applyClearanceDiscount } from "@/lib/catalog/clearance";
import { getProductCampaigns } from "@/lib/campaigns/campaigns";
import { ModernShopView, type ShopCarouselSlide, type ShopDepartment, type ShopProductItem } from "@/components/storefront/ModernShopView";

export const metadata: Metadata = {
  title: "Tienda Online | Panes, Pastelería y Campañas",
  description:
    "Explora nuestra carta artesanal: marraqueta crujiente, pan de jamón, hallullas, pastelería y campañas de temporada con retiro en tienda o despacho.",
  alternates: { canonical: "/tienda" },
};

type ProductImage = { storage_path: string; sort_order: number };
type ProductRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  is_gluten_free: boolean;
  is_special_event: boolean;
  is_available: boolean;
  created_at: string;
  category_id: string | null;
  images: ProductImage[];
  option_groups: { is_required: boolean }[];
};

type SearchParams = {
  departamento?: string;
  categoria?: string;
  filtro?: string;
  singluten?: string;
  coleccion?: string;
};

async function resolveOfferedProductIds(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<Set<string> | null> {
  const nowIso = new Date().toISOString();
  const { data: promos } = await supabase
    .from("promotions")
    .select("product_id, category_id, department_id")
    .is("code", null)
    .eq("is_active", true)
    .lte("starts_at", nowIso)
    .gte("ends_at", nowIso);

  if (!promos || promos.length === 0) return new Set();

  const productIds = new Set<string>();
  const categoryIds = new Set<string>();
  const departmentIds = new Set<string>();
  let cartWide = false;

  for (const p of promos) {
    if (p.product_id) productIds.add(p.product_id);
    else if (p.category_id) categoryIds.add(p.category_id);
    else if (p.department_id) departmentIds.add(p.department_id);
    else cartWide = true;
  }

  if (cartWide) return null;

  if (categoryIds.size > 0) {
    const { data: catProducts } = await supabase
      .from("products")
      .select("id")
      .in("category_id", [...categoryIds]);
    for (const p of catProducts ?? []) productIds.add(p.id);
  }
  if (departmentIds.size > 0) {
    const { data: cats } = await supabase
      .from("categories")
      .select("id")
      .in("department_id", [...departmentIds]);
    const catIds = (cats ?? []).map((c) => c.id);
    if (catIds.length > 0) {
      const { data: deptProducts } = await supabase.from("products").select("id").in("category_id", catIds);
      for (const p of deptProducts ?? []) productIds.add(p.id);
    }
  }

  return productIds;
}

export default async function TiendaPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { departamento, filtro, singluten } = await searchParams;
  const supabase = await createClient();

  const [{ data: activeStore }, { data: departments }, { data: categories }, { data: products }] = await Promise.all([
    supabase.from("stores").select("id").eq("is_active", true).order("name").limit(1).maybeSingle(),
    supabase.from("departments").select("id, name, slug").eq("is_active", true).order("sort_order"),
    supabase.from("categories").select("id, slug, department_id").eq("is_active", true),
    supabase
      .from("products")
      .select(
        "id, name, slug, description, price, is_gluten_free, is_special_event, is_available, created_at, category_id, images:product_images(storage_path, sort_order), option_groups:product_option_groups(is_required)",
      )
      .eq("is_active", true)
      .order("name", { ascending: true }),
  ]);

  const storeId = activeStore?.id ?? null;
  const productRows = (products ?? []) as ProductRow[];
  const productIds = productRows.map((p) => p.id);

  const [clearanceDiscounts, campaigns, promoIds, clearanceIds] = await Promise.all([
    getClearanceDiscounts(supabase, storeId ?? "", productIds),
    getProductCampaigns(productIds),
    resolveOfferedProductIds(supabase),
    getClearanceProductIds(supabase, storeId),
  ]);

  const catMap = new Map((categories ?? []).map((c) => [c.id, c]));
  const deptMap = new Map((departments ?? []).map((d) => [d.id, d]));

  const deptCounts = new Map<string, number>();
  const shopProducts: ShopProductItem[] = productRows.map((product) => {
    const cat = product.category_id ? catMap.get(product.category_id) : undefined;
    const dept = cat?.department_id ? deptMap.get(cat.department_id) : undefined;
    if (dept) {
      deptCounts.set(dept.id, (deptCounts.get(dept.id) ?? 0) + 1);
    }

    const sortedImages = [...(product.images ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((img) => img.storage_path);
    const clearancePct = clearanceDiscounts.get(product.id);
    const phase = campaigns.get(product.id)?.phase;
    const ordersClosed = phase === "closed";
    const byOrder = phase === "open";
    const hasOptions = product.option_groups.some((g) => g.is_required);
    const isOffered =
      promoIds === null || promoIds.has(product.id) || clearanceIds.has(product.id);

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: product.price,
      discountedPrice: applyClearanceDiscount(product.price, clearancePct),
      clearancePct,
      isGlutenFree: product.is_gluten_free,
      isSpecialEvent: product.is_special_event,
      imagePath: sortedImages[0] ?? null,
      imagePaths: sortedImages,
      isAvailable: product.is_available && !ordersClosed,
      ordersClosed,
      byOrder,
      hasOptions,
      canQuickAdd: product.is_available && !ordersClosed && !byOrder && !hasOptions,
      departmentSlug: dept?.slug ?? null,
      categorySlug: cat?.slug ?? null,
      isOffered,
      createdAt: product.created_at,
    };
  });

  const shopDepartments: ShopDepartment[] = (departments ?? [])
    .map((d) => ({
      id: d.id,
      name: d.name,
      slug: d.slug,
      count: deptCounts.get(d.id) ?? 0,
    }))
    .filter((d) => d.count > 0);

  const publicBaseUrl = "/api/media/product-images";

  const panaderiaDept = shopDepartments.find((d) => d.slug.includes("panad") || d.name.toLowerCase().includes("panad"));
  const pasteleriaDept = shopDepartments.find((d) => d.slug.includes("pastel") || d.name.toLowerCase().includes("pastel"));
  const panDeJamonProduct =
    shopProducts.find((p) => p.byOrder) ??
    shopProducts.find((p) => p.name.toLowerCase().includes("pan de jam"));

  const slides: ShopCarouselSlide[] = [
    {
      eyebrow: "Lo más pedido del obrador",
      title: "Marraqueta crujiente y pan del día",
      subtitle: "Horneado fresco cada mañana en San Diego. Compra online y retira sin costo en sucursal.",
      image: "/preview/hero.jpg",
      ctaLabel: "Explorar Panadería",
      ctaHref: panaderiaDept ? `/tienda?departamento=${panaderiaDept.slug}` : "/tienda",
      badge: "Favoritos de la casa",
    },
    {
      eyebrow: "Campaña Navidad",
      title: "Reserva tu Pan de Jamón por fecha",
      subtitle: "Tradicional o con queso crema. Programa tu día de retiro directamente al comprar.",
      image: "/preview/jamon.jpg",
      ctaLabel: "Ver Pan de Jamón",
      ctaHref: panDeJamonProduct ? `/tienda/${panDeJamonProduct.slug}` : "/tienda",
      badge: "Edición limitada",
    },
    {
      eyebrow: "Para compartir",
      title: "Pastelería y tortas artesanales",
      subtitle: "Capas finas horneadas en casa con manjar artesanal para celebrar en familia.",
      image: "/preview/hojarasca.jpg",
      ctaLabel: "Ver pastelería",
      ctaHref: pasteleriaDept ? `/tienda?departamento=${pasteleriaDept.slug}` : "/tienda",
      badge: "Lo más dulce",
    },
  ];

  return (
    <div id="catalogo">
      <ModernShopView
        key={`${departamento ?? ""}-${filtro ?? ""}-${singluten ?? ""}`}
        products={shopProducts}
        departments={shopDepartments}
        publicBaseUrl={publicBaseUrl}
        slides={slides}
        initialDepartment={departamento || "todos"}
        initialFilter={filtro || ""}
        initialGlutenFree={singluten === "1"}
      />
    </div>
  );
}
