import { C } from "@/components/preview/variants/paths";
import { VariantCart } from "@/components/preview/variants/VariantKit";

export default function CuratedCartPage() {
  return (
    <div className="pv-wrap py-8 md:py-12">
      <VariantCart base={C} titleClass="pvc-h1 text-(--ink)" boxClass="rounded-2xl border border-(--line) bg-(--paper-2)" thumb="h-16 w-16 rounded-xl" nameClass="text-[14.5px] font-medium" />
    </div>
  );
}
