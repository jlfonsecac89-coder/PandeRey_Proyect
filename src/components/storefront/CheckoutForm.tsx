"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Store,
  Truck,
  MapPin,
  CreditCard,
  Landmark,
  ShoppingBag,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { useCart } from "@/lib/cart/CartContext";
import { cartItemUnitPrice } from "@/lib/cart/types";
import { formatCLP, splitIva } from "@/lib/format";
import { RegionComunaFields } from "./RegionComunaFields";
import { CampaignPickupPicker } from "./CampaignPickupPicker";
import type { CheckoutCampaign } from "@/lib/campaigns/types";
import { type BusinessHours } from "@/lib/stores/schedule";
import {
  createCheckoutPreference,
  previewShipping,
  saveAddress,
  getScheduleOptions,
  previewCoupon,
  type CheckoutState,
  type ShippingPreviewState,
  type ScheduleDayOption,
  type ScheduleSlot,
  type CouponPreviewResult,
} from "@/lib/checkout/actions";

type Address = {
  id: string;
  label: string | null;
  calle: string;
  numero: string;
  comuna: string;
  ciudad: string;
  region: string;
  housing_type: string | null;
  depto_numero: string | null;
};

type StoreOption = {
  id: string;
  name: string;
  contact_address: string | null;
  min_order_amount: number | null;
  free_shipping_min_amount: number | null;
  business_hours: BusinessHours;
};

const inputClass =
  "w-full rounded-xl border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[13px] text-[#FFFFFF] placeholder:text-[#A8A095] outline-none transition focus:border-[#D4AF37]";

const publicProductBaseUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images`;

function groupSlotsByPeriod(slots: ScheduleSlot[]): { label: string; slots: ScheduleSlot[] }[] {
  const groups = [
    { label: "Mañana (antes de las 13:00)", from: 0, to: 13 * 60 },
    { label: "Tarde (13:00 a 18:00)", from: 13 * 60, to: 18 * 60 },
    { label: "Noche (después de las 18:00)", from: 18 * 60, to: 24 * 60 },
  ];
  return groups
    .map((g) => ({
      label: g.label,
      slots: slots.filter((s) => {
        const [h, m] = s.time.split(":").map(Number);
        const minutes = h * 60 + m;
        return minutes >= g.from && minutes < g.to;
      }),
    }))
    .filter((g) => g.slots.length > 0);
}

export function CheckoutForm({
  customer,
  addresses,
  stores,
  deliveryEnabled,
  bankTransferEnabled,
  campaigns,
}: {
  customer?: { name: string; phone: string | null };
  addresses: Address[];
  stores: StoreOption[];
  deliveryEnabled: boolean;
  bankTransferEnabled: boolean;
  campaigns: CheckoutCampaign[];
}) {
  const router = useRouter();
  const { items, hydrated, subtotal, setQuantity, removeItem, clear } = useCart();
  const [couponCode, setCouponCode] = useState("");
  const [couponPreview, setCouponPreview] = useState<CouponPreviewResult>(null);
  const [couponPreviewLoading, setCouponPreviewLoading] = useState(false);

  useEffect(() => {
    if (hydrated && items.length === 0) router.replace("/carrito");
  }, [hydrated, items.length, router]);

  const [deliveryMethod, setDeliveryMethod] = useState<"pickup" | "shipping">("pickup");
  const [storeId, setStoreId] = useState(stores[0]?.id ?? "");
  const [addressId, setAddressId] = useState(addresses[0]?.id ?? "");
  const [addingAddress, setAddingAddress] = useState(addresses.length === 0);
  const [housingType, setHousingType] = useState<"casa" | "departamento">("casa");
  const [paymentMethod, setPaymentMethod] = useState<"mercadopago" | "in_store" | "bank_transfer">("mercadopago");

  const [scheduleDays, setScheduleDays] = useState<ScheduleDayOption[]>([]);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [selectedDayIso, setSelectedDayIso] = useState("");
  const [selectedSlotIso, setSelectedSlotIso] = useState("");

  const campaign = campaigns.find((c) => items.some((i) => i.productId === c.productId)) ?? null;
  const campaignMixed = !!campaign && items.some((i) => i.productId !== campaign.productId);
  const campaignUnits = items.reduce((sum, i) => sum + i.quantity, 0);
  const [campaignQty, setCampaignQty] = useState<Record<string, number>>({});
  const campaignAssigned = Object.values(campaignQty).reduce((sum, q) => sum + q, 0);

  useEffect(() => {
    if (addresses.length > 0 && !addresses.some((a) => a.id === addressId)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAddressId(addresses[0].id);
    }
  }, [addresses, addressId]);

  const [addressState, addressAction, addressPending] = useActionState<CheckoutState, FormData>(
    saveAddress,
    null,
  );
  const [shippingState, shippingAction, shippingPending] = useActionState<
    ShippingPreviewState,
    FormData
  >(previewShipping, null);
  const [checkoutState, checkoutAction, checkoutPending] = useActionState<CheckoutState, FormData>(
    createCheckoutPreference,
    null,
  );

  useEffect(() => {
    if (addressState?.success) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAddingAddress(false);
      if (addressState.addressId) {
        setAddressId(addressState.addressId);
      }
      router.refresh();
    }
  }, [addressState, router]);

  useEffect(() => {
    if (!deliveryEnabled || !storeId || !addressId) return;
    const fd = new FormData();
    fd.set("store_id", storeId);
    fd.set("delivery_method", "shipping");
    fd.set("address_id", addressId);
    fd.set("subtotal", String(subtotal));
    startTransition(() => shippingAction(fd));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deliveryEnabled, storeId, addressId, subtotal]);

  useEffect(() => {
    if (!storeId) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setScheduleLoading(true);
    setSelectedDayIso("");
    setSelectedSlotIso("");
    getScheduleOptions(storeId, deliveryMethod).then((days) => {
      if (cancelled) return;
      setScheduleDays(days);
      setSelectedDayIso(days[0]?.dateIso ?? "");
      setScheduleLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [storeId, deliveryMethod]);

  useEffect(() => {
    if (!couponCode.trim()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCouponPreview(null);
      setCouponPreviewLoading(false);
      return;
    }
    let cancelled = false;
    setCouponPreviewLoading(true);
    const timeout = setTimeout(() => {
      previewCoupon(
        couponCode,
        subtotal,
        items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: cartItemUnitPrice(item),
        })),
      )
        .then((result) => {
          if (cancelled) return;
          setCouponPreview(result);
          setCouponPreviewLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          setCouponPreview({ ok: false, error: "No pudimos validar el cupón. Prueba de nuevo." });
          setCouponPreviewLoading(false);
        });
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [couponCode, subtotal]);

  const selectedStore = stores.find((s) => s.id === storeId) ?? null;
  const selectedDay = scheduleDays.find((d) => d.dateIso === selectedDayIso) ?? null;
  const canLeavePrograma = campaign
    ? !campaignMixed && campaignUnits > 0 && campaignAssigned === campaignUnits
    : !!selectedSlotIso;
  const shippingQuote = shippingState && "ok" in shippingState ? shippingState : null;
  const shippingError = shippingState && "error" in shippingState ? shippingState.error : null;
  const shippingCost = shippingQuote?.shippingCost ?? 0;
  const shippingKnown = deliveryMethod === "pickup" || !!shippingQuote;
  const totalBeforeDiscounts = subtotal + (deliveryMethod === "shipping" ? shippingCost : 0);
  const couponDiscount = couponPreview?.ok ? couponPreview.discountClp : 0;
  const total = Math.max(totalBeforeDiscounts - couponDiscount, 0);

  const minOrderMissing =
    selectedStore?.min_order_amount != null && subtotal < selectedStore.min_order_amount;
  const canSubmit =
    !!storeId &&
    !minOrderMissing &&
    canLeavePrograma &&
    !campaignMixed &&
    (deliveryMethod === "pickup" || (!!addressId && !addingAddress && !!shippingQuote && !shippingError));

  if (!hydrated || items.length === 0) return null;

  const displayTotal = shippingKnown ? total : Math.max(subtotal - couponDiscount, 0);

  return (
    <div className="grid gap-6 md:grid-cols-12">
      {/* Columna izquierda: 3 secciones compactas visibles */}
      <div className="min-w-0 space-y-4 md:col-span-7">
        {/* 1. Tus datos */}
        <section className="rounded-2xl border border-[#2E2820] bg-[#141412] p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[14.5px] font-semibold text-[#FFFFFF]">1. Tus datos para el retiro</h2>
            <span className="rounded-full bg-[#D4AF37]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#D4AF37]">
              Sesión iniciada
            </span>
          </div>
          <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] px-3.5 py-2.5">
            <p className="text-[13.5px] font-semibold text-[#FFFFFF]">
              {customer?.name || "Cliente Pan de Rey"}
            </p>
            <p className="mt-0.5 text-[12px] text-[#A8A095]">
              {customer?.phone ? `Teléfono: ${customer.phone}` : "Retiro con código de confirmación"}
            </p>
          </div>
        </section>

        {/* 2. Sucursal, entrega, fecha y hora */}
        <section className="space-y-4 rounded-2xl border border-[#2E2820] bg-[#141412] p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[14.5px] font-semibold text-[#FFFFFF]">
              2. Sucursal, entrega, fecha y hora
            </h2>
            <span className="text-[11.5px] text-[#D4AF37]">
              {deliveryMethod === "pickup" ? "Retiro en tienda · sin costo" : "Despacho a domicilio"}
            </span>
          </div>

          {/* Sucursal */}
          <div>
            <p className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-[#A8A095]">
              Sucursal
            </p>
            {stores.length === 0 ? (
              <p className="text-sm text-red-400">
                No hay sucursales activas todavía — no se puede continuar con el checkout.
              </p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {stores.map((store) => {
                  const active = storeId === store.id;
                  return (
                    <button
                      key={store.id}
                      type="button"
                      onClick={() => setStoreId(store.id)}
                      aria-pressed={active}
                      className={`rounded-xl border p-3.5 text-left transition-colors ${
                        active
                          ? "border-[#D4AF37] bg-[#D4AF37] text-[#0B0B0B]"
                          : "border-[#2E2820] bg-[#0B0B0B] text-[#F5F1E6] hover:border-[#D4AF37]/60"
                      }`}
                    >
                      <span className="block text-[14px] font-semibold">{store.name}</span>
                      {store.contact_address && (
                        <span
                          className={`mt-0.5 block text-[12px] ${
                            active ? "text-[#0B0B0B]/80" : "text-[#A8A095]"
                          }`}
                        >
                          {store.contact_address}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Método de entrega */}
          <div>
            <p className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-[#A8A095]">
              Método de entrega
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDeliveryMethod("pickup")}
                aria-pressed={deliveryMethod === "pickup"}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                  deliveryMethod === "pickup"
                    ? "border-[#D4AF37] bg-[#D4AF37]/10 text-[#FFFFFF] ring-1 ring-[#D4AF37]"
                    : "border-[#2E2820] bg-[#0B0B0B] text-[#F5F1E6] hover:border-[#D4AF37]/60"
                }`}
              >
                <Store
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    deliveryMethod === "pickup" ? "text-[#D4AF37]" : "text-[#A8A095]"
                  }`}
                />
                <span>
                  <span className="block text-[14px] font-semibold">Retiro en tienda</span>
                  <span className="block text-[12px] text-[#A8A095]">Sin costo de envío</span>
                </span>
              </button>

              {deliveryEnabled ? (
                <button
                  type="button"
                  onClick={() => {
                    setDeliveryMethod("shipping");
                    if (paymentMethod === "in_store") setPaymentMethod("mercadopago");
                  }}
                  aria-pressed={deliveryMethod === "shipping"}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                    deliveryMethod === "shipping"
                      ? "border-[#D4AF37] bg-[#D4AF37]/10 text-[#FFFFFF] ring-1 ring-[#D4AF37]"
                      : "border-[#2E2820] bg-[#0B0B0B] text-[#F5F1E6] hover:border-[#D4AF37]/60"
                  }`}
                >
                  <Truck
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      deliveryMethod === "shipping" ? "text-[#D4AF37]" : "text-[#A8A095]"
                    }`}
                  />
                  <span>
                    <span className="block text-[14px] font-semibold">Despacho a domicilio</span>
                    <span className="block text-[12px] text-[#A8A095]">Calculado según dirección</span>
                  </span>
                </button>
              ) : (
                <div className="flex cursor-not-allowed items-start gap-3 rounded-xl border border-dashed border-[#2E2820] bg-[#0B0B0B]/50 p-3.5 text-left text-[#A8A095]">
                  <Truck className="mt-0.5 h-5 w-5 shrink-0 opacity-50" />
                  <span>
                    <span className="block text-[14px] font-medium">Despacho a domicilio</span>
                    <span className="block text-[12px]">No disponible por ahora</span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {minOrderMissing && selectedStore?.min_order_amount != null && (
            <p className="rounded-xl border border-red-500/30 bg-red-950/30 px-4 py-2.5 text-[13px] text-red-300">
              El pedido mínimo para {selectedStore.name} es {formatCLP(selectedStore.min_order_amount)}.
            </p>
          )}

          {/* Dirección (solo si deliveryMethod === "shipping") */}
          {deliveryMethod === "shipping" && (
            <div className="space-y-3 border-t border-[#2E2820] pt-4">
              <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#A8A095]">
                <MapPin className="h-4 w-4 text-[#D4AF37]" />
                Dirección de despacho
              </p>

              {!addingAddress && addresses.length > 0 && (
                <div className="space-y-2">
                  {addresses.map((addr) => (
                    <label
                      key={addr.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${
                        addressId === addr.id
                          ? "border-[#D4AF37] bg-[#D4AF37]/10 text-[#FFFFFF]"
                          : "border-[#2E2820] bg-[#0B0B0B] text-[#F5F1E6] hover:border-[#D4AF37]/60"
                      }`}
                    >
                      <input
                        type="radio"
                        name="address_radio"
                        className="accent-[#D4AF37]"
                        checked={addressId === addr.id}
                        onChange={() => setAddressId(addr.id)}
                      />
                      <span>
                        {addr.label && <span className="font-semibold text-[#D4AF37]">{addr.label}: </span>}
                        {addr.calle} {addr.numero}
                        {addr.housing_type === "departamento" && addr.depto_numero
                          ? `, depto. ${addr.depto_numero}`
                          : ""}
                        , {addr.comuna}, {addr.ciudad}
                      </span>
                    </label>
                  ))}
                  <button
                    type="button"
                    onClick={() => setAddingAddress(true)}
                    className="text-xs font-medium text-[#D4AF37] underline underline-offset-4"
                  >
                    + Agregar otra dirección
                  </button>
                </div>
              )}

              {addingAddress && (
                <form action={addressAction} className="space-y-3 rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4">
                  {addressState?.error && <p className="text-sm text-red-300">{addressState.error}</p>}
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      name="label"
                      placeholder="Nombre de la dirección (ej. Casa)"
                      className={`col-span-2 ${inputClass}`}
                    />
                    <div className="col-span-2 flex gap-4 text-sm text-[#F5F1E6]">
                      <label className="flex items-center gap-1.5">
                        <input
                          type="radio"
                          name="housing_type"
                          value="casa"
                          className="accent-[#D4AF37]"
                          checked={housingType === "casa"}
                          onChange={() => setHousingType("casa")}
                        />
                        Casa
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input
                          type="radio"
                          name="housing_type"
                          value="departamento"
                          className="accent-[#D4AF37]"
                          checked={housingType === "departamento"}
                          onChange={() => setHousingType("departamento")}
                        />
                        Departamento
                      </label>
                    </div>
                    <input name="calle" placeholder="Calle" required className={inputClass} />
                    <input name="numero" placeholder="Número" required className={inputClass} />
                    {housingType === "departamento" && (
                      <input
                        name="depto_numero"
                        placeholder="N.º de departamento"
                        required
                        className={`col-span-2 ${inputClass}`}
                      />
                    )}
                    <RegionComunaFields />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={addressPending}
                      className="rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-semibold text-[#0B0B0B] hover:bg-[#E0BE52] disabled:opacity-50"
                    >
                      {addressPending ? "Ubicando..." : "Guardar dirección"}
                    </button>
                    {addresses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAddingAddress(false)}
                        className="rounded-full border border-[#2E2820] px-4 py-2 text-xs text-[#A8A095] hover:text-[#FFFFFF]"
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </form>
              )}

              <div className="rounded-xl border border-[#2E2820] bg-[#0B0B0B] px-3.5 py-2.5 text-xs">
                {shippingPending && <span className="text-[#A8A095]">Verificando cobertura...</span>}
                {shippingQuote && (
                  <span className="text-[#D4AF37]">
                    Envío {formatCLP(shippingQuote.shippingCost)}
                    {shippingQuote.distanceKm != null ? ` · ${shippingQuote.distanceKm.toFixed(1)} km` : ""}
                  </span>
                )}
                {shippingError && (
                  <p className="text-red-300">
                    {shippingError}{" "}
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod("pickup")}
                      className="underline hover:text-[#D4AF37]"
                    >
                      Cambiar a retiro en tienda
                    </button>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Fecha y horario (o CampaignPickupPicker) */}
          <div className="border-t border-[#2E2820] pt-4">
            {campaign ? (
              <div>
                <p className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-[#A8A095]">
                  Días de retiro · {campaign.name}
                </p>
                {campaignMixed ? (
                  <p className="text-sm text-red-300">
                    {campaign.name} se compra en un pedido aparte. Vuelve al carrito, saca los otros productos y
                    compra esos después.
                  </p>
                ) : (
                  <CampaignPickupPicker
                    campaign={campaign}
                    totalUnits={campaignUnits}
                    value={campaignQty}
                    onChange={setCampaignQty}
                  />
                )}
              </div>
            ) : (
              <div>
                <p className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-[#A8A095]">
                  {deliveryMethod === "pickup" ? "Fecha y hora de retiro" : "Fecha y hora de despacho"}
                </p>
                {scheduleLoading && (
                  <p className="text-xs text-[#A8A095]">Cargando horarios disponibles...</p>
                )}
                {!scheduleLoading && scheduleDays.length === 0 && (
                  <p className="text-xs text-red-300">
                    Esta sucursal no tiene horario de {deliveryMethod === "pickup" ? "retiro" : "despacho"}{" "}
                    configurado — no se puede agendar todavía.
                  </p>
                )}
                {!scheduleLoading && scheduleDays.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {scheduleDays.map((d) => {
                        const active = selectedDayIso === d.dateIso;
                        return (
                          <button
                            key={d.dateIso}
                            type="button"
                            onClick={() => {
                              setSelectedDayIso(d.dateIso);
                              setSelectedSlotIso("");
                            }}
                            className={`rounded-full border px-4 py-2 text-xs font-medium capitalize transition ${
                              active
                                ? "border-[#D4AF37] bg-[#D4AF37] font-semibold text-[#0B0B0B]"
                                : "border-[#2E2820] bg-[#0B0B0B] text-[#F5F1E6] hover:border-[#D4AF37]/60"
                            }`}
                          >
                            {d.label}
                          </button>
                        );
                      })}
                    </div>

                    {selectedDay && (
                      <div>
                        <label htmlFor="slot_select" className="mb-1.5 block text-xs text-[#A8A095]">
                          Horario disponible (bloques de 15 min)
                        </label>
                        <select
                          id="slot_select"
                          value={selectedSlotIso}
                          onChange={(e) => setSelectedSlotIso(e.target.value)}
                          className={inputClass}
                        >
                          <option value="" disabled>
                            Elige un horario...
                          </option>
                          {groupSlotsByPeriod(selectedDay.slots).map((group) => (
                            <optgroup key={group.label} label={group.label}>
                              {group.slots.map((slot) => (
                                <option key={slot.iso} value={slot.iso} disabled={!slot.available}>
                                  {slot.time}
                                  {slot.reason === "full" ? " — completo" : ""}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                        {selectedDay.slots.every((s) => !s.available) && (
                          <p className="mt-1.5 text-xs text-red-300">
                            No quedan horarios disponibles ese día — prueba otro.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* 3. Medio de pago */}
        <section className="rounded-2xl border border-[#2E2820] bg-[#141412] p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[14.5px] font-semibold text-[#FFFFFF]">3. Medio de pago</h2>
            <span className="text-[11.5px] text-[#A8A095]">Elige cómo pagar</span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {(
              [
                {
                  value: "mercadopago" as const,
                  Icon: CreditCard,
                  title: "Mercado Pago",
                  desc: "Pago inmediato con tarjeta o débito.",
                  visible: true,
                },
                {
                  value: "in_store" as const,
                  Icon: Store,
                  title: "Pago en local",
                  desc: "Pagas al retirar. Queda pendiente de confirmación.",
                  visible: deliveryMethod === "pickup",
                },
                {
                  value: "bank_transfer" as const,
                  Icon: Landmark,
                  title: "Transferencia / WhatsApp",
                  desc: "Coordinas el pago por WhatsApp.",
                  visible: bankTransferEnabled,
                },
              ]
            )
              .filter((opt) => opt.visible)
              .map(({ value, Icon, title, desc }) => {
                const selected = paymentMethod === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setPaymentMethod(value)}
                    aria-pressed={selected}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                      selected
                        ? "border-[#D4AF37] bg-[#D4AF37]/10 text-[#FFFFFF] ring-1 ring-[#D4AF37]"
                        : "border-[#2E2820] bg-[#0B0B0B] text-[#F5F1E6] hover:border-[#D4AF37]/60"
                    }`}
                  >
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${selected ? "text-[#D4AF37]" : "text-[#A8A095]"}`} />
                    <span>
                      <span className="block text-[13.5px] font-semibold">{title}</span>
                      <span className="mt-0.5 block text-[11.5px] text-[#A8A095]">{desc}</span>
                    </span>
                  </button>
                );
              })}
          </div>
        </section>
      </div>

      {/* Columna derecha: Resumen de compra compacto (como maqueta Modern) */}
      <aside className="min-w-0 md:col-span-5">
        <div className="space-y-4 rounded-2xl border border-[#2E2820] bg-[#141412] p-5 md:sticky md:top-24">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[17px] font-semibold text-[#FFFFFF]">Resumen de compra</h2>
            <button
              type="button"
              onClick={clear}
              className="rounded-full border border-[#2E2820] px-3 py-1 text-[11.5px] font-medium text-[#A8A095] transition-colors hover:border-[#D4AF37] hover:text-[#FFFFFF]"
            >
              Vaciar
            </button>
          </div>

          <ul className="divide-y divide-[#2E2820] border-y border-[#2E2820]">
            {items.map((item) => {
              const lineTotal = cartItemUnitPrice(item) * item.quantity;
              const { neto } = splitIva(lineTotal);
              return (
                <li key={item.key} className="flex items-center gap-3 py-2.5">
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-[#2E2820] bg-[#0B0B0B]">
                    {item.imagePath ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`${publicProductBaseUrl}/${item.imagePath}`}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#D4AF37]/40">
                        <ShoppingBag className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-[#FFFFFF]">{item.name}</p>
                    {item.options.length > 0 && (
                      <p className="truncate text-[11px] text-[#A8A095]">
                        {item.options.map((o) => o.optionValueName).join(", ")}
                      </p>
                    )}
                    <div className="mt-1 flex items-center gap-2">
                      <div className="inline-flex items-center rounded-full border border-[#2E2820] bg-[#0B0B0B]">
                        <button
                          type="button"
                          onClick={() => setQuantity(item.key, item.quantity - 1)}
                          aria-label={`Quitar uno de ${item.name}`}
                          className="h-5 w-5 text-[12px] text-[#F5F1E6] hover:text-[#D4AF37]"
                        >
                          −
                        </button>
                        <span className="w-5 text-center text-[11.5px] font-semibold text-[#D4AF37] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity(item.key, item.quantity + 1)}
                          aria-label={`Agregar uno de ${item.name}`}
                          className="h-5 w-5 text-[12px] text-[#F5F1E6] hover:text-[#D4AF37]"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="text-[11px] text-[#A8A095] hover:text-red-400"
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                  <div className="shrink-0 text-right leading-tight">
                    <span className="block text-[13px] font-semibold text-[#FFFFFF] tabular-nums">
                      {formatCLP(neto)}
                    </span>
                    <span className="text-[10px] text-[#A8A095]">+ IVA</span>
                  </div>
                </li>
              );
            })}
          </ul>

          <div>
            <label htmlFor="coupon" className="mb-1 flex items-center gap-1.5 text-[11.5px] text-[#A8A095]">
              <Tag className="h-3 w-3 text-[#D4AF37]" />
              Código de cupón (opcional)
            </label>
            <input
              id="coupon"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="Ej. NAVIDAD10"
              className={`uppercase ${inputClass}`}
            />
            {couponPreviewLoading && (
              <p className="mt-1 text-[11.5px] text-[#A8A095]">Verificando cupón...</p>
            )}
            {!couponPreviewLoading && couponPreview?.ok && (
              <p className="mt-1 text-[11.5px] text-[#D4AF37]">
                Cupón aplicado: -{formatCLP(couponPreview.discountClp)}
              </p>
            )}
            {!couponPreviewLoading && couponPreview && !couponPreview.ok && (
              <p className="mt-1 text-[11.5px] text-red-300">{couponPreview.error}</p>
            )}
          </div>

          <div className="space-y-1 border-t border-[#2E2820] pt-3 text-[13px]">
            <div className="flex justify-between text-[#A8A095]">
              <span>Neto</span>
              <span className="text-[#F5F1E6] tabular-nums">{formatCLP(splitIva(subtotal).neto)}</span>
            </div>
            <div className="flex justify-between text-[#A8A095]">
              <span>IVA (19%)</span>
              <span className="text-[#F5F1E6] tabular-nums">{formatCLP(splitIva(subtotal).iva)}</span>
            </div>
            {deliveryMethod === "shipping" && shippingKnown && (
              <div className="flex justify-between text-[#A8A095]">
                <span>Envío</span>
                <span className="text-[#F5F1E6] tabular-nums">{formatCLP(shippingCost)}</span>
              </div>
            )}
            <div className="flex justify-between font-medium text-[#FFFFFF]">
              <span>Subtotal</span>
              <span className="tabular-nums">
                {formatCLP(subtotal + (deliveryMethod === "shipping" && shippingKnown ? shippingCost : 0))}
              </span>
            </div>
            {couponPreview?.ok && (
              <div className="flex justify-between text-[#D4AF37]">
                <span>Descuento ({couponCode.trim().toUpperCase()})</span>
                <span className="tabular-nums">-{formatCLP(couponPreview.discountClp)}</span>
              </div>
            )}
          </div>

          <div className="flex items-baseline justify-between border-t border-[#2E2820] pt-3">
            <span className="text-[14.5px] font-semibold text-[#FFFFFF]">Total</span>
            <div className="text-right">
              <span className="font-display text-xl font-semibold text-[#D4AF37] tabular-nums">
                {formatCLP(displayTotal)}
              </span>
              <p className="text-[10.5px] text-[#A8A095]">IVA incluido</p>
            </div>
          </div>

          <form action={checkoutAction} className="space-y-2.5">
            <input type="hidden" name="cart_items" value={JSON.stringify(items)} />
            <input type="hidden" name="delivery_method" value={deliveryMethod} />
            <input type="hidden" name="store_id" value={storeId} />
            <input type="hidden" name="address_id" value={deliveryMethod === "shipping" ? addressId : ""} />
            <input type="hidden" name="scheduled_at" value={campaign ? "" : selectedSlotIso} />
            {campaign && (
              <input
                type="hidden"
                name="campaign_pickups"
                value={JSON.stringify(
                  Object.entries(campaignQty).map(([dateId, quantity]) => ({ dateId, quantity })),
                )}
              />
            )}
            <input type="hidden" name="coupon_code" value={couponCode} />
            <input type="hidden" name="payment_method" value={paymentMethod} />

            {checkoutState?.error && (
              <p className="rounded-xl border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs text-red-300">
                {checkoutState.error}
              </p>
            )}

            {!canLeavePrograma && !campaignMixed && (
              <p className="text-center text-[11.5px] text-[#A8A095]">
                {campaign
                  ? "Distribuye todas las unidades en los días de retiro para continuar."
                  : "Elige un horario de retiro en el paso 2 para habilitar el pago."}
              </p>
            )}

            <button
              type="submit"
              disabled={checkoutPending || !canSubmit}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[#D4AF37] px-5 text-[14px] font-semibold text-[#0B0B0B] transition-colors hover:bg-[#E0BE52] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {checkoutPending
                ? paymentMethod === "in_store"
                  ? "Registrando pedido..."
                  : paymentMethod === "bank_transfer"
                    ? "Redirigiendo a WhatsApp..."
                    : "Redirigiendo a Mercado Pago..."
                : paymentMethod === "in_store"
                  ? `Confirmar pedido · Pago en local (${formatCLP(displayTotal)}) →`
                  : paymentMethod === "bank_transfer"
                    ? `Confirmar ${formatCLP(displayTotal)} por WhatsApp →`
                    : `Pagar ${formatCLP(displayTotal)} con Mercado Pago →`}
            </button>
          </form>

          <p className="flex items-center justify-center gap-1.5 text-center text-[11.5px] text-[#A8A095]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37]" />
            {paymentMethod === "in_store"
              ? "Pedido queda pendiente de confirmación de pago en tienda"
              : paymentMethod === "bank_transfer"
                ? "Coordinas el pago directo con la tienda por WhatsApp"
                : "Pago procesado de forma segura por Mercado Pago"}
          </p>
        </div>
      </aside>
    </div>
  );
}
