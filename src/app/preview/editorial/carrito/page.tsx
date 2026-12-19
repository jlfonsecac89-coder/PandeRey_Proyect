import { E } from "@/components/preview/variants/paths";
import { VariantCart } from "@/components/preview/variants/VariantKit";

export default function EditorialCartPage() {
  return (
    <div className="pv-wrap py-10 md:py-16">
      <VariantCart base={E} titleClass="pve-serif pv-display text-(--ivory)" boxClass="rounded-2xl border border-(--accent-aged)/45 bg-(--paper-2)" thumb="h-20 w-20 rounded-xl" nameClass="pve-serif text-[1.25rem]" />
    </div>
  );
}
