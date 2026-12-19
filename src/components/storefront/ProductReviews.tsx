import { renderStars } from "@/lib/reviews/stars";

type Review = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  profile: { full_name: string } | { full_name: string }[] | null;
};

export function ProductReviews({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) {
    return (
      <p className="mt-2 text-sm text-[#A8A095]">
        Todavía no hay reseñas para este producto — ¡sé el primero en dejar una tras tu compra!
      </p>
    );
  }

  const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

  return (
    <div className="mt-3">
      <p className="text-sm text-[#F5F1E6]">
        <span className="text-[#D4AF37]">{renderStars(avg)}</span>{" "}
        <span className="text-[#A8A095]">
          {avg.toFixed(1)} de 5 · {reviews.length} reseña{reviews.length === 1 ? "" : "s"}
        </span>
      </p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {reviews.map((r) => {
          const author = Array.isArray(r.profile) ? r.profile[0] : r.profile;
          return (
            <li key={r.id} className="rounded-2xl border border-[#2E2820] bg-[#141412] p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#D4AF37]">{renderStars(r.rating)}</span>
                <span className="text-xs text-[#A8A095]">
                  {new Date(r.created_at).toLocaleDateString("es-CL")}
                </span>
              </div>
              <p className="mt-1.5 text-xs font-medium text-[#F5F1E6]">
                {author?.full_name || "Cliente verificado"}
              </p>
              {r.comment && <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#B2A996]">{r.comment}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
