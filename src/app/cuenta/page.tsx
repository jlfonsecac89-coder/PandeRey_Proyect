import Link from "next/link";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatCLP } from "@/lib/format";
import { STATUS_LABELS, type OrderStatus } from "@/lib/orders/status";

export default async function CuentaHomePage() {
  const profile = await getCurrentProfile();
  if (!profile) return null;

  const supabase = await createClient();
  const { data: lastOrder } = await supabase
    .from("orders")
    .select("id, status, total, created_at")
    .eq("user_id", profile.id)
    .neq("status", "pending_payment")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <div>
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Mi cuenta</p>
      <h1 className="mt-1 font-display text-2xl font-semibold text-[#FFFFFF] md:text-3xl">
        Hola, {profile.full_name.split(" ")[0]}
      </h1>
      <p className="mt-1 text-[14px] text-[#A8A095]">
        Resumen de tu cuenta en Pan de Rey.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#A3835B]/40 bg-[#0B0B0B] p-5">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-[#A8A095]">
            Puntos disponibles
          </p>
          <p className="mt-1 text-[2rem] font-semibold text-[#D4AF37] tabular-nums">
            {profile.points_balance}
          </p>
          <Link
            href="/cuenta/puntos"
            className="mt-2 inline-block text-[12.5px] text-[#F5F1E6] transition-colors hover:text-[#D4AF37]"
          >
            Ver historial →
          </Link>
        </div>

        <div className="rounded-2xl border border-[#2E2820] bg-[#0B0B0B] p-5">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-[#A8A095]">
            Último pedido
          </p>
          {lastOrder ? (
            <>
              <p className="mt-1 text-[14.5px] text-[#FFFFFF]">
                {STATUS_LABELS[lastOrder.status as OrderStatus] ?? lastOrder.status} ·{" "}
                <span className="font-semibold text-[#D4AF37] tabular-nums">
                  {formatCLP(lastOrder.total)}
                </span>
              </p>
              <Link
                href={`/pedido/${lastOrder.id}`}
                className="mt-2 inline-block text-[12.5px] text-[#D4AF37] hover:underline"
              >
                Ver detalle →
              </Link>
            </>
          ) : (
            <>
              <p className="mt-1 text-[14px] text-[#A8A095]">Todavía no hiciste ningún pedido.</p>
              <Link
                href="/tienda"
                className="mt-2 inline-block text-[12.5px] text-[#D4AF37] hover:underline"
              >
                Ir a la tienda →
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="mt-8">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-[#A8A095]">
          Accesos rápidos
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            { href: "/tienda", label: "Ir a la tienda" },
            { href: "/cuenta/pedidos", label: "Mis pedidos" },
            { href: "/cuenta/puntos", label: "Pan de Rey Club" },
            { href: "/cuenta/direcciones", label: "Direcciones" },
            { href: "/cuenta/datos", label: "Mis datos" },
            { href: "/seguimiento", label: "Seguir un pedido" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] px-4 py-3 text-[13.5px] text-[#F5F1E6] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37]"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
