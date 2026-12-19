import { M } from "@/components/preview/variants/paths";
import { VariantCart } from "@/components/preview/variants/VariantKit";

export default function ModernCartPage() {
  return (
    <div className="pv-wrap py-8 md:py-12">
      <VariantCart base={M} titleClass="pvm-display text-(--ink)" boxClass="rounded-2xl border border-(--line) bg-(--paper-2)" thumb="h-20 w-20 rounded-xl" nameClass="text-[15px] font-semibold" />
    </div>
  );
}
