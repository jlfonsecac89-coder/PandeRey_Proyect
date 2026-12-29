"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { AdminStatusBadge } from "@/components/preview/admin/AdminStatusBadge";
import { ReyosCatalogoBulkTab, type DryRunRow } from "@/components/preview/admin/ReyosCatalogoBulkTab";
import { formatPrice } from "@/lib/preview/demo-data";
import {
  buildSubSkuMatrix,
  generateParentSku,
  type SubSkuItem,
} from "@/lib/preview/reyos-catalog-utils";
import type { ExtendedCatalogProduct } from "@/lib/preview/reyos-store";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";
const CARD = "rounded-xl border border-[#2E2820] bg-[#161616]";

type CatalogTab = "productos" | "departamentos" | "categorias" | "colecciones" | "carga_masiva" | "fotos_masivas";

type BulkPhotoMatch = {
  file: File;
  previewUrl: string;
  sku: string;
  slot: number | null;
  productId: string | null;
  productName: string | null;
  reason?: string;
};

interface ProductDraft extends ExtendedCatalogProduct {
  subSkus?: SubSkuItem[];
}

export function ReyosCatalogoModule({
  products,
  setProducts,
  departments,
  setDepartments,
  categories,
  setCategories,
  collections,
  setCollections,
  campaigns = [],
  canEdit,
  logAudit,
  onBulkUploadImages,
  onSetProductsActive,
}: {
  products: ExtendedCatalogProduct[];
  setProducts: (updater: (prev: ExtendedCatalogProduct[]) => ExtendedCatalogProduct[]) => void;
  departments: string[];
  setDepartments: (updater: (prev: string[]) => string[]) => void;
  categories: string[];
  setCategories: (updater: (prev: string[]) => string[]) => void;
  collections: string[];
  setCollections: (updater: (prev: string[]) => string[]) => void;
  campaigns?: { id: string; name: string }[];
  canEdit: boolean;
  logAudit: (module: string, action: string, prev: string, next: string, reason?: string) => void;
  onBulkUploadImages?: (formData: FormData) => Promise<{ ok: boolean; uploaded?: number; skipped?: string[]; error?: string }>;
  onSetProductsActive?: (productIds: string[], isActive: boolean) => Promise<{ ok: boolean; updated?: number; error?: string }>;
}) {
  const [tab, setTab] = useState<CatalogTab>("productos");
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("Todos");
  const [visibilityFilter, setVisibilityFilter] = useState<"Todos" | "Publicados" | "Ocultos">("Todos");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [visibilityBusy, setVisibilityBusy] = useState(false);
  const [visibilityMsg, setVisibilityMsg] = useState<string | null>(null);
  const [drawerProd, setDrawerProd] = useState<ProductDraft | null>(null);
  const [availModalProdId, setAvailModalProdId] = useState<string | null>(null);
  const [bulkPhotos, setBulkPhotos] = useState<BulkPhotoMatch[]>([]);
  const [bulkPhotoMsg, setBulkPhotoMsg] = useState<string | null>(null);
  const [bulkPhotoBusy, setBulkPhotoBusy] = useState(false);

  const exportSkuBaseExcel = () => {
    const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const rows: string[][] = [
      ["SKU", "Sub-SKU", "Producto", "Departamento", "Categoría", "Variante", "Relleno", "Cobertura", "Precio", "Activo", "Disponible", "Imagen1", "Imagen2", "Imagen3", "Imagen4", "Imagen5"],
    ];
    for (const p of products) {
      const skus = (p as ProductDraft).subSkus;
      const list = skus && skus.length > 0 ? skus : computeDrawerMatrix(p as ProductDraft);
      const imgs = p.photos ?? [];
      for (const s of list) {
        rows.push([
          p.sku,
          s.subSku,
          p.name,
          p.department,
          p.category,
          s.variant || "Estándar",
          s.filling || "",
          s.topping || "",
          String(s.price),
          p.isActive ? "Sí" : "No",
          p.isAvailable && s.available ? "Disponible" : "Agotado",
          imgs[0] ?? "",
          imgs[1] ?? "",
          imgs[2] ?? "",
          imgs[3] ?? "",
          imgs[4] ?? "",
        ]);
      }
    }
    const xmlRows = rows
      .map((r) => `<Row>${r.map((c) => `<Cell><Data ss:Type="String">${esc(c)}</Data></Cell>`).join("")}</Row>`)
      .join("");
    const xml = `<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Base_SKUs"><Table>${xmlRows}</Table></Worksheet></Workbook>`;
    const blob = new Blob([xml], { type: "application/vnd.ms-excel;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "base-skus-pan-de-rey.xls";
    a.click();
    URL.revokeObjectURL(url);
    logAudit("Catálogo", "Exportó Base de SKUs", "Excel", `${rows.length - 1} SKUs/Sub-SKUs con hasta 5 URLs`);
  };

  const handleSelectBulkPhotos = (fileList: FileList | null) => {
    if (!fileList) return;
    setBulkPhotoMsg(null);
    const items: BulkPhotoMatch[] = [];
    for (const file of Array.from(fileList)) {
      const m = file.name.match(/^([A-Za-z0-9_-]+)-([1-5])\.(jpg|jpeg|png|webp)$/i);
      if (!m) {
        items.push({
          file,
          previewUrl: URL.createObjectURL(file),
          sku: "—",
          slot: null,
          productId: null,
          productName: null,
          reason: "Nombre inválido (usa <SKU>-1.jpg hasta -5.webp)",
        });
        continue;
      }
      const [, skuRaw, slotStr] = m;
      const matched = products.find((p) => {
        if (p.sku.toLowerCase() === skuRaw.toLowerCase()) return true;
        const skus = (p as ProductDraft).subSkus ?? computeDrawerMatrix(p as ProductDraft);
        return skus.some((s) => s.subSku.toLowerCase() === skuRaw.toLowerCase());
      });
      items.push({
        file,
        previewUrl: URL.createObjectURL(file),
        sku: skuRaw,
        slot: Number(slotStr),
        productId: matched?.id ?? null,
        productName: matched?.name ?? null,
        reason: matched ? undefined : `SKU ${skuRaw} no encontrado en catálogo`,
      });
    }
    setBulkPhotos(items);
  };

  const handleApplyBulkPhotos = async () => {
    const valid = bulkPhotos.filter((b) => b.productId && b.slot);
    if (valid.length === 0) return;
    setBulkPhotoBusy(true);
    try {
      if (onBulkUploadImages) {
        const fd = new FormData();
        valid.forEach((v) => fd.append("files", v.file));
        const res = await onBulkUploadImages(fd);
        if (!res.ok) {
          setBulkPhotoMsg(`Error al subir a Supabase: ${res.error ?? "desconocido"}`);
          return;
        }
      }
      setProducts((prev) =>
        prev.map((p) => {
          const forProd = valid.filter((v) => v.productId === p.id);
          if (forProd.length === 0) return p;
          const nextPhotos = [...(p.photos ?? [])];
          for (const item of forProd) {
            if (item.slot) nextPhotos[item.slot - 1] = item.previewUrl;
          }
          const cleaned = nextPhotos.filter(Boolean).slice(0, 5);
          return { ...p, photos: cleaned, photosCount: cleaned.length };
        }),
      );
      logAudit("Catálogo", "Subida masiva fotos por SKU", "—", `${valid.length} fotos asociadas por SKU`);
      setBulkPhotoMsg(`${valid.length} foto(s) asociadas correctamente por SKU.`);
      setBulkPhotos([]);
    } finally {
      setBulkPhotoBusy(false);
    }
  };

  // Inputs rápidos dentro del Drawer de 1 sola vista
  const [varLabel, setVarLabel] = useState("");
  const [varExtra, setVarExtra] = useState("0");
  const [fillLabel, setFillLabel] = useState("");
  const [fillExtra, setFillExtra] = useState("0");
  const [topLabel, setTopLabel] = useState("");
  const [topExtra, setTopExtra] = useState("0");

  // Inputs de taxonomía
  const [newDept, setNewDept] = useState("");
  const [newCat, setNewCat] = useState("");
  const [newCol, setNewCol] = useState("");

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (deptFilter !== "Todos" && p.department !== deptFilter) return false;
      if (visibilityFilter === "Publicados" && !p.isActive) return false;
      if (visibilityFilter === "Ocultos" && p.isActive) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      }
      return true;
    });
  }, [products, deptFilter, visibilityFilter, search]);

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allVisibleSelected = filtered.length > 0 && filtered.every((p) => selectedIds.includes(p.id));
  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const vis = new Set(filtered.map((p) => p.id));
      setSelectedIds((prev) => prev.filter((id) => !vis.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filtered.map((p) => p.id)])));
    }
  };

  const applyProductsActive = async (ids: string[], nextActive: boolean) => {
    if (!canEdit || ids.length === 0 || visibilityBusy) return;
    setVisibilityBusy(true);
    setVisibilityMsg(null);
    try {
      if (onSetProductsActive) {
        const res = await onSetProductsActive(ids, nextActive);
        if (!res.ok) {
          setVisibilityMsg(res.error ?? "No se pudo actualizar la visibilidad.");
          return;
        }
      }
      const idSet = new Set(ids);
      setProducts((prev) => prev.map((p) => (idSet.has(p.id) ? { ...p, isActive: nextActive } : p)));
      logAudit(
        "Productos",
        "Edición",
        nextActive ? "Oculto en tienda" : "Publicado en tienda",
        `${ids.length} producto(s) → ${nextActive ? "Publicado" : "Oculto"}`
      );
      setVisibilityMsg(
        nextActive
          ? `${ids.length} producto(s) publicados en la tienda.`
          : `${ids.length} producto(s) ocultados de la tienda.`
      );
      setSelectedIds((prev) => prev.filter((id) => !idSet.has(id)));
    } finally {
      setVisibilityBusy(false);
    }
  };

  const computeDrawerMatrix = (draft: ProductDraft): SubSkuItem[] => {
    const getChoices = (groupName: string) =>
      (draft.optionGroups.find((g) => g.name === groupName)?.choices ?? []).map((c) => ({
        label: c.label,
        extraPrice: c.extraPrice ?? 0,
      }));
    return buildSubSkuMatrix(
      draft.sku,
      draft.price,
      getChoices("Variante"),
      getChoices("Relleno"),
      getChoices("Cobertura"),
      draft.subSkus
    );
  };

  const openNewDrawer = () => {
    const dept = departments[0] ?? "Panadería";
    const cat = categories[0] ?? "Panes";
    const autoSku = generateParentSku(products.length + 1);
    const draft: ProductDraft = {
      id: `prod-${autoSku}`,
      sku: autoSku,
      name: "",
      shortDesc: "",
      department: dept,
      category: cat,
      collections: [collections[0] ?? "Clásicos de Obrador"],
      price: 5990,
      isActive: true,
      isAvailable: true,
      isCampaign: false,
      photos: ["/preview/pan-de-jamon.jpg"],
      optionGroups: [],
      subSkus: [],
      publishStatus: "Publicado",
    };
    setDrawerProd({ ...draft, subSkus: computeDrawerMatrix(draft) });
  };

  const openEditDrawer = (pr: ExtendedCatalogProduct) => {
    const draft: ProductDraft = { ...pr };
    setDrawerProd({ ...draft, subSkus: computeDrawerMatrix(draft) });
  };

  const addOptionToDrawer = (groupName: "Variante" | "Relleno" | "Cobertura", label: string, extraStr: string) => {
    if (!drawerProd || !label.trim()) return;
    const extraPrice = Number(extraStr) || 0;
    const exists = drawerProd.optionGroups.find((g) => g.name === groupName);
    const nextGroups = exists
      ? drawerProd.optionGroups.map((g) =>
          g.name === groupName ? { ...g, choices: [...g.choices, { label: label.trim(), extraPrice }] } : g
        )
      : [...drawerProd.optionGroups, { name: groupName, choices: [{ label: label.trim(), extraPrice }] }];
    const updated: ProductDraft = { ...drawerProd, optionGroups: nextGroups };
    setDrawerProd({ ...updated, subSkus: computeDrawerMatrix(updated) });
  };

  const saveDrawerProduct = () => {
    if (!drawerProd) return;
    const finalName = drawerProd.name.trim() || "Nuevo producto Pan de Rey";
    const finalSku = drawerProd.sku || generateParentSku(products.length + 1);
    const finalProd: ProductDraft = {
      ...drawerProd,
      name: finalName,
      sku: finalSku,
      subSkus: computeDrawerMatrix({ ...drawerProd, sku: finalSku }),
    };
    const exists = products.some((x) => x.id === finalProd.id);
    setProducts((prev) => (exists ? prev.map((x) => (x.id === finalProd.id ? finalProd : x)) : [finalProd, ...prev]));
    logAudit(
      "Catálogo",
      exists ? "Editó producto" : "Creó producto",
      exists ? finalProd.sku : "Nuevo",
      `${finalProd.name} · SKU ${finalSku} · ${finalProd.subSkus?.length ?? 1} sub-SKU(s)`
    );
    setDrawerProd(null);
  };

  const removeOptionFromDrawer = (groupName: "Variante" | "Relleno" | "Cobertura", choiceLabel: string) => {
    if (!drawerProd) return;
    const nextGroups = drawerProd.optionGroups
      .map((g) => (g.name === groupName ? { ...g, choices: g.choices.filter((c) => c.label !== choiceLabel) } : g))
      .filter((g) => g.choices.length > 0);
    const updated: ProductDraft = { ...drawerProd, optionGroups: nextGroups };
    setDrawerProd({ ...updated, subSkus: computeDrawerMatrix(updated) });
  };

  const handleUploadPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!drawerProd) return;
    const files = Array.from(e.target.files ?? []).slice(0, Math.max(0, 5 - drawerProd.photos.length));
    for (const file of files) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === "string" ? reader.result : "";
        if (!result) return;
        setDrawerProd((prev) => (prev ? { ...prev, photos: [...prev.photos, result].slice(0, 5) } : prev));
      };
      reader.readAsDataURL(file);
    }
  };

  const applyBulkImport = (rows: DryRunRow[]) => {
    const toApply = rows.filter((r) => r.action === "crear" || r.action === "actualizar");
    setProducts((prev) => {
      let next = [...prev];
      for (const r of toApply) {
        if (r.action === "actualizar") {
          next = next.map((p) => (p.sku === r.generatedSku ? { ...p, price: r.price, department: r.department, category: r.category } : p));
        } else {
          const groups = [
            ...(r.variant ? [{ name: "Variante", choices: [{ label: r.variant, extraPrice: 0 }] }] : []),
            ...(r.filling ? [{ name: "Relleno", choices: [{ label: r.filling, extraPrice: 0 }] }] : []),
            ...(r.topping ? [{ name: "Cobertura", choices: [{ label: r.topping, extraPrice: 0 }] }] : []),
          ];
          next = [
            {
              id: `bulk-${Date.now()}-${r.rowNum}`,
              sku: r.generatedSku,
              name: r.name,
              department: r.department,
              category: r.category,
              price: r.price,
              shortDesc: r.description,
              isActive: true,
              isAvailable: true,
              isCampaign: r.department.toLowerCase().includes("navidad"),
              photos: ["/preview/hallulla.jpg"],
              optionGroups: groups,
              publishStatus: "Publicado",
            },
            ...next,
          ];
        }
      }
      return next;
    });
    logAudit("Catálogo", "Carga masiva", "CSV", `${toApply.length} registros aplicados`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">03 · Producto y Categorías</p>
          <h1 className="font-[family-name:var(--font-instrument-serif)] text-3xl text-[#F5F1E6]">Productos</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportSkuBaseExcel} className={`rounded-full border border-[#2E2820] bg-[#161616] px-4 py-1.5 text-xs font-medium text-[#F5F1E6] hover:border-[#D4AF37] ${FOCUS}`}>
            Descargar Base SKUs (Excel)
          </button>
          <button type="button" onClick={() => setTab("fotos_masivas")} className={`rounded-full border border-[#D4AF37]/50 px-4 py-1.5 text-xs text-[#D4AF37] ${FOCUS}`}>
            Fotos masivas por SKU
          </button>
          <button type="button" onClick={() => setTab("carga_masiva")} className={`rounded-full border border-[#D4AF37]/50 px-4 py-1.5 text-xs text-[#D4AF37] ${FOCUS}`}>
            Carga masiva
          </button>
          <button type="button" disabled={!canEdit} onClick={openNewDrawer} className={`rounded-full bg-[#D4AF37] px-4 py-1.5 text-xs font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}>
            + Nuevo producto
          </button>
        </div>
      </div>

      {/* Tarjetas resumen del publicado */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
        <div className={`${CARD} p-3.5`}><p className="text-[10px] uppercase text-[#A8A29E]">Productos totales</p><p className="mt-1 text-lg font-semibold text-[#FFFFFF]">{products.length}</p></div>
        <div className={`${CARD} p-3.5`}><p className="text-[10px] uppercase text-[#A8A29E]">Disponibles</p><p className="mt-1 text-lg font-semibold text-[#4ADE80]">{products.filter((p) => p.isAvailable).length}</p></div>
        <div className={`${CARD} p-3.5`}><p className="text-[10px] uppercase text-[#A8A29E]">Agotados</p><p className="mt-1 text-lg font-semibold text-rose-400">{products.filter((p) => !p.isAvailable).length}</p></div>
        <div className={`${CARD} p-3.5`}><p className="text-[10px] uppercase text-[#A8A29E]">Deptos / Categorías</p><p className="mt-1 text-lg font-semibold text-[#D4AF37]">{departments.length} / {categories.length}</p></div>
      </div>

      {/* Pestañas estilo CatalogoTabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#2E2820] pb-2 text-xs">
        {(
          [
            { id: "productos", label: `Productos (${products.length})` },
            { id: "departamentos", label: `Departamentos (${departments.length})` },
            { id: "categorias", label: `Categorías (${categories.length})` },
            { id: "colecciones", label: `Colecciones (${collections.length})` },
            { id: "carga_masiva", label: "Carga masiva" },
            { id: "fotos_masivas", label: "Fotos masivas por SKU" },
          ] as const
        ).map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`rounded-full px-3.5 py-1.5 font-medium ${FOCUS} ${tab === t.id ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#161616] text-[#F5F1E6]"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "productos" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <input type="search" placeholder="Buscar producto, SKU o categoría..." value={search} onChange={(e) => setSearch(e.target.value)} className={`w-full sm:w-64 rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-xs text-[#F5F1E6] ${FOCUS}`} />
              <select aria-label="Filtrar departamento" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className={`rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-xs text-[#F5F1E6] ${FOCUS}`}>
                <option value="Todos">Departamento: Todos</option>
                {departments.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <select aria-label="Filtrar visibilidad en tienda" value={visibilityFilter} onChange={(e) => setVisibilityFilter(e.target.value as "Todos" | "Publicados" | "Ocultos")} className={`rounded-lg border border-[#2E2820] bg-[#161616] px-3 py-1.5 text-xs text-[#F5F1E6] ${FOCUS}`}>
                <option value="Todos">Tienda: Todos</option>
                <option value="Publicados">Publicados en tienda</option>
                <option value="Ocultos">Ocultos en tienda</option>
              </select>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#2E2820] bg-[#161616] px-2.5 py-1.5 text-[#F5F1E6]">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleSelectAllVisible}
                  className="h-3.5 w-3.5 accent-[#D4AF37]"
                />
                <span>Seleccionar ({filtered.length})</span>
              </label>
              <div className="inline-flex rounded-lg border border-[#2E2820] bg-[#161616] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`rounded-md px-2.5 py-1 font-medium ${viewMode === "grid" ? "bg-[#D4AF37] text-[#0B0B0B]" : "text-[#F5F1E6]"}`}
                >
                  Cuadros
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`rounded-md px-2.5 py-1 font-medium ${viewMode === "list" ? "bg-[#D4AF37] text-[#0B0B0B]" : "text-[#F5F1E6]"}`}
                >
                  Lista
                </button>
              </div>
            </div>
          </div>

          {(selectedIds.length > 0 || visibilityMsg) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#1B1813] px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {selectedIds.length > 0 ? (
                  <>
                    <span className="font-semibold text-[#D4AF37]">{selectedIds.length} seleccionado(s)</span>
                    <button
                      type="button"
                      disabled={!canEdit || visibilityBusy}
                      onClick={() => applyProductsActive(selectedIds, true)}
                      className="rounded-full bg-[#D4AF37] px-3 py-1 font-semibold text-[#0B0B0B] hover:bg-[#E6CCA8] disabled:opacity-40"
                    >
                      Publicar en tienda ({selectedIds.length})
                    </button>
                    <button
                      type="button"
                      disabled={!canEdit || visibilityBusy}
                      onClick={() => applyProductsActive(selectedIds, false)}
                      className="rounded-full border border-[#A8A29E]/50 px-3 py-1 text-[#F5F1E6] hover:border-[#D4AF37] disabled:opacity-40"
                    >
                      Ocultar de tienda ({selectedIds.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="text-[#A8A29E] hover:text-[#FFFFFF]"
                    >
                      Limpiar
                    </button>
                  </>
                ) : null}
              </div>
              {visibilityMsg && <span className="text-[#4ADE80]">{visibilityMsg}</span>}
            </div>
          )}

          {viewMode === "list" ? (
            <div className={`${CARD} overflow-x-auto`}>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#2E2820] text-[10.5px] uppercase text-[#A8A29E]">
                  <tr>
                    <th className="p-3 w-8">
                      <input type="checkbox" aria-label="Seleccionar todos" checked={allVisibleSelected} onChange={toggleSelectAllVisible} className="h-3.5 w-3.5 accent-[#D4AF37]" />
                    </th>
                    <th className="p-3">Producto</th>
                    <th className="p-3">Depto / Categoría</th>
                    <th className="p-3">Precio</th>
                    <th className="p-3">Stock</th>
                    <th className="p-3">En tienda</th>
                    <th className="p-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E2820]">
                  {filtered.map((pr) => {
                    const skus = pr.subSkus && pr.subSkus.length > 0 ? pr.subSkus : computeDrawerMatrix(pr);
                    const totalSkus = skus.length;
                    const activeSkus = pr.isAvailable ? skus.filter((s) => s.available).length : 0;
                    const badgeTone = activeSkus === 0 ? "error" : activeSkus < totalSkus ? "warning" : "success";
                    const badgeLabel = activeSkus === 0 ? `Agotado (0/${totalSkus})` : `Disponible (${activeSkus}/${totalSkus})`;
                    const checked = selectedIds.includes(pr.id);
                    return (
                      <tr key={pr.id} className={`hover:bg-[#1B1813] ${checked ? "bg-[#1B1813]/70" : ""}`}>
                        <td className="p-3">
                          <input type="checkbox" aria-label={`Seleccionar ${pr.name}`} checked={checked} onChange={() => toggleSelectId(pr.id)} className="h-3.5 w-3.5 accent-[#D4AF37]" />
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2.5">
                            <Image src={pr.photos[0] ?? "/preview/pan-de-jamon.jpg"} alt={pr.name} width={40} height={40} className="h-10 w-10 rounded-md object-cover border border-[#2E2820]" />
                            <div>
                              <p className="font-semibold text-[#FFFFFF]">{pr.name}</p>
                              <p className="text-[10.5px] text-[#A8A29E]">{pr.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3 text-[#F5F1E6]">{pr.department} · <span className="text-[#D4AF37]">{pr.category}</span></td>
                        <td className="p-3 font-semibold text-[#FFFFFF]">{formatPrice(pr.price)}</td>
                        <td className="p-3"><AdminStatusBadge tone={badgeTone} label={badgeLabel} /></td>
                        <td className="p-3">
                          <button
                            type="button"
                            disabled={!canEdit || visibilityBusy}
                            onClick={() => applyProductsActive([pr.id], !pr.isActive)}
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${pr.isActive ? "border-[#4ADE80]/50 bg-[#4ADE80]/15 text-[#4ADE80]" : "border-[#A8A29E]/40 bg-[#0B0B0B] text-[#A8A29E]"}`}
                          >
                            {pr.isActive ? "✓ En tienda" : "Oculto en tienda"}
                          </button>
                        </td>
                        <td className="p-3 text-right">
                          <div className="inline-flex gap-1.5">
                            <button type="button" disabled={!canEdit} onClick={() => openEditDrawer(pr)} className="rounded-full border border-[#D4AF37]/50 px-2.5 py-1 text-[11px] text-[#D4AF37] disabled:opacity-40">
                              Editar
                            </button>
                            <button type="button" disabled={!canEdit} onClick={() => setAvailModalProdId(pr.id)} className="rounded-full border border-[#2E2820] px-2.5 py-1 text-[11px] text-[#F5F1E6] hover:border-[#D4AF37] disabled:opacity-40">
                              SKUs
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((pr) => {
                const skus = pr.subSkus && pr.subSkus.length > 0 ? pr.subSkus : computeDrawerMatrix(pr);
                const totalSkus = skus.length;
                const activeSkus = pr.isAvailable ? skus.filter((s) => s.available).length : 0;
                const badgeTone = activeSkus === 0 ? "error" : activeSkus < totalSkus ? "warning" : "success";
                const badgeLabel =
                  activeSkus === 0
                    ? `Agotado (0/${totalSkus})`
                    : activeSkus < totalSkus
                      ? `Parcial (${activeSkus}/${totalSkus})`
                      : `Disponible (${activeSkus}/${totalSkus})`;
                const checked = selectedIds.includes(pr.id);
                return (
                  <div key={pr.id} className={`${CARD} p-4 flex flex-col justify-between gap-3 ${checked ? "border-[#D4AF37]" : ""}`}>
                    <div className="flex gap-3">
                      <input
                        type="checkbox"
                        aria-label={`Seleccionar ${pr.name}`}
                        checked={checked}
                        onChange={() => toggleSelectId(pr.id)}
                        className="mt-1 h-4 w-4 shrink-0 accent-[#D4AF37]"
                      />
                      <Image src={pr.photos[0] ?? "/preview/pan-de-jamon.jpg"} alt={pr.name} width={64} height={64} className="h-16 w-16 rounded-lg object-cover border border-[#2E2820]" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10.5px] uppercase text-[#D4AF37]">{pr.department} · {pr.category}</p>
                        <p className="truncate font-semibold text-[#FFFFFF]">{pr.name}</p>
                        <p className="text-[11px] text-[#A8A29E]">SKU {pr.sku} · <span className="text-[#F5F1E6]">{activeSkus}/{totalSkus} SKUs activos</span></p>
                        <p className="text-xs font-semibold text-[#F5F1E6]">{formatPrice(pr.price)}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <AdminStatusBadge tone={badgeTone} label={badgeLabel} />
                        <button
                          type="button"
                          disabled={!canEdit || visibilityBusy}
                          onClick={() => applyProductsActive([pr.id], !pr.isActive)}
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${pr.isActive ? "border-[#4ADE80]/50 bg-[#4ADE80]/15 text-[#4ADE80]" : "border-[#A8A29E]/40 bg-[#1B1813] text-[#A8A29E] hover:border-[#D4AF37]"}`}
                        >
                          {pr.isActive ? "✓ En tienda" : "Oculto en tienda"}
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 border-t border-[#2E2820] pt-2.5 text-[11.5px]">
                      <button type="button" disabled={!canEdit} onClick={() => openEditDrawer(pr)} className={`rounded-full border border-[#D4AF37]/50 px-3 py-1 text-[#D4AF37] disabled:opacity-40 ${FOCUS}`}>
                        Editar / Sub-SKUs
                      </button>
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => setAvailModalProdId(pr.id)}
                        className={`rounded-full border border-[#2E2820] px-3 py-1 text-[#F5F1E6] hover:border-[#D4AF37] disabled:opacity-40 ${FOCUS}`}
                      >
                        Disponible ({activeSkus}/{totalSkus})
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "departamentos" && (
        <div className={`${CARD} p-5 space-y-3 text-xs`}>
          <div className="flex gap-2">
            <input placeholder="Nuevo departamento..." value={newDept} onChange={(e) => setNewDept(e.target.value)} className="flex-1 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF]" />
            <button type="button" disabled={!canEdit || !newDept.trim()} onClick={() => {
              setDepartments((p) => [...p, newDept.trim()]);
              logAudit("Catálogo", "Creó departamento", "—", newDept.trim());
              setNewDept("");
            }} className="rounded-full bg-[#D4AF37] px-4 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40">+ Agregar</button>
          </div>
          <div className="flex flex-wrap gap-2">{departments.map((d) => <span key={d} className="rounded-full border border-[#2E2820] bg-[#0B0B0B] px-3 py-1 text-[#F5F1E6]">{d}</span>)}</div>
        </div>
      )}

      {tab === "categorias" && (
        <div className={`${CARD} p-5 space-y-3 text-xs`}>
          <div className="flex gap-2">
            <input placeholder="Nueva categoría..." value={newCat} onChange={(e) => setNewCat(e.target.value)} className="flex-1 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF]" />
            <button type="button" disabled={!canEdit || !newCat.trim()} onClick={() => {
              setCategories((p) => [...p, newCat.trim()]);
              logAudit("Catálogo", "Creó categoría", "—", newCat.trim());
              setNewCat("");
            }} className="rounded-full bg-[#D4AF37] px-4 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40">+ Agregar</button>
          </div>
          <div className="flex flex-wrap gap-2">{categories.map((c) => <span key={c} className="rounded-full border border-[#2E2820] bg-[#0B0B0B] px-3 py-1 text-[#F5F1E6]">{c}</span>)}</div>
        </div>
      )}

      {tab === "colecciones" && (
        <div className={`${CARD} p-5 space-y-3 text-xs`}>
          <div className="flex gap-2">
            <input placeholder="Nueva colección..." value={newCol} onChange={(e) => setNewCol(e.target.value)} className="flex-1 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF]" />
            <button type="button" disabled={!canEdit || !newCol.trim()} onClick={() => {
              setCollections((p) => [...p, newCol.trim()]);
              logAudit("Catálogo", "Creó colección", "—", newCol.trim());
              setNewCol("");
            }} className="rounded-full bg-[#D4AF37] px-4 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40">+ Agregar</button>
          </div>
          <div className="flex flex-wrap gap-2">{collections.map((c) => <span key={c} className="rounded-full border border-[#2E2820] bg-[#0B0B0B] px-3 py-1 text-[#F5F1E6]">{c}</span>)}</div>
        </div>
      )}

      {tab === "carga_masiva" && (
        <ReyosCatalogoBulkTab
          products={products}
          departments={departments}
          categories={categories}
          canEdit={canEdit}
          onApplyImport={applyBulkImport}
        />
      )}

      {tab === "fotos_masivas" && (
        <div className={`${CARD} p-5 space-y-4 text-xs`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#FFFFFF]">Subida masiva de fotos asociadas por SKU</h2>
              <p className="mt-1 text-[#A8A29E]">
                Nombra cada foto como <code className="text-[#D4AF37]">&lt;SKU&gt;-1.jpg</code> hasta <code className="text-[#D4AF37]">&lt;SKU&gt;-5.webp</code> (ej. <code className="text-[#F5F1E6]">7800001001-1.jpg</code>). Puedes descargar primero la <strong>Base de SKUs</strong> para ver todos los SKUs y sus URLs actuales (`Imagen1` a `Imagen5`).
              </p>
            </div>
            <button type="button" onClick={exportSkuBaseExcel} className={`rounded-full border border-[#D4AF37]/60 px-3.5 py-1.5 text-[11px] font-semibold text-[#D4AF37] ${FOCUS}`}>
              Descargar Base SKUs (Excel)
            </button>
          </div>

          <input
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp"
            disabled={!canEdit}
            onChange={(e) => handleSelectBulkPhotos(e.target.files)}
            className="block w-full rounded-lg border border-dashed border-[#2E2820] bg-[#0B0B0B] p-4 text-xs text-[#F5F1E6] file:mr-3 file:rounded-full file:border-0 file:bg-[#D4AF37] file:px-4 file:py-1.5 file:text-xs file:font-semibold file:text-[#0B0B0B]"
          />

          {bulkPhotoMsg && (
            <div className="rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/10 p-3 text-[#4ADE80]">{bulkPhotoMsg}</div>
          )}

          {bulkPhotos.length > 0 && (
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-lg border border-[#2E2820] bg-[#0B0B0B]">
                <table className="w-full text-left">
                  <thead className="border-b border-[#2E2820] text-[10px] uppercase text-[#B2A996]">
                    <tr>
                      <th className="p-2.5">Vista</th>
                      <th className="p-2.5">Archivo</th>
                      <th className="p-2.5">SKU detectado</th>
                      <th className="p-2.5">Posición</th>
                      <th className="p-2.5">Producto</th>
                      <th className="p-2.5">Validación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2E2820]">
                    {bulkPhotos.map((b, idx) => (
                      <tr key={`${b.file.name}-${idx}`}>
                        <td className="p-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={b.previewUrl} alt="" className="h-9 w-9 rounded object-cover" />
                        </td>
                        <td className="p-2 text-[#FFFFFF]">{b.file.name}</td>
                        <td className="p-2 font-mono text-[#D4AF37]">{b.sku}</td>
                        <td className="p-2 text-[#F5F1E6]">{b.slot ? `Imagen ${b.slot}` : "—"}</td>
                        <td className="p-2 text-[#F5F1E6]">{b.productName ?? "—"}</td>
                        <td className="p-2">
                          {b.reason ? (
                            <span className="text-rose-400">{b.reason}</span>
                          ) : (
                            <span className="text-[#4ADE80]">✓ Listo para asociar</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                disabled={bulkPhotoBusy || !bulkPhotos.some((b) => b.productId && b.slot)}
                onClick={handleApplyBulkPhotos}
                className={`rounded-full bg-[#D4AF37] px-5 py-2 font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
              >
                {bulkPhotoBusy ? "Subiendo..." : `Asociar ${bulkPhotos.filter((b) => b.productId && b.slot).length} foto(s) al catálogo`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODAL DISPONIBILIDAD GRANULAR POR SKU Y SUB-SKUS */}
      {availModalProdId && (() => {
        const target = products.find((p) => p.id === availModalProdId);
        if (!target) return null;
        const skus = target.subSkus && target.subSkus.length > 0 ? target.subSkus : computeDrawerMatrix(target);
        const activeCount = target.isAvailable ? skus.filter((s) => s.available).length : 0;

        const updateSkus = (nextSkus: SubSkuItem[], nextProdAvail?: boolean) => {
          const anyActive = nextSkus.some((s) => s.available);
          const isAvailable = nextProdAvail !== undefined ? nextProdAvail : anyActive;
          setProducts((prev) =>
            prev.map((x) => (x.id === target.id ? { ...x, subSkus: nextSkus, isAvailable } : x))
          );
          logAudit(
            "Catálogo",
            "Disponibilidad por SKU",
            `${target.name} (${activeCount}/${skus.length})`,
            `${isAvailable ? nextSkus.filter((s) => s.available).length : 0}/${nextSkus.length} activos`
          );
        };

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label="Disponibilidad por SKU">
            <div className={`${CARD} w-full max-w-lg space-y-4 p-5 max-h-[85vh] overflow-y-auto`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#D4AF37]">Control granular por SKU</p>
                  <h2 className="font-[family-name:var(--font-instrument-serif)] text-2xl text-[#FFFFFF]">{target.name}</h2>
                  <p className="text-xs text-[#A8A29E]">{activeCount} de {skus.length} SKUs activos</p>
                </div>
                <button type="button" onClick={() => setAvailModalProdId(null)} className="rounded-lg border border-[#2E2820] px-2.5 py-1 text-xs text-[#A8A29E]">Cerrar</button>
              </div>

              {/* SKU Principal */}
              <div className="flex items-center justify-between rounded-xl border border-[#D4AF37]/40 bg-[#0B0B0B] p-3 text-xs">
                <div>
                  <p className="font-semibold text-[#D4AF37]">SKU Principal: {target.sku}</p>
                  <p className="text-[#F5F1E6]">{target.name} (todos los Sub-SKUs)</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const turnOn = activeCount === 0;
                    updateSkus(skus.map((s) => ({ ...s, available: turnOn })), turnOn);
                  }}
                >
                  <AdminStatusBadge tone={activeCount > 0 ? "success" : "error"} label={activeCount > 0 ? "Activar/Desact. todos" : "Todos agotados"} />
                </button>
              </div>

              {/* Sub-SKUs individuales */}
              <div className="space-y-2 text-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A8A29E]">Sub-SKUs ({skus.length})</p>
                {skus.map((s) => {
                  const isOn = target.isAvailable && s.available;
                  return (
                    <div key={s.subSku} className="flex items-center justify-between rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2.5">
                      <div>
                        <p className="font-semibold text-[#FFFFFF]">{s.label || target.name}</p>
                        <p className="text-[11px] text-[#D4AF37]">SKU {s.subSku} · <span className="text-[#A8A29E]">{formatPrice(s.price)}</span></p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nextSkus = skus.map((x) => (x.subSku === s.subSku ? { ...x, available: !isOn } : x));
                          updateSkus(nextSkus);
                        }}
                      >
                        <AdminStatusBadge tone={isOn ? "success" : "error"} label={isOn ? "Disponible" : "Agotado"} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* DRAWER RÁPIDO LATERAL EN UNA SOLA VISTA (SKU + SUB-SKU AUTOMÁTICOS) */}
      {drawerProd && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Editor rápido de producto" onClick={() => setDrawerProd(null)}>
          <div className="flex h-full w-full max-w-2xl flex-col border-l border-[#2E2820] bg-[#121212] text-[#F5F1E6] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#2E2820] px-5 py-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#D4AF37]">SKU automático: {drawerProd.sku}</p>
                <h2 className="font-[family-name:var(--font-instrument-serif)] text-2xl text-[#FFFFFF]">{drawerProd.name || "Nuevo producto"}</h2>
              </div>
              <button type="button" onClick={() => setDrawerProd(null)} className="rounded-lg border border-[#2E2820] px-3 py-1 text-xs text-[#A8A29E]">Cerrar</button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[#B2A996]">Nombre del producto *</label>
                  <input aria-label="Nombre producto" value={drawerProd.name} onChange={(e) => setDrawerProd({ ...drawerProd, name: e.target.value })} className="mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[#FFFFFF]" />
                </div>
                <div>
                  <label className="text-[#B2A996]">Precio base CLP *</label>
                  <input type="number" aria-label="Precio base" value={drawerProd.price} onChange={(e) => {
                    const next = { ...drawerProd, price: Number(e.target.value) || 0 };
                    setDrawerProd({ ...next, subSkus: computeDrawerMatrix(next) });
                  }} className="mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[#FFFFFF]" />
                </div>
                <div>
                  <label className="text-[#B2A996]">Departamento</label>
                  <select aria-label="Departamento producto" value={drawerProd.department} onChange={(e) => setDrawerProd({ ...drawerProd, department: e.target.value })} className="mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[#FFFFFF]">
                    {departments.map((d) => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[#B2A996]">Categoría</label>
                  <select aria-label="Categoría producto" value={drawerProd.category} onChange={(e) => setDrawerProd({ ...drawerProd, category: e.target.value })} className="mt-1 w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-[#FFFFFF]">
                    {categories.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              {/* Carga y orden de imágenes */}
              <div className="space-y-2.5 rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-3.5">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-[#D4AF37]">Imágenes del producto ({drawerProd.photos.length}/5)</p>
                  <label className="cursor-pointer rounded-full border border-[#D4AF37]/60 px-3 py-1 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B0B0B]">
                    + Subir imágenes
                    <input type="file" accept="image/*" multiple onChange={handleUploadPhotos} className="hidden" />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {drawerProd.photos.map((url, idx) => (
                    <div key={url.slice(0, 40) + idx} className="w-24 rounded-lg border border-[#2E2820] bg-[#161616] p-1.5 space-y-1">
                      <img src={url} alt={`Foto ${idx + 1}`} className="h-16 w-full rounded object-cover" />
                      <div className="flex items-center justify-between text-[10px]">
                        {idx === 0 ? (
                          <span className="font-semibold text-[#D4AF37]">Principal</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const reordered = [url, ...drawerProd.photos.filter((_, i) => i !== idx)];
                              setDrawerProd({ ...drawerProd, photos: reordered });
                            }}
                            className="text-[#A8A29E] hover:text-[#D4AF37]"
                          >
                            Principal
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDrawerProd({ ...drawerProd, photos: drawerProd.photos.filter((_, i) => i !== idx) })}
                          className="text-rose-400 hover:underline"
                        >
                          Quitar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-3.5">
                <p className="font-semibold text-[#D4AF37]">Asociar a Campañas</p>
                {campaigns.length === 0 ? (
                  <p className="text-[11px] text-[#A8A29E]">No hay campañas creadas aún.</p>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {campaigns.map((camp) => {
                      const checked = (drawerProd.campaignIds ?? []).includes(camp.id);
                      return (
                        <label key={camp.id} className="flex items-center gap-2 text-[#F5F1E6]">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const nextIds = e.target.checked
                                ? [...(drawerProd.campaignIds ?? []), camp.id]
                                : (drawerProd.campaignIds ?? []).filter((id) => id !== camp.id);
                              setDrawerProd({
                                ...drawerProd,
                                campaignIds: nextIds,
                                isCampaign: nextIds.length > 0,
                              });
                            }}
                            className="accent-[#D4AF37]"
                          />
                          <span>{camp.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Variantes / Relleno / Cobertura en 3 bloques limpios y legibles */}
              <div className="space-y-3 rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-4">
                <div>
                  <p className="font-semibold text-[#D4AF37]">Personalización y Sub-SKUs numéricos</p>
                  <p className="text-[11px] text-[#A8A29E]">Agrega presentaciones, rellenos o coberturas; cada combinación genera un Sub-SKU escaneable.</p>
                </div>

                {(
                  [
                    { group: "Variante" as const, title: "1. Variantes / Presentación", ph: "Ej. Kilo, Medio Kilo...", val: varLabel, setVal: setVarLabel, extra: varExtra, setExtra: setVarExtra },
                    { group: "Relleno" as const, title: "2. Rellenos", ph: "Ej. Tradicional, Sin pasas, Queso crema...", val: fillLabel, setVal: setFillLabel, extra: fillExtra, setExtra: setFillExtra },
                    { group: "Cobertura" as const, title: "3. Coberturas", ph: "Ej. Papelón, Hojaldre, Ajonjolí...", val: topLabel, setVal: setTopLabel, extra: topExtra, setExtra: setTopExtra },
                  ]
                ).map((sec) => {
                  const choices = drawerProd.optionGroups.find((g) => g.name === sec.group)?.choices ?? [];
                  return (
                    <div key={sec.group} className="rounded-lg border border-[#2E2820] bg-[#141311] p-3 space-y-2">
                      <p className="text-[11px] font-semibold text-[#F5F1E6]">{sec.title}</p>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          placeholder={sec.ph}
                          value={sec.val}
                          onChange={(e) => sec.setVal(e.target.value)}
                          className="flex-1 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF]"
                        />
                        <div className="flex items-end gap-2">
                          <div>
                            <label className="block text-[10px] text-[#A8A29E]">+$ Adicional (CLP)</label>
                            <input
                              type="number"
                              aria-label={`Costo adicional ${sec.group}`}
                              placeholder="0"
                              value={sec.extra}
                              onChange={(e) => sec.setExtra(e.target.value)}
                              className="w-28 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF]"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              addOptionToDrawer(sec.group, sec.val, sec.extra);
                              sec.setVal("");
                              sec.setExtra("0");
                            }}
                            className="rounded-lg bg-[#D4AF37] px-3.5 py-1.5 font-semibold text-[#0B0B0B]"
                          >
                            + Agregar
                          </button>
                        </div>
                      </div>
                      {choices.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {choices.map((c) => (
                            <span key={c.label} className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#0B0B0B] px-2.5 py-0.5 text-[11px] text-[#F5F1E6]">
                              {c.label} {(c.extraPrice ?? 0) !== 0 ? `(${c.extraPrice! > 0 ? "+" : ""}${formatPrice(c.extraPrice!)})` : ""}
                              <button type="button" onClick={() => removeOptionFromDrawer(sec.group, c.label)} className="text-rose-400 hover:text-rose-300" aria-label={`Quitar ${c.label}`}>×</button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Matriz automática de Sub-SKUs */}
              <div className="space-y-2">
                <p className="font-semibold text-[#FFFFFF]">Sub-SKUs generados ({drawerProd.subSkus?.length ?? 0})</p>
                <div className="space-y-1.5">
                  {(drawerProd.subSkus ?? []).map((sub) => (
                    <div key={sub.subSku} className="flex items-center justify-between rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2">
                      <div>
                        <p className="font-semibold text-[#D4AF37]">{sub.subSku}</p>
                        <p className="text-[11px] text-[#A8A29E]">{sub.label} · {formatPrice(sub.price)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDrawerProd({
                            ...drawerProd,
                            subSkus: (drawerProd.subSkus ?? []).map((x) => (x.subSku === sub.subSku ? { ...x, available: !x.available } : x)),
                          })
                        }
                      >
                        <AdminStatusBadge tone={sub.available ? "success" : "error"} label={sub.available ? "Disponible" : "Desactivado"} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#2E2820] bg-[#0B0B0B] px-5 py-3 text-xs">
              <button type="button" onClick={() => setDrawerProd(null)} className="rounded-full border border-[#2E2820] px-4 py-1.5 text-[#F5F1E6]">Cancelar</button>
              <button type="button" onClick={saveDrawerProduct} className="rounded-full bg-[#D4AF37] px-5 py-1.5 font-semibold text-[#0B0B0B]">Guardar producto</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
