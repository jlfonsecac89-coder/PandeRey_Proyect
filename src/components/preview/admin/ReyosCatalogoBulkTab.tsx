"use client";

import { useState } from "react";
import { AdminStatusBadge } from "@/components/preview/admin/AdminStatusBadge";
import {
  buildComboSignature,
  generateParentSku,
  generateSubSku,
  isValidCatalogName,
  normalizeCatalogText,
} from "@/lib/preview/reyos-catalog-utils";
import type { ExtendedCatalogProduct } from "@/lib/preview/reyos-store";

const SAMPLE_ROWS = [
  ["nombre", "departamento", "categoria", "variante", "relleno", "cobertura", "precio", "descripcion"],
  ["Pan de Jamón Artesanal", "Temporada Navidad", "Navidad", "Kilo", "Jamón y pasas", "Papelón", "19990", "Receta tradicional navideña"],
  ["Pan de Jamón Artesanal", "Temporada Navidad", "Navidad", "Medio Kilo", "Sin pasas", "Ajonjolí", "11990", "Formato medio kilo sin pasas"],
  ["Marraqueta", "Panadería", "Panes", "", "", "", "3290", "Actualización de precio masa madre"],
  ["Marraqueta", "Panadería", "Panes", "", "", "", "3290", "Fila duplicada dentro del mismo archivo"],
  ["Producto @@@ Inválido", "Panadería", "Panes", "", "", "", "-50", "Error de validación"],
];

const INITIAL_PASTE = SAMPLE_ROWS.map((r) => r.join("\t")).join("\n");

function buildExcelXml(rows: string[][]): string {
  const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const xmlRows = rows
    .map(
      (row) =>
        `<Row>${row
          .map((cell) => `<Cell><Data ss:Type="String">${esc(cell)}</Data></Cell>`)
          .join("")}</Row>`
    )
    .join("");
  return `<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Productos"><Table>${xmlRows}</Table></Worksheet></Workbook>`;
}

function parseExcelXmlOrText(content: string): string[][] {
  if (content.includes("<Workbook") && content.includes("<Row>")) {
    const rowMatches = [...content.matchAll(/<Row>([\s\S]*?)<\/Row>/g)];
    return rowMatches.map((rm) =>
      [...rm[1].matchAll(/<Data[^>]*>([\s\S]*?)<\/Data>/g)].map((cm) => cm[1].trim())
    );
  }
  const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const sep = lines[0]?.includes("\t") ? "\t" : lines[0]?.includes(";") ? ";" : ",";
  return lines.map((l) => l.split(sep).map((c) => c.trim()));
}

export interface DryRunRow {
  rowNum: number;
  name: string;
  department: string;
  category: string;
  variant: string;
  filling: string;
  topping: string;
  price: number;
  description: string;
  generatedSku: string;
  action: "crear" | "actualizar" | "omitir" | "error";
  detail: string;
}

