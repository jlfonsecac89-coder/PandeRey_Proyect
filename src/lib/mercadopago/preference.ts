import "server-only";
import { Preference } from "mercadopago";
import { getMercadoPagoClient } from "./client";
import { getSiteUrl } from "@/lib/site-url";

export type PreferenceItemInput = {
  id: string;
  title: string;
  quantity: number;
  unit_price: number;
};

// La API de preferencias de Mercado Pago rechaza cualquier ítem con
// unit_price negativo (error genérico al crear la preferencia) — así que un
// cupón/canje de puntos (sección 14) no puede representarse como un ítem
// "descuento" en negativo. En vez de eso, el descuento se prorratea entre
// los ítems reales según su peso en el total, para que la suma que ve
// Mercado Pago siga dando exactamente `orders.total`. El último ítem se
// lleva lo que sobre del redondeo, para no dejar 1-2 pesos sin descontar.
function applyProportionalDiscount(
  items: PreferenceItemInput[],
  discountTotal: number,
): PreferenceItemInput[] {
  const grossTotal = items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  if (discountTotal <= 0 || grossTotal <= 0) return items;
  const capped = Math.min(discountTotal, grossTotal);
  let remaining = capped;

  return items.map((item, idx) => {
    const lineTotal = item.unit_price * item.quantity;
    const isLast = idx === items.length - 1;
    const share = isLast ? remaining : Math.min(lineTotal, Math.round((lineTotal / grossTotal) * capped));
    remaining -= share;
    const discountedLineTotal = Math.max(lineTotal - share, 0);
    // CLP no tiene decimales — redondear evita mandarle a Mercado Pago un
    // unit_price fraccionado que la API puede rechazar.
    return { ...item, unit_price: Math.round(discountedLineTotal / item.quantity) };
  });
}

export async function createOrderPreference(params: {
  orderId: string;
  items: PreferenceItemInput[];
  shippingCost: number;
  discountTotal?: number;
  payerEmail?: string;
  expiresInMinutes?: number;
}) {
  const client = getMercadoPagoClient();
  const preference = new Preference(client);

  const siteUrl = await getSiteUrl();
  // `products.price` y `product_option_values.price_delta` son
  // numeric(12,2) en la base — un precio cargado con centavos (o un cálculo
  // de opciones que no cierre en un entero) manda un unit_price fraccionado
  // a Mercado Pago, que para CLP (moneda sin decimales) lo rechaza. Se
  // redondea acá, en el único lugar por el que pasa todo ítem antes de
  // llegar a la API, para no tener que auditar cada punto que arma precios.
  const items = [...params.items].map((item) => ({ ...item, unit_price: Math.round(item.unit_price) }));
  if (params.shippingCost > 0) {
    items.push({ id: "envio", title: "Costo de envío", quantity: 1, unit_price: Math.round(params.shippingCost) });
  }
  const finalItems =
    params.discountTotal && params.discountTotal > 0
      ? applyProportionalDiscount(items, Math.round(params.discountTotal))
      : items;

  const resultUrl = `${siteUrl}/checkout/resultado?order=${params.orderId}`;
  // auto_return exige back_urls públicas por https — en desarrollo local
  // (http://localhost) se omite para no romper la creación de la preferencia.
  const isPublicHttps = siteUrl.startsWith("https://");

  const result = await preference.create({
    body: {
      items: finalItems.map((item) => ({
        id: item.id,
        title: item.title,
        quantity: item.quantity,
        unit_price: item.unit_price,
        currency_id: "CLP",
      })),
      external_reference: params.orderId,
      payer: params.payerEmail ? { email: params.payerEmail } : undefined,
      back_urls: {
        success: resultUrl,
        failure: resultUrl,
        pending: resultUrl,
      },
      auto_return: isPublicHttps ? "approved" : undefined,
      notification_url: `${siteUrl}/api/webhooks/mercadopago`,
      ...(params.expiresInMinutes
        ? {
            expires: true,
            expiration_date_to: new Date(Date.now() + params.expiresInMinutes * 60_000).toISOString(),
          }
        : {}),
    },
  });

  return result;
}
