"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatOrderNumber } from "@/lib/format";

const POLL_INTERVAL_MS = 20000;

export function PrintMonitor() {
  const router = useRouter();
  const [status, setStatus] = useState("Esperando pedidos próximos a su hora de entrega...");

  useEffect(() => {
    let cancelled = false;

    async function checkDue() {
      try {
        const res = await fetch("/api/admin/print-monitor", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as {
          due?: { id: string; order_number: number | null; sla_deadline: string }[];
        };
        const due = json.due ?? [];
        if (cancelled) return;

        if (due.length > 0) {
          setStatus(`Enviando a imprimir pedido ${formatOrderNumber(due[0].order_number, due[0].id)}...`);
          router.push(`/admin/pedidos/${due[0].id}/ticket?auto=1`);
          return;
        }
        setStatus(`Sin pedidos pendientes de imprimir. Última revisión: ${new Date().toLocaleTimeString("es-CL")}`);
      } catch {
        // Ignore transient network errors during polling
      }
    }

    checkDue();
    const interval = setInterval(checkDue, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [router]);

  return (
    <div className="rounded-xl border border-white/10 bg-surface p-8 text-center">
      <div className="mx-auto mb-4 h-3 w-3 animate-pulse rounded-full bg-gold" />
      <p className="text-sm text-foreground/80">{status}</p>
      <p className="mt-2 text-xs text-foreground/40">
        Mantén esta pestaña abierta en la caja — al imprimirse un pedido, volverá automáticamente aquí en espera del siguiente.
      </p>
    </div>
  );
}
