export interface SubSkuItem {
  subSku: string;
  label: string;
  variant: string;
  filling: string;
  topping: string;
  price: number;
  available: boolean;
}

export function normalizeCatalogText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

export function isValidCatalogName(value: string): boolean {
  const clean = normalizeCatalogText(value);
  return clean.length >= 2 && /^[a-z0-9\s\-./()]+$/i.test(clean);
}

export function buildComboSignature(
  name: string,
  variant = "",
  filling = "",
  topping = ""
): string {
  return [
    normalizeCatalogText(name),
    normalizeCatalogText(variant),
    normalizeCatalogText(filling),
    normalizeCatalogText(topping),
  ].join("|");
}

// SKU correlativo puramente numérico (6 dígitos) compatible con lector de código de barras
export function generateParentSku(seq: number): string {
  return String(100000 + Math.max(1, seq));
}

// Sub-SKU correlativo puramente numérico (8 dígitos: SKU padre + 01, 02, ...)
export function generateSubSku(parentSku: string, index: number): string {
  const numericParent = parentSku.replace(/\D/g, "") || "100001";
  return `${numericParent.slice(0, 6)}${String(index + 1).padStart(2, "0")}`;
}

export function buildSubSkuMatrix(
  parentSku: string,
  basePrice: number,
  variants: { label: string; extraPrice: number }[],
  fillings: { label: string; extraPrice: number }[],
  toppings: { label: string; extraPrice: number }[],
  existing?: SubSkuItem[]
): SubSkuItem[] {
  const vList = variants.length > 0 ? variants : [{ label: "Estándar", extraPrice: 0 }];
  const fList = fillings.length > 0 ? fillings : [{ label: "", extraPrice: 0 }];
  const tList = toppings.length > 0 ? toppings : [{ label: "", extraPrice: 0 }];

  const result: SubSkuItem[] = [];
  let idx = 0;
  for (const v of vList) {
    for (const f of fList) {
      for (const t of tList) {
        const subSku = generateSubSku(parentSku, idx);
        const prev = existing?.find((e) => e.subSku === subSku);
        const label = [v.label, f.label, t.label].filter(Boolean).join(" · ");
        result.push({
          subSku,
          label,
          variant: v.label,
          filling: f.label,
          topping: t.label,
          price: Math.max(0, basePrice + v.extraPrice + f.extraPrice + t.extraPrice),
          available: prev ? prev.available : true,
        });
        idx++;
      }
    }
  }
  return result;
}
