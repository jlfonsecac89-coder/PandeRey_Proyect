import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { CheckoutForm } from "@/components/storefront/CheckoutForm";
import { getModuleFlags } from "@/lib/settings/modules";
import { getOpenCampaigns } from "@/lib/campaigns/campaigns";

export default async function CheckoutPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login?next=/checkout");

  const supabase = await createClient();
  const modules = await getModuleFlags();
  const campaigns = await getOpenCampaigns();
  const [{ data: addresses }, { data: stores }] = await Promise.all([
    supabase
      .from("addresses")
      .select("id, label, calle, numero, comuna, ciudad, region, housing_type, depto_numero")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("stores")
      .select("id, name, contact_address, min_order_amount, free_shipping_min_amount, business_hours")
      .eq("is_active", true)
      .order("name"),
  ]);

  return (
    <div className="mx-auto max-w-[1060px] px-4 py-6 md:px-6 md:py-8">
      <nav aria-label="Ruta" className="mb-2 text-[12.5px] text-[#A8A095]">
        <Link href="/" className="hover:text-[#D4AF37]">
          Inicio
        </Link>{" "}
        /{" "}
        <Link href="/carrito" className="hover:text-[#D4AF37]">
          Carrito
        </Link>{" "}
        / <span className="text-[#F5F1E6]">Finalizar compra</span>
      </nav>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
            Confirmación de pedido
          </p>
          <h1 className="mt-0.5 font-display text-2xl font-semibold text-[#FFFFFF] md:text-3xl">
            Finalizar compra
          </h1>
        </div>
        <Link
          href="/carrito"
          className="inline-flex min-h-9 items-center rounded-full border border-[#2E2820] bg-[#141412] px-3.5 text-[12.5px] font-medium text-[#F5F1E6] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37]"
        >
          ← Volver al carrito
        </Link>
      </div>

      <CheckoutForm
        customer={{ name: profile.full_name, phone: profile.phone }}
        addresses={addresses ?? []}
        stores={stores ?? []}
        deliveryEnabled={modules.delivery}
        bankTransferEnabled={modules.bank_transfer}
        campaigns={campaigns}
      />
    </div>
  );
}
