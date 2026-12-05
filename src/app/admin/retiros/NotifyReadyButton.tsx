"use client";

import { useState, useTransition } from "react";
import { notifyCampaignDayReady, type PickupActionState } from "@/lib/campaigns/pickup-actions";

export function NotifyReadyButton({ date, pendingOrders }: { date: string; pendingOrders: number }) {
  const [message, setMessage] = useState<PickupActionState>(null);
  const [pending, startTransition] = useTransition();

  if (pendingOrders === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!confirm(`¿Avisar por correo a ${pendingOrders} cliente(s) que su pedido está listo para retirar?`)) return;
          setMessage(null);
          startTransition(async () => setMessage(await notifyCampaignDayReady(date)));
        }}
        className="rounded-md bg-gold px-3 py-1.5 text-xs font-semibold text-background hover:bg-gold-hover disabled:opacity-50"
      >
        {pending ? "Enviando…" : "Avisar que está listo"}
      </button>
      {message?.error && <p className="text-xs text-red-400">{message.error}</p>}
      {message?.success && <p className="text-xs text-gold-hover">{message.success}</p>}
    </div>
  );
}
