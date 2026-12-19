import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatCLP, formatOrderNumber } from "@/lib/format";
import { STATUS_LABELS, type OrderStatus } from "@/lib/orders/status";

// Página pública de seguimiento — se llega acá solo después de que
// /seguimiento validó el código + email (lib/orders/tracking.ts), así que
// usa el cliente admin (sin sesión) en vez de depender de RLS por usuario.
export default async function SeguimientoResultadoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const admin = createAdminClient();

  const { data: order } = await admin
    .from("orders")
    .select("id, order_number, status, delivery_method, total, delivery_confirmation_code, scheduled_at, created_at")
    .eq("id", id)
    .maybeSingle();

  if (!order) notFound();

  const [{ data: history }, { data: items }] = await Promise.all([
    admin
      .from("order_status_history")
      .select("id, status, note, created_at")
      .eq("order_id", id)
      .order("created_at", { ascending: true }),
    admin.from("order_items").select("id, product_name_snapshot, quantity, subtotal").eq("order_id", id),
  ]);

  const status = order.status as OrderStatus;
  const showCode = order.delivery_method === "shipping" && !["delivered", "cancelled"].includes(status);

  return (
    <div className="mx-auto max-w-xl px-6 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-dark">Seguimiento de pedido</p>
      <div className="mt-3 flex items-baseline justify-between">
        <h1 className="font-display text-2xl font-medium text-foreground">{STATUS_LABELS[status] ?? status}</h1>
        <p className="font-mono text-xs text-foreground-muted">{formatOrderNumber(order.order_number, order.id)}</p>
      </div>
      <p className="mt-1 text-sm text-foreground-muted">
        {order.delivery_method === "pickup" ? "Retiro en tienda" : "Envío a domicilio"} · Total{" "}
        {formatCLP(order.total)}
      </p>

      {/* Stepper visual de etapas (check validado, pulso en etapa activa, círculo vacío en pendiente) */}
      {status !== "cancelled" && status !== "abandoned" && (
        <div className="mt-6 rounded-2xl border border-charcoal-border bg-background-elevated p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-foreground-muted">Avance del pedido</p>
          <ol className="mt-4 grid grid-cols-4 gap-2">
            {(
              [
                { key: "paid", label: "Pagado" },
                { key: "preparing", label: "En preparación" },
                { key: "ready_for_pickup", label: order.delivery_method === "pickup" ? "Listo para retirar" : "En camino" },
                { key: "delivered", label: "Entregado" },
              ] as const
            ).map((step, idx) => {
              const rank =
                status === "pending_payment"
                  ? 0
                  : status === "paid"
                    ? 1
                    : status === "preparing"
                      ? 2
                      : status === "ready" || status === "ready_for_pickup" || status === "driver_assigned" || status === "in_route" || status === "at_address"
                        ? 3
                        : status === "delivered"
                          ? 4
                          : 1;
              const stepNum = idx + 1;
              const done = rank > stepNum || (rank === 4 && stepNum === 4);
              const active = !done && rank === stepNum;
              return (
                <li key={step.key} className="flex flex-col items-center text-center">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold ${
                      done
                        ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300"
                        : active
                          ? "animate-pulse border-gold bg-gold/20 text-gold"
                          : "border-charcoal-border bg-background text-foreground-muted/50"
                    }`}
                  >
                    {done ? "✓" : active ? "●" : "○"}
                  </span>
                  <span className={`mt-2 text-[11px] leading-tight ${done ? "text-emerald-300" : active ? "font-semibold text-gold" : "text-foreground-muted/60"}`}>
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {showCode && order.delivery_confirmation_code && (
        <div className="mt-6 rounded-2xl border border-charcoal-border bg-background-elevated p-5 text-center shadow-card">
          <p className="text-xs text-foreground-muted">
            Código de confirmación — dáselo al repartidor al recibir tu pedido
          </p>
          <p className="mt-2 text-3xl font-bold tracking-[0.3em] text-gold">{order.delivery_confirmation_code}</p>
        </div>
      )}

      {items && items.length > 0 && (
        <div className="mt-6 rounded-2xl border border-charcoal-border bg-background-elevated p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-foreground-muted">Tu pedido</p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between text-foreground/90">
                <span>
                  {item.quantity}× {item.product_name_snapshot}
                </span>
                <span className="text-foreground-muted">{formatCLP(item.subtotal)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-foreground-muted">Historial</h2>
        <ol className="mt-4 space-y-4 border-l border-charcoal-border pl-4">
          {(history ?? []).map((h) => (
            <li key={h.id}>
              <p className="text-sm font-medium text-foreground">{STATUS_LABELS[h.status as OrderStatus] ?? h.status}</p>
              {h.note && <p className="text-xs text-foreground-muted">{h.note}</p>}
              <p className="text-xs text-foreground-muted/70">{new Date(h.created_at).toLocaleString("es-CL")}</p>
            </li>
          ))}
          {(!history || history.length === 0) && (
            <li className="text-sm text-foreground-muted">Todavía no hay novedades registradas.</li>
          )}
        </ol>
      </div>

      <Link href="/seguimiento" className="mt-8 inline-block text-sm text-gold-hover hover:underline">
        ← Buscar otro pedido
      </Link>
    </div>
  );
}
