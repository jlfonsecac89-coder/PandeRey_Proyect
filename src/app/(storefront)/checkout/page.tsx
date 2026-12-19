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
    <div className="mx-auto max-w-4xl px-6 py-10">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">Paso 2 de 2 · Checkout</p>
      <h1 className="mt-1 font-display text-3xl font-medium text-white">Finalizar compra</h1>
      <div className="mt-6 rounded-2xl border border-[#2E2820] bg-[#141412] p-5 sm:p-8">
        <CheckoutForm
          addresses={addresses ?? []}
          stores={stores ?? []}
          deliveryEnabled={modules.delivery}
          bankTransferEnabled={modules.bank_transfer}
          campaigns={campaigns}
        />
      </div>
    </div>
  );
}
