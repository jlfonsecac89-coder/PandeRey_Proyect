"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useCart } from "@/lib/cart/CartContext";
import { buildCartItemKey } from "@/lib/cart/types";
import { formatCLP } from "@/lib/format";
import { DepartmentIcon } from "@/components/storefront/DepartmentIcon";

export type ProductGridCardData = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  price: number;
  discountedPrice: number;
  clearancePct: number | undefined;
  isGlutenFree: boolean;
  isSpecialEvent: boolean;
  isAvailable: boolean;
  ordersClosed?: boolean;
  byOrder?: boolean;
  imagePath: string | null;
  imagePaths?: string[];
  hasOptions?: boolean;
  canQuickAdd: boolean;
};

export function ProductGridCard({ product, publicBaseUrl }: { product: ProductGridCardData; publicBaseUrl: string }) {
  const { items, addItem, setQuantity } = useCart();
  const [imgIdx, setImgIdx] = useState(0);

  const gallery = product.imagePaths && product.imagePaths.length > 0
    ? product.imagePaths
    : product.imagePath
      ? [product.imagePath]
      : [];
  const hasGallery = gallery.length > 1;
  const activeImg = gallery[imgIdx] ?? gallery[0] ?? null;

  const cartKey = buildCartItemKey(product.id, []);
  const cartItem = items.find((i) => i.key === cartKey);
  const cartQty = cartItem?.quantity ?? 0;

  const href = `/tienda/${product.slug}`;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      unitBasePrice: product.discountedPrice,
      imagePath: product.imagePath,
      options: [],
    });
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuantity(cartKey, cartQty + 1);
  };

  const handleDecrement = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuantity(cartKey, cartQty - 1);
  };

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#2E2820] bg-[#141412] p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D4AF37]/80 hover:shadow-[0_12px_36px_rgba(212,175,55,0.08)]">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#0B0B0B]">
        <Link href={href} className="block h-full w-full" aria-label={product.name}>
          {activeImg ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`${publicBaseUrl}/${activeImg}`}
              alt={product.name}
              className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                product.isAvailable ? "" : "grayscale brightness-75"
              }`}
            />
          ) : (
            <div
              className="flex h-full items-center justify-center text-[#D4AF37]/40"
              style={{
                background:
                  "radial-gradient(circle at 50% 40%, color-mix(in srgb, #D4AF37 14%, transparent), transparent 70%)",
              }}
            >
              <DepartmentIcon name={product.name} className="h-10 w-10" />
            </div>
          )}
        </Link>

        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-70 transition-opacity duration-300 group-hover:opacity-45" />

        <div className="pointer-events-none absolute left-2 top-2 z-10 flex flex-col gap-1">
          {product.byOrder && (
            <span className="rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-[#0B0B0B]">
              Por encargo
            </span>
          )}
          {product.clearancePct && (
            <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#FFFFFF]">
              -{product.clearancePct}%
            </span>
          )}
          {!product.byOrder && product.isSpecialEvent && product.isAvailable && (
            <span className="rounded-full border border-[#A3835B]/60 bg-[#0B0B0B]/90 px-2.5 py-0.5 text-[10.5px] font-medium text-[#F5F1E6]">
              Edición limitada
            </span>
          )}
          {product.isGlutenFree && (
            <span className="rounded-full border border-[#2E2820] bg-[#0B0B0B]/85 px-2.5 py-0.5 text-[10.5px] font-medium text-[#F5F1E6]">
              Sin gluten
            </span>
          )}
          {!product.isAvailable && !product.ordersClosed && (
            <span className="rounded-full border border-[#A3835B]/50 bg-[#0B0B0B]/90 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-[#F5F1E6]">
              No disponible
            </span>
          )}
          {product.ordersClosed && (
            <span className="rounded-full border border-[#A3835B]/50 bg-[#0B0B0B]/90 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-[#F5F1E6]">
              Pedidos cerrados
            </span>
          )}
        </div>

        {cartQty > 0 ? (
          <span className="pointer-events-none absolute right-2 top-2 z-10 rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B0B0B]">
            {cartQty} en pedido
          </span>
        ) : hasGallery ? (
          <span className="pointer-events-none absolute right-2 top-2 z-10 rounded-full bg-[#0B0B0B]/80 px-2 py-0.5 text-[10.5px] font-medium text-[#F5F1E6]">
            {imgIdx + 1}/{gallery.length}
          </span>
        ) : null}

        {hasGallery && (
          <div className="absolute inset-x-2 bottom-2 z-20 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setImgIdx((n) => (n - 1 + gallery.length) % gallery.length);
              }}
              aria-label={`Foto anterior de ${product.name}`}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0B0B0B]/80 text-[#FFFFFF] opacity-90 transition hover:bg-[#D4AF37] hover:text-[#0B0B0B] md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <div className="flex items-center gap-1 rounded-full bg-[#0B0B0B]/70 px-2 py-1">
              {gallery.map((g, k) => (
                <button
                  key={g + k}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setImgIdx(k);
                  }}
                  aria-label={`Ver foto ${k + 1} de ${product.name}`}
                  className={`h-1.5 rounded-full transition-all ${
                    k === imgIdx ? "w-3.5 bg-[#D4AF37]" : "w-1.5 bg-[#FFFFFF]/55 hover:bg-[#FFFFFF]"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setImgIdx((n) => (n + 1) % gallery.length);
              }}
              aria-label={`Siguiente foto de ${product.name}`}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0B0B0B]/80 text-[#FFFFFF] opacity-90 transition hover:bg-[#D4AF37] hover:text-[#0B0B0B] md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <h3 className="line-clamp-2 min-h-[2.6em] text-[15px] font-semibold leading-snug text-[#FFFFFF]">
          <Link href={href} className="transition-colors hover:text-[#D4AF37]">
            {product.name}
          </Link>
        </h3>
        {product.description ? (
          <p className="mt-1 line-clamp-1 text-[12.5px] text-[#A8A095]">{product.description}</p>
        ) : (
          <p className="mt-1 text-[12px] text-[#A8A095]">Horneado artesanal del día</p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div className="min-w-0 leading-tight">
            {product.clearancePct ? (
              <div className="flex items-baseline gap-1.5">
                <span className="block text-[15.5px] font-semibold text-[#D4AF37] tabular-nums">
                  {formatCLP(product.discountedPrice)}
                </span>
                <span className="text-[11.5px] text-[#A8A095] line-through tabular-nums">
                  {formatCLP(product.price)}
                </span>
              </div>
            ) : (
              <span className="block text-[15.5px] font-semibold text-[#FFFFFF] tabular-nums">
                {formatCLP(product.price)}
              </span>
            )}
            <span className="block truncate text-[11px] text-[#A8A095]">
              {product.hasOptions ? "Con opciones" : "por unidad"}
            </span>
          </div>

          {product.byOrder ? (
            <Link
              href={href}
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-full border border-[#D4AF37] bg-[#D4AF37] px-2.5 text-[11.5px] font-semibold text-[#0B0B0B] transition-colors hover:bg-[#E0BE52] sm:h-9 sm:px-3.5 sm:text-[12.5px]"
            >
              Encargar
            </Link>
          ) : product.hasOptions && product.isAvailable ? (
            <Link
              href={href}
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/70 bg-[#0B0B0B] px-2.5 text-[11.5px] font-semibold text-[#D4AF37] transition-colors hover:bg-[#D4AF37] hover:text-[#0B0B0B] sm:h-9 sm:px-3.5 sm:text-[12.5px]"
            >
              Opciones
            </Link>
          ) : product.canQuickAdd ? (
            cartQty > 0 ? (
              <div className="inline-flex h-8 shrink-0 items-center rounded-full border border-[#D4AF37] bg-[#0B0B0B] px-1 text-[#FFFFFF] sm:h-9">
                <button
                  type="button"
                  onClick={handleDecrement}
                  aria-label={`Quitar uno de ${product.name}`}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[14px] font-semibold transition-colors hover:bg-[#D4AF37] hover:text-[#0B0B0B] sm:h-7 sm:w-7 sm:text-[15px]"
                >
                  −
                </button>
                <span className="w-5 text-center text-[12px] font-semibold text-[#D4AF37] tabular-nums sm:w-6 sm:text-[13px]" aria-live="polite">
                  {cartQty}
                </span>
                <button
                  type="button"
                  onClick={handleIncrement}
                  aria-label={`Agregar uno más de ${product.name}`}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[14px] font-semibold transition-colors hover:bg-[#D4AF37] hover:text-[#0B0B0B] sm:h-7 sm:w-7 sm:text-[15px]"
                >
                  +
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAdd}
                aria-label={`Agregar ${product.name} al pedido`}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[#D4AF37]/70 bg-[#0B0B0B] px-2.5 text-[11.5px] font-semibold text-[#D4AF37] transition-colors hover:bg-[#D4AF37] hover:text-[#0B0B0B] sm:h-9 sm:px-3.5 sm:text-[12.5px]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Agregar</span>
              </button>
            )
          ) : (
            <span className="text-[12px] text-[#A8A095]">Agotado</span>
          )}
        </div>
      </div>
    </article>
  );
}