export function ReyosCatalogoBulkTab({
  products,
  departments,
  categories,
  canEdit,
  onApplyImport,
}: {
  products: ExtendedCatalogProduct[];
  departments: string[];
  categories: string[];
  canEdit: boolean;
  onApplyImport: (rows: DryRunRow[]) => void;
}) {
  const [rawText, setRawText] = useState(INITIAL_PASTE);
  const [dryRun, setDryRun] = useState<DryRunRow[] | null>(null);
  const [lastSummary, setLastSummary] = useState("");

  const downloadExcelModel = () => {
    const xml = buildExcelXml(SAMPLE_ROWS.slice(0, 3));
    const blob = new Blob([xml], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "modelo_carga_masiva_pan_de_rey.xls";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const matrix = parseExcelXmlOrText(text);
    setRawText(matrix.map((r) => r.join("\t")).join("\n"));
    setDryRun(null);
  };

  const runDryRun = () => {
    const matrix = parseExcelXmlOrText(rawText);
    const seenCombos = new Set<string>();

    const existingByCombo = new Map<string, ExtendedCatalogProduct>();
    for (const p of products) {
      existingByCombo.set(buildComboSignature(p.name), p);
      for (const og of p.optionGroups) {
        for (const ch of og.choices) {
          existingByCombo.set(buildComboSignature(p.name, ch.label), p);
          existingByCombo.set(buildComboSignature(p.name, "", ch.label), p);
        }
      }
    }

    const parsed: DryRunRow[] = matrix.slice(1).map((cols, i) => {
      const [name = "", dept = "", cat = "", variant = "", filling = "", topping = "", priceRaw = "0", description = ""] = cols;
      const price = Number(priceRaw);
      const deptVal = dept || departments[0] || "Panadería";
      const catVal = cat || categories[0] || "Panes";

      if (!isValidCatalogName(name)) {
        return {
          rowNum: i + 2,
          name: name || "—",
          department: deptVal,
          category: catVal,
          variant,
          filling,
          topping,
          price,
          description,
          generatedSku: "—",
          action: "error",
          detail: "Nombre inválido o vacío (regex)",
        };
      }
      if (!Number.isFinite(price) || price <= 0) {
        return {
          rowNum: i + 2,
          name,
          department: deptVal,
          category: catVal,
          variant,
          filling,
          topping,
          price,
          description,
          generatedSku: "—",
          action: "error",
          detail: "Precio debe ser > 0",
        };
      }

      const comboKey = buildComboSignature(name, variant, filling, topping);
      if (seenCombos.has(comboKey)) {
        return {
          rowNum: i + 2,
          name,
          department: deptVal,
          category: catVal,
          variant,
          filling,
          topping,
          price,
          description,
          generatedSku: "—",
          action: "omitir",
          detail: "Combinación duplicada en archivo",
        };
      }
      seenCombos.add(comboKey);

      const existing = existingByCombo.get(comboKey);
      if (existing) {
        const changed =
          existing.price !== price ||
          normalizeCatalogText(existing.department) !== normalizeCatalogText(deptVal) ||
          normalizeCatalogText(existing.category) !== normalizeCatalogText(catVal);
        return {
          rowNum: i + 2,
          name,
          department: deptVal,
          category: catVal,
          variant,
          filling,
          topping,
          price,
          description,
          generatedSku: existing.sku,
          action: changed ? "actualizar" : "omitir",
          detail: changed ? `Actualiza SKU ${existing.sku}` : "Sin cambios (omitido)",
        };
      }

      const parentSku = generateParentSku(products.length + i + 1);
      const subSku = generateSubSku(parentSku, 0);
      return {
        rowNum: i + 2,
        name,
        department: deptVal,
        category: catVal,
        variant,
        filling,
        topping,
        price,
        description,
        generatedSku: subSku,
        action: "crear",
        detail: `SKU correlativo: ${subSku}`,
      };
    });
    setDryRun(parsed);
  };

  const counts = dryRun
    ? {
        crear: dryRun.filter((r) => r.action === "crear").length,
        actualizar: dryRun.filter((r) => r.action === "actualizar").length,
        omitir: dryRun.filter((r) => r.action === "omitir").length,
        error: dryRun.filter((r) => r.action === "error").length,
      }
    : null;

  return (
    <div className="rounded-xl border border-[#2E2820] bg-[#161616] p-5 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#FFFFFF]">Carga Masiva en Excel (SKU Numérico Correlativo + Dry-Run)</h2>
          <p className="text-[#A8A29E]">
            Sin SKU en el archivo: descarga el modelo Excel, carga tu planilla (o pega filas desde Excel) y valida la combinación <code>nombre + variante + relleno + cobertura</code>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={downloadExcelModel} className="rounded-full border border-[#D4AF37]/50 px-3.5 py-1.5 font-semibold text-[#D4AF37]">
            ↓ Descargar modelo Excel (.xls)
          </button>
          <label className="cursor-pointer rounded-full border border-[#2E2820] bg-[#0B0B0B] px-3.5 py-1.5 font-semibold text-[#F5F1E6] hover:border-[#D4AF37]">
            ↑ Cargar archivo Excel (.xls / .csv)
            <input type="file" accept=".xls,.xlsx,.csv,.tsv,.txt" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </div>

      <textarea rows={6} value={rawText} onChange={(e) => { setRawText(e.target.value); setDryRun(null); }} className="w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] p-3 font-mono text-[#F5F1E6]" />

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={runDryRun} className="rounded-full border border-[#D4AF37] px-4 py-1.5 font-semibold text-[#D4AF37]">
          Previsualizar (Dry-Run)
        </button>
        {dryRun && counts && (
          <button
            type="button"
            disabled={!canEdit || counts.crear + counts.actualizar === 0}
            onClick={() => {
              onApplyImport(dryRun);
              setLastSummary(`Importación aplicada: ${counts.crear} creados, ${counts.actualizar} actualizados, ${counts.omitir} omitidos, ${counts.error} con error.`);
              setDryRun(null);
            }}
            className="rounded-full bg-[#D4AF37] px-4 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40"
          >
            Confirmar importación ({counts.crear + counts.actualizar} cambios)
          </button>
        )}
        {lastSummary && <span className="text-[#4ADE80]">{lastSummary}</span>}
      </div>

      {dryRun && counts && (
        <div className="space-y-2.5">
          <div className="rounded-lg border border-[#D4AF37]/40 bg-[#0B0B0B] px-3.5 py-2 text-[#F5F1E6]">
            <strong>Resumen Dry-Run:</strong> Se crearán <strong className="text-[#4ADE80]">{counts.crear}</strong> · se actualizarán <strong className="text-[#D4AF37]">{counts.actualizar}</strong> · se omitirán <strong>{counts.omitir}</strong> · <strong className="text-rose-400">{counts.error} con error</strong>.
          </div>
          <div className="space-y-1.5">
            {dryRun.map((r) => (
              <div key={r.rowNum} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2">
                <span>
                  Fila {r.rowNum}: <strong className="text-[#FFFFFF]">{r.name}</strong>
                  {[r.variant, r.filling, r.topping].filter(Boolean).length > 0 && ` (${[r.variant, r.filling, r.topping].filter(Boolean).join(" · ")})`}
                </span>
                <AdminStatusBadge
                  tone={r.action === "error" ? "error" : r.action === "omitir" ? "warning" : "success"}
                  label={`${r.action.toUpperCase()}: ${r.detail}`}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
