"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight, MessageSquareQuote } from "lucide-react";
import { renderStars } from "@/lib/reviews/stars";

export type LandingReviewItem = {
  id: string;
  rating: number;
  comment: string | null;
  productName: string;
  productSlug: string;
  categoryName: string | null;
  authorName: string | null;
};

export function ModernReviewsCarousel({ reviews }: { reviews: LandingReviewItem[] }) {
  const [page, setPage] = useState(0);
  const perPage = 3;
  const totalPages = Math.max(1, Math.ceil(reviews.length / perPage));
  const visible = reviews.slice(page * perPage, page * perPage + perPage);

  return (
    <section id="resenas" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 md:pt-20 2xl:max-w-[1440px]">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
            Clientes verificados
          </p>
          <h2 className="mt-1 font-display text-2xl font-medium text-white md:text-3xl">
            Lo que dicen de nuestro pan
          </h2>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => (p - 1 + totalPages) % totalPages)}
              aria-label="Reseñas anteriores"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#2E2820] bg-[#141412] text-[#F5F1E6] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPage(idx)}
                  aria-label={`Ver grupo de reseñas ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === page ? "w-5 bg-[#D4AF37]" : "w-1.5 bg-[#2E2820] hover:bg-[#D4AF37]/50"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPage((p) => (p + 1) % totalPages)}
              aria-label="Siguientes reseñas"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#2E2820] bg-[#141412] text-[#F5F1E6] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {reviews.length === 0 ? (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#2E2820] bg-[#141412] p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <MessageSquareQuote className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" />
            <div>
              <p className="text-sm font-medium text-white">
                Cada producto cuenta con su propio apartado de reseñas verificadas
              </p>
              <p className="mt-1 text-xs text-[#B2A996]">
                Al retirar tu pedido puedes calificar tus productos favoritos y aparecer en esta sección.
              </p>
            </div>
          </div>
          <Link
            href="/tienda"
            className="shrink-0 rounded-full border border-[#D4AF37]/70 px-4 py-2 text-xs font-semibold text-[#D4AF37] transition-colors hover:bg-[#D4AF37] hover:text-[#0B0B0B]"
          >
            Explorar productos →
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {visible.map((r) => (
            <article
              key={r.id}
              className="flex flex-col justify-between rounded-2xl border border-[#2E2820] bg-[#141412] p-5 transition-colors hover:border-[#D4AF37]/60"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-[#D4AF37]" aria-label={`${r.rating} de 5 estrellas`}>
                    {renderStars(r.rating)}
                  </span>
                  {r.categoryName && (
                    <span className="rounded-full border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-0.5 text-[10.5px] font-medium text-[#B2A996]">
                      {r.categoryName}
                    </span>
                  )}
                </div>
                {r.comment && (
                  <p className="mt-3 text-[13.5px] leading-relaxed text-[#F5F1E6]">
                    &ldquo;{r.comment}&rdquo;
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#2E2820] pt-3 text-xs">
                <span className="truncate text-[#A8A095]">{r.authorName || "Cliente verificado"}</span>
                <Link
                  href={`/tienda/${r.productSlug}`}
                  className="shrink-0 font-medium text-[#D4AF37] hover:underline"
                >
                  {r.productName} →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
