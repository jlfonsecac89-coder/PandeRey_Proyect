import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { loyaltyPointsToClpRate } from "@/lib/loyalty/points";
import { formatCLP } from "@/lib/format";

const TYPE_LABELS: Record<string, string> = {
  earn_purchase: "Ganados por compra",
  redeem_discount: "Canjeados por descuento",
  redeem_product: "Canjeados por producto",
  manual_adjustment: "Ajuste manual",
  expire: "Vencimiento",
};

export default async function PuntosPage() {
  const profile = await getCurrentProfile();
  if (!profile) return null;

  const supabase = await createClient();
  const { data: ledger } = await supabase
    .from("points_ledger")
    .select("id, type, points, description, created_at")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const rate = await loyaltyPointsToClpRate();
  const nextGoal = 500;
  const pct = Math.min(100, Math.round((profile.points_balance / nextGoal) * 100));

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
          Fidelización
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold text-[#FFFFFF] md:text-3xl">
          Pan de Rey Club
        </h1>
        <p className="mt-1 text-[14px] text-[#A8A095]">
          Acumula puntos en cada compra y úsalos como descuento o canje en la tienda.
        </p>
      </div>

      <div className="rounded-2xl border border-[#A3835B]/45 bg-[#0B0B0B] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[2rem] font-semibold text-[#D4AF37] tabular-nums">
            {profile.points_balance} pts
          </p>
          <span className="text-[13px] text-[#F5F1E6]">
            Equivalen a <strong className="text-[#D4AF37]">{formatCLP(profile.points_balance * rate)}</strong>
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#141412]">
          <div className="h-full rounded-full bg-[#D4AF37]" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-[12.5px] text-[#A8A095]">
          {profile.points_balance >= nextGoal
            ? "Ya tienes puntos disponibles para canjear en productos seleccionados."
            : `Te faltan ${nextGoal - profile.points_balance} pts para alcanzar la meta de ${nextGoal} pts.`}
        </p>
      </div>

      <div>
        <h2 className="text-[12px] font-semibold uppercase tracking-wide text-[#A8A095]">
          Historial de movimientos
        </h2>
        <ul className="mt-3 space-y-2">
          {(ledger ?? []).map((entry) => (
            <li
              key={entry.id}
              className="flex items-center justify-between rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-3.5 text-sm"
            >
              <div>
                <p className="font-medium text-[#FFFFFF]">{TYPE_LABELS[entry.type] ?? entry.type}</p>
                {entry.description && <p className="text-xs text-[#A8A095]">{entry.description}</p>}
                <p className="mt-0.5 text-[11.5px] text-[#A8A095]/80">
                  {new Date(entry.created_at).toLocaleDateString("es-CL")}
                </p>
              </div>
              <p
                className={`font-semibold tabular-nums ${
                  entry.points >= 0 ? "text-[#D4AF37]" : "text-red-400"
                }`}
              >
                {entry.points >= 0 ? "+" : ""}
                {entry.points} pts
              </p>
            </li>
          ))}
          {(ledger ?? []).length === 0 && (
            <p className="rounded-xl border border-dashed border-[#2E2820] bg-[#0B0B0B] p-6 text-center text-sm text-[#A8A095]">
              Todavía no tienes movimientos de puntos.
            </p>
          )}
        </ul>
      </div>
    </div>
  );
}
