import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { confirmPayment } from "@/lib/mercadopago/confirm-payment";
import { formatCLP, formatOrderNumber } from "@/lib/format";
import { ClearCartOnSuccess } from "@/components/storefront/ClearCartOnSuccess";

export default async function CheckoutResultadoPage({
  searchParams,
}: {
  searchParams: Promise<{
    order?: string;
    payment_id?: string;
    status?: string;
    collection_status?: string;
  }>;
}) {
  const { order: orderId, payment_id: paymentId, status, collection_status } = await searchParams;
  const mpStatus = status ?? collection_status;

  // Fallback defensivo: en desarrollo Mercado Pago no puede alcanzar
  // localhost para entregar el webhook, así que confirmamos acá también.
  // En producción esto es puramente redundante con el webhook (idempotente
  // por `payments.mp_payment_id`, ver lib/mercadopago/confirm-payment.ts).
  if (paymentId && mpStatus === "approved") {
    try {
      await confirmPayment(paymentId);
    } catch {
      // el webhook real puede terminar de confirmarlo más tarde
    }
  }

  // El reenvío pagado tras `returned_to_store` (lib/checkout/actions.ts,
  // payResendShipping) usa "<order_id>:resend" como external_reference —
  // acá solo interesa el id real del pedido para mostrar su estado.
  const cleanOrderId = orderId?.split(":")[0];

  let order: { id: string; order_number: number | null; status: string; total: number; delivery_method: string } | null = null;
  let orderItems: { id: string; product_name_snapshot: string; quantity: number; subtotal: number }[] = [];
  if (cleanOrderId) {
    const supabase = await createClient();
    const [{ data }, { data: items }] = await Promise.all([
      supabase
        .from("orders")
        .select("id, order_number, status, total, delivery_method")
        .eq("id", cleanOrderId)
        .maybeSingle(),
      supabase
        .from("order_items")
        .select("id, product_name_snapshot, quantity, subtotal")
        .eq("order_id", cleanOrderId),
    ]);
    order = data;
    orderItems = items ?? [];
  }

  const isPaid = !!order && order.status !== "pending_payment" && order.status !== "cancelled";
  const neto = order ? Math.round(order.total / 1.19) : 0;
  const iva = order ? order.total - neto : 0;

  return (
    <div className="mx-auto max-w-lg px-6 py-16 text-center">
      {isPaid ? (
        <>
          <ClearCartOnSuccess />
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">Pedido confirmado</p>
          <h1 className="mt-2 font-display text-3xl font-medium text-white">
            {order!.delivery_method === "pickup" ? "Te esperamos en sucursal." : "Tu pedido está en camino."}
          </h1>
          <p className="mt-2 text-sm text-[#B2A996]">
            N° de pedido <span className="font-mono font-semibold text-[#D4AF37]">{formatOrderNumber(order!.order_number, order!.id)}</span>
          </p>

          <div className="mt-6 space-y-3 rounded-2xl border border-[#2E2820] bg-[#141412] p-5 text-left text-sm">
            {orderItems.length > 0 && (
              <ul className="space-y-2 border-b border-[#2E2820] pb-3">
                {orderItems.map((it) => (
                  <li key={it.id} className="flex items-center justify-between text-[#F5F1E6]">
                    <span>{it.quantity} × {it.product_name_snapshot}</span>
                    <span className="text-[#D4AF37]">{formatCLP(it.subtotal)}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex justify-between text-xs text-[#B2A996]">
              <span>Neto</span>
              <span>{formatCLP(neto)}</span>
            </div>
            <div className="flex justify-between text-xs text-[#B2A996]">
              <span>IVA (19%)</span>
              <span>{formatCLP(iva)}</span>
            </div>
            <div className="flex justify-between border-t border-[#2E2820] pt-2 text-base font-semibold text-white">
              <span>Total</span>
              <span className="text-[#D4AF37]">{formatCLP(order!.total)}</span>
            </div>
          </div>

          <p className="mt-4 text-xs text-foreground-muted">
            Te va a llegar un email con tu orden de compra
            {order!.delivery_method === "pickup"
              ? ". Cuando retires tu pedido te entregamos la boleta impresa."
              : " y el código de confirmación que le vas a dar al repartidor."}
          </p>

          <Link
            href={`/seguimiento/${order!.id}`}
            className="mt-6 inline-block rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-ink shadow-card transition hover:bg-gold-hover"
          >
            Seguir mi pedido
          </Link>
        </>
      ) : mpStatus === "pending" || mpStatus === "in_process" ? (
        <>
          <h1 className="font-display text-2xl font-medium text-foreground">Pago pendiente</h1>
          <p className="mt-2 text-sm text-foreground-muted">Te avisaremos apenas se confirme el pago.</p>
        </>
      ) : (
        <>
          <h1 className="font-display text-2xl font-medium text-burgundy-hover">El pago no se pudo completar</h1>
          <p className="mt-2 text-sm text-foreground-muted">Puedes intentarlo de nuevo desde tu carrito.</p>
        </>
      )}
      <p className="mt-6">
        <Link href="/tienda" className="text-sm text-gold-hover hover:underline">
          Volver a la tienda
        </Link>
      </p>
    </div>
  );
}
