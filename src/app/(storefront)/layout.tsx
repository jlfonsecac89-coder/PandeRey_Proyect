import { CartProvider } from "@/lib/cart/CartContext";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { ModernStorefrontHeader } from "@/components/storefront/ModernStorefrontHeader";
import { StorefrontFooter } from "@/components/storefront/StorefrontFooter";
import { PwaInstallBanner } from "@/components/storefront/PwaInstallBanner";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const [profile, { data: store }] = await Promise.all([
    getCurrentProfile(),
    supabase
      .from("stores")
      .select("name, contact_address, contact_phone, contact_email, social_links")
      .eq("is_active", true)
      .order("name")
      .limit(1)
      .maybeSingle(),
  ]);

  return (
    <CartProvider>
      <div className="flex min-h-full flex-col overflow-x-clip bg-[#0B0B0B] text-white">
        <ModernStorefrontHeader isAuthenticated={Boolean(profile)} />
        <main className="flex-1">{children}</main>
        <StorefrontFooter
          storeName={store?.name}
          contactAddress={store?.contact_address}
          contactPhone={store?.contact_phone}
          contactEmail={store?.contact_email}
          socialLinks={store?.social_links}
        />
      </div>
      <CartDrawer />
      <PwaInstallBanner />
    </CartProvider>
  );
}
