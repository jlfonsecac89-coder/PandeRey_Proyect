"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useCart } from "@/lib/cart/CartContext";
import { cartItemUnitPrice } from "@/lib/cart/types";
import { formatCLP } from "@/lib/format";
import { ShoppingBag, X } from "lucide-react";

const publicProductBaseUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images`;

export function CartDrawer() {
  const { items, hydrated, setQuantity, removeItem, clear, subtotal, itemCount, isOpen, closeCart } = useCart();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, closeCart]);

  if (!hydrated) return null;

  return (
    <>
      <div
        className={`fixed inset-0 z-50 bg-black/75 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={closeCart}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label="Tu pedido"
        aria-hidden={!isOpen}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-[420px] flex-col border-l border-[#2E2820] bg-[#0B0B0B] text-[#F5F1E6] shadow-2xl transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#2E2820] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#D4AF37]" />
            <div>
              <p className="font-display text-lg font-semibold text-[#FFFFFF]">Tu pedido</p>
              <p className="text-[11.5px] text-[#A8A095]">
                {itemCount} {itemCount === 1 ? "producto" : "productos"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {items.length > 0 && (
              <button
                type="button"
                onClick={clear}
                className="rounded-full border border-[#2E2820] px-3 py-1 text-[11.5px] text-[#A8A095] transition-colors hover:border-red-500/40 hover:text-red-300"
              >
                Vaciar
              </button>
            )}
            <button
              type="button"
              onClick={closeCart}
              aria-label="Cerrar pedido"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#2E2820] text-[#F5F1E6] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#2E2820] bg-[#141412] text-[#D4AF37]/70">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <div>
              <p className="font-display text-lg font-medium text-[#FFFFFF]">Tu pedido está vacío</p>
              <p className="mt-1 text-[13px] text-[#A8A095]">Explora panes, pastelería y campaña Navidad.</p>
            </div>
            <Link
              href="/tienda"
              onClick={closeCart}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#D4AF37] px-6 text-[13.5px] font-semibold text-[#0B0B0B] transition-colors hover:bg-[#E0BE52]"
            >
              Explorar la tienda
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {items.map((item) => (
                <li
                  key={item.key}
                  className="flex gap-3.5 rounded-2xl border border-[#2E2820] bg-[#141412] p-3"
                >
                  <div className="h-18 w-18 shrink-0 overflow-hidden rounded-xl border border-[#2E2820] bg-[#0B0B0B]">
                    {item.imagePath ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`${publicProductBaseUrl}/${item.imagePath}`}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#D4AF37]/40">
                        <ShoppingBag className="h-6 w-6" />
                      </div>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-[14px] font-semibold text-[#FFFFFF]">{item.name}</p>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        aria-label="Quitar del pedido"
                        className="shrink-0 text-[#A8A095] transition-colors hover:text-red-400"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    {item.options.length > 0 && (
                      <p className="mt-0.5 truncate text-[12px] text-[#A8A095]">
                        {item.options.map((o) => o.optionValueName).join(", ")}
                      </p>
                    )}
                    {item.customizationNote && (
                      <p className="mt-0.5 truncate text-[11.5px] italic text-[#A8A095]/85">
                        {item.customizationNote}
                      </p>
                    )}
                    <div className="mt-auto flex items-center justify-between pt-2.5">
                      <div className="inline-flex h-8 items-center rounded-full border border-[#2E2820] bg-[#0B0B0B] px-1">
                        <button
                          type="button"
                          onClick={() => setQuantity(item.key, item.quantity - 1)}
                          aria-label="Restar unidad"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[14px] font-semibold text-[#F5F1E6] transition-colors hover:bg-[#D4AF37] hover:text-[#0B0B0B]"
                        >
                          −
                        </button>
                        <span className="w-6 text-center text-[13px] font-semibold text-[#D4AF37] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity(item.key, item.quantity + 1)}
                          aria-label="Sumar unidad"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[14px] font-semibold text-[#F5F1E6] transition-colors hover:bg-[#D4AF37] hover:text-[#0B0B0B]"
                        >
                          +
                        </button>
                      </div>
                      <p className="text-[14px] font-semibold text-[#D4AF37] tabular-nums">
                        {formatCLP(cartItemUnitPrice(item) * item.quantity)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-[#2E2820] bg-[#141412] px-5 py-4">
              <div className="flex items-center justify-between">
                <span className="text-[13.5px] text-[#A8A095]">Subtotal</span>
                <span className="font-display text-xl font-semibold text-[#D4AF37] tabular-nums">
                  {formatCLP(subtotal)}
                </span>
              </div>
              <p className="mt-1 text-[11.5px] text-[#A8A095]">
                Retiro en tienda sin costo · Desglose de IVA en el carrito y checkout.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[#D4AF37] px-5 text-[14px] font-semibold text-[#0B0B0B] transition-colors hover:bg-[#E0BE52]"
                >
                  Finalizar compra →
                </Link>
                <Link
                  href="/carrito"
                  onClick={closeCart}
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-full border border-[#2E2820] px-5 text-[13px] font-medium text-[#F5F1E6] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37]"
                >
                  Ver carrito completo
                </Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
