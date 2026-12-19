"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/lib/cart/CartContext";
import { cartItemUnitPrice } from "@/lib/cart/types";
import { formatCLP } from "@/lib/format";

export default function CarritoPage() {
  const { items, hydrated, setQuantity, removeItem, clear, subtotal, itemCount } = useCart();

  if (!hydrated) return null;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Tu pedido</p>
        <h1 className="mt-2 font-display text-3xl font-medium text-white">Tu carrito está vacío</h1>
        <p className="mt-2 text-sm text-[#B2A996]">Todavía no agregaste productos de nuestro obrador.</p>
        <Link
          href="/tienda"
          className="mt-6 inline-block rounded-full bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#0B0B0B] transition hover:bg-[#E2C15A]"
        >
          Explorar la tienda →
        </Link>
      </div>
    );
  }

  const neto = Math.round(subtotal / 1.19);
  const iva = subtotal - neto;

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Paso 1 de 2</p>
          <h1 className="mt-1 font-display text-3xl font-medium text-white">Resumen de compra</h1>
        </div>
        <button
          type="button"
          onClick={clear}
          className="rounded-full border border-[#2E2820] px-4 py-1.5 text-xs text-[#B2A996] transition hover:border-[#D4AF37] hover:text-white"
        >
          Vaciar carrito
        </button>
      </div>

      <div className="mt-6 rounded-2xl border border-[#2E2820] bg-[#141412] p-5 sm:p-6">
        <ul className="divide-y divide-[#2E2820]">
          {items.map((item) => (
            <li key={item.key} className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
              <div className="min-w-[180px] flex-1">
                <Link href={`/tienda/${item.slug}`} className="text-sm font-semibold text-white hover:text-[#D4AF37]">
                  {item.name}
                </Link>
                {item.options.length > 0 && (
                  <p className="mt-0.5 text-xs text-[#B2A996]">
                    {item.options.map((o) => o.optionValueName).join(" · ")}
                  </p>
                )}
                <div className="mt-2.5 flex items-center gap-3">
                  <div className="inline-flex items-center rounded-full border border-[#2E2820] bg-[#0B0B0B] px-1.5 py-0.5">
                    <button
                      type="button"
                      aria-label={`Quitar 1 ${item.name}`}
                      onClick={() => setQuantity(item.key, item.quantity - 1)}
                      className="p-1.5 text-[#B2A996] hover:text-[#D4AF37]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-7 text-center text-xs font-semibold text-white">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Agregar 1 ${item.name}`}
                      onClick={() => setQuantity(item.key, item.quantity + 1)}
                      className="p-1.5 text-[#B2A996] hover:text-[#D4AF37]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.key)}
                    className="inline-flex items-center gap-1 text-xs text-[#B2A996] hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Quitar
                  </button>
                </div>
              </div>
              <div className="text-right">
                <p className="text-base font-semibold text-[#D4AF37]">
                  {formatCLP(cartItemUnitPrice(item) * item.quantity)}
                </p>
                <p className="text-[11px] text-[#78716C]">{formatCLP(cartItemUnitPrice(item))} c/u · IVA incl.</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-6 space-y-2 border-t border-[#2E2820] pt-5 text-sm">
          <div className="flex justify-between text-[#B2A996]">
            <span>Neto</span>
            <span>{formatCLP(neto)}</span>
          </div>
          <div className="flex justify-between text-[#B2A996]">
            <span>IVA (19%)</span>
            <span>{formatCLP(iva)}</span>
          </div>
          <div className="flex justify-between text-[#B2A996]">
            <span>Subtotal ({itemCount} unid.)</span>
            <span>{formatCLP(subtotal)}</span>
          </div>
          <div className="flex justify-between border-t border-[#2E2820] pt-3 text-lg font-semibold text-white">
            <span>Total</span>
            <span className="text-[#D4AF37]">{formatCLP(subtotal)}</span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/tienda" className="text-sm font-medium text-[#B2A996] hover:text-[#D4AF37]">
          ← Seguir comprando
        </Link>
        <Link
          href="/checkout"
          className="rounded-full bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#0B0B0B] transition hover:bg-[#E2C15A]"
        >
          Continuar al checkout →
        </Link>
      </div>
    </div>
  );
}
