"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelOwnOrder, type CancelActionState } from "@/lib/orders/cancel-actions";

export function CancelOwnOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<CancelActionState>(null);
  const [pending, startTransition] = useTransition();

  function cancel() {
    startTransition(async () => {
      const res = await cancelOwnOrder(orderId);
      setResult(res);
      if (res?.success) router.refresh();
    });
  }

  if (result?.success) {
    return <p className="mt-6 text-sm text-foreground">{result.success}</p>;
  }

  return (
    <div className="mt-6 rounded-2xl border border-charcoal-border bg-background-elevated p-5 text-sm shadow-card">
      {confirming ? (
        <>
          <p className="text-foreground">
            ¿Cancelar este pedido? Te devolvemos el total a tu medio de pago. No se puede deshacer.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={cancel}
              disabled={pending}
              className="rounded-full bg-red-500/90 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
            >
              {pending ? "Cancelando..." : "Sí, cancelar"}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={pending}
              className="rounded-full border border-charcoal-border px-4 py-2 text-sm text-foreground hover:border-gold-dark"
            >
              Volver
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-foreground-muted">
            Puedes cancelar mientras la tienda no empiece a preparar tu pedido.
          </p>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="mt-3 rounded-full border border-charcoal-border px-4 py-2 text-sm text-foreground hover:border-red-400"
          >
            Cancelar pedido
          </button>
        </>
      )}
      {result?.error && <p className="mt-2 text-xs text-red-400">{result.error}</p>}
    </div>
  );
}
