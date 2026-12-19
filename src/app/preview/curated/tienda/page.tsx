import { Suspense } from "react";
import { CuratedShop } from "@/components/preview/variants/curated/CuratedParts";

export default function CuratedShopPage() {
  return (
    <Suspense>
      <CuratedShop />
    </Suspense>
  );
}
