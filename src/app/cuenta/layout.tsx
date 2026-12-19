import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth/session";
import { CartProvider } from "@/lib/cart/CartContext";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { CuentaSidebar } from "@/components/storefront/CuentaSidebar";
import { ModernStorefrontHeader } from "@/components/storefront/ModernStorefrontHeader";
import { loyaltyPointsToClpRate } from "@/lib/loyalty/points";

export default async function CuentaLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login");
  const pointsRate = await loyaltyPointsToClpRate();

  return (
    <CartProvider>
      <div className="flex min-h-full flex-col bg-[#0B0B0B] text-white">
        <ModernStorefrontHeader isAuthenticated={true} />
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-8 lg:flex-row">
          <CuentaSidebar
            fullName={profile.full_name}
            pointsBalance={profile.points_balance}
            pointsValueClp={profile.points_balance * pointsRate}
          />
          <main className="min-h-[500px] flex-1 rounded-2xl border border-[#2E2820] bg-[#141412] p-6 sm:p-8">
            {children}
          </main>
        </div>
      </div>
      <CartDrawer />
    </CartProvider>
  );
}
