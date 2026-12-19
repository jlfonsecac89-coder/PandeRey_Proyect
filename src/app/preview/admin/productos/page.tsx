"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { INITIAL_ADMIN_PRODUCTS, type AdminProductItem } from "@/lib/preview/admin-demo-data";
import { formatPrice } from "@/lib/preview/demo-data";

const SAMPLE_PHOTOS = ["/preview/hojarasca.jpg", "/preview/obrador.jpg", "/preview/kuchen.jpg", "/preview/marraqueta.jpg", "/preview/berlin.jpg", "/preview/jamon.jpg"];

export default function AdminPreviewProductsPage() {
  const [products, setProducts] = useState<AdminProductItem[]>(INITIAL_ADMIN_PRODUCTS);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("Todas");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<AdminProductItem | null>(null);
  const [drawerTab, setDrawerTab] = useState<"general" | "fotos" | "variantes">("general");
  const [newGroupName, setNewGroupName] = useState("Cobertura");
  const [newChoiceLabel, setNewChoiceLabel] = useState("");
  const [newChoiceExtra, setNewChoiceExtra] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const cats = ["Todas", "Panes", "Pastelería", "Dulces", "Salados", "Navidad"];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== "Todas" && p.category !== catFilter) return false;
      if (q && !`${p.name} ${p.sku}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, search, catFilter]);

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  }

  function toggleField(id: string, field: "isActive" | "isAvailable") {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: !p[field] } : p)));
    notify("Estado actualizado en el mockup.");
  }

  function bulkUpdate(field: "isActive" | "isAvailable", value: boolean) {
    setProducts((prev) => prev.map((p) => (selectedIds.includes(p.id) ? { ...p, [field]: value } : p)));
    setSelectedIds([]);
    notify("Acción masiva aplicada.");
  }

  function openNewProduct() {
    setDrawerTab("general");
    setEditing({
      id: `p-${Date.now()}`,
      sku: "PAN-NEW-008",
      name: "Nuevo producto artesanal",
      department: "Pastelería",
      category: "Pastelería",
      price: 5990,
      isActive: true,
      isAvailable: true,
      photos: ["/preview/obrador.jpg"],
      optionGroups: [],
    });
  }

  function saveDrawer() {
    if (!editing) return;
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === editing.id);
      return exists ? prev.map((p) => (p.id === editing.id ? editing : p)) : [editing, ...prev];
    });
    setEditing(null);
    notify(`Producto "${editing.name}" guardado.`);
  }

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Catálogo Pro</p>
          <h1 className="mt-1 text-[1.75rem] font-semibold text-[#FFFFFF]">Productos, fotos y variantes</h1>
        </div>
        <button type="button" onClick={openNewProduct} className="inline-flex h-10 items-center rounded-full bg-[#D4AF37] px-5 text-[13.5px] font-semibold text-[#0B0B0B] hover:bg-[#F5F1E6]">
          + Crear producto
        </button>
      </div>

      {toast && (
        <div className="rounded-xl border border-[#D4AF37]/60 bg-[#1C1915] px-4 py-2.5 text-[13px] text-[#D4AF37]">
          {toast}
        </div>
      )}

      {/* KPIs rápidos */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Total catálogo", products.length],
          ["Activos en tienda", products.filter((p) => p.isActive).length],
          ["No disponibles", products.filter((p) => !p.isAvailable).length],
          ["Con variantes", products.filter((p) => p.optionGroups.length > 0).length],
        ].map(([label, val]) => (
          <div key={String(label)} className="rounded-xl border border-[#2E2820] bg-[#1C1915] p-4">
            <p className="text-[12px] text-[#B2A996]">{label}</p>
            <p className="pdr-num mt-1 text-[1.5rem] font-semibold text-[#FFFFFF]">{val}</p>
          </div>
        ))}
      </div>

      {/* Filtros + Acciones masivas */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#2E2820] bg-[#1C1915] p-3.5">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre o SKU..."
          className="min-h-9 min-w-[200px] flex-1 rounded-xl border border-[#2E2820] bg-[#0B0B0B] px-3.5 text-[13.5px] text-[#FFFFFF] placeholder:text-[#B2A996] focus:border-[#D4AF37] focus:outline-none sm:max-w-[280px]"
        />
        <div className="flex flex-wrap gap-1.5">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`rounded-full border px-3 py-1 text-[12.5px] transition-colors ${
                catFilter === c ? "border-[#D4AF37] bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "border-[#2E2820] text-[#F5F1E6] hover:border-[#A3835B]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {selectedIds.length > 0 && (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <span className="text-[12px] text-[#D4AF37]">{selectedIds.length} selec.</span>
            <button type="button" onClick={() => bulkUpdate("isAvailable", true)} className="rounded-full border border-[#D4AF37]/60 px-3 py-1 text-[12px] text-[#D4AF37]">Marcar disponible</button>
            <button type="button" onClick={() => bulkUpdate("isAvailable", false)} className="rounded-full border border-[#2E2820] px-3 py-1 text-[12px] text-[#B2A996]">Marcar agotado</button>
          </div>
        )}
      </div>

      {/* Tabla con switches en vivo */}
      <div className="overflow-x-auto rounded-2xl border border-[#2E2820] bg-[#1C1915]">
        <table className="w-full text-left text-[13.5px]">
          <thead className="border-b border-[#2E2820] text-[11.5px] uppercase tracking-wider text-[#B2A996]">
            <tr>
              <th className="p-3.5 w-10">
                <input
                  type="checkbox"
                  checked={filtered.length > 0 && selectedIds.length === filtered.length}
                  onChange={(e) => setSelectedIds(e.target.checked ? filtered.map((p) => p.id) : [])}
                  aria-label="Seleccionar todos"
                  className="h-4 w-4 accent-[#D4AF37]"
                />
              </th>
              <th className="p-3.5">Producto</th>
              <th className="p-3.5">Categoría</th>
              <th className="p-3.5">Precio</th>
              <th className="p-3.5">Fotos / Variantes</th>
              <th className="p-3.5">Activo</th>
              <th className="p-3.5">Disponible</th>
              <th className="p-3.5 text-right">Editar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2E2820]">
            {filtered.map((p) => (
              <tr key={p.id} className="transition-colors hover:bg-[#0B0B0B]/55">
                <td className="p-3.5">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(p.id)}
                    onChange={(e) => setSelectedIds((prev) => (e.target.checked ? [...prev, p.id] : prev.filter((x) => x !== p.id)))}
                    aria-label={`Seleccionar ${p.name}`}
                    className="h-4 w-4 accent-[#D4AF37]"
                  />
                </td>
                <td className="p-3.5">
                  <div className="flex items-center gap-3">
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#0B0B0B]">
                      <Image src={p.photos[0] ?? "/preview/obrador.jpg"} alt="" fill sizes="44px" className="object-cover" />
                    </div>
                    <div>
                      <p className="font-semibold text-[#FFFFFF]">{p.name}</p>
                      <p className="font-mono text-[11.5px] text-[#B2A996]">{p.sku}</p>
                    </div>
                  </div>
                </td>
                <td className="p-3.5 text-[#F5F1E6]">{p.category}</td>
                <td className="p-3.5 pdr-num font-semibold text-[#D4AF37]">{formatPrice(p.price)}</td>
                <td className="p-3.5 text-[12.5px] text-[#B2A996]">
                  {p.photos.length} fotos · {p.optionGroups.length ? `${p.optionGroups.length} grupos` : "Simple"}
                </td>
                <td className="p-3.5">
                  <button
                    type="button"
                    onClick={() => toggleField(p.id, "isActive")}
                    aria-pressed={p.isActive}
                    className={`rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                      p.isActive ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#0B0B0B] text-[#B2A996]"
                    }`}
                  >
                    {p.isActive ? "Activo" : "Oculto"}
                  </button>
                </td>
                <td className="p-3.5">
                  <button
                    type="button"
                    onClick={() => toggleField(p.id, "isAvailable")}
                    aria-pressed={p.isAvailable}
                    className={`rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                      p.isAvailable ? "border border-[#A3835B]/60 bg-[#0B0B0B] text-[#F5F1E6]" : "border border-red-400/40 bg-red-500/10 text-red-300"
                    }`}
                  >
                    {p.isAvailable ? "Disponible" : "Agotado"}
                  </button>
                </td>
                <td className="p-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => { setEditing({ ...p }); setDrawerTab("general"); }}
                    className="rounded-full border border-[#A3835B]/50 px-3.5 py-1 text-[12px] font-medium text-[#F5F1E6] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                  >
                    Editar →
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Drawer unificado de Producto (General + Fotos 1:1 + Variantes + Preview en vivo) */}
      {editing && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-xs" onClick={() => setEditing(null)} />
          <div className="relative flex h-full w-full max-w-4xl flex-col overflow-hidden border-l border-[#2E2820] bg-[#0B0B0B]">
            <div className="flex items-center justify-between border-b border-[#2E2820] bg-[#1C1915] px-6 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Editor unificado</p>
                <h2 className="text-[1.125rem] font-semibold text-[#FFFFFF]">{editing.name}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-[#2E2820] px-4 py-1.5 text-[13px] text-[#B2A996]">Cancelar</button>
                <button type="button" onClick={saveDrawer} className="rounded-full bg-[#D4AF37] px-5 py-1.5 text-[13px] font-semibold text-[#0B0B0B] hover:bg-[#F5F1E6]">Guardar cambios</button>
              </div>
            </div>

            <div className="grid flex-1 overflow-y-auto lg:grid-cols-12">
              <div className="space-y-5 p-6 lg:col-span-7">
                <div className="flex gap-2 border-b border-[#2E2820] pb-3">
                  {([
                    ["general", "1. General"],
                    ["fotos", `2. Fotos 1:1 (${editing.photos.length}/5)`],
                    ["variantes", `3. Variantes (${editing.optionGroups.length})`],
                  ] as const).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setDrawerTab(id)}
                      className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium ${
                        drawerTab === id ? "bg-[#D4AF37] font-semibold text-[#0B0B0B]" : "bg-[#1C1915] text-[#F5F1E6]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {drawerTab === "general" && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-1 text-[12.5px] text-[#B2A996] sm:col-span-2">
                      <span>Nombre del producto *</span>
                      <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="min-h-10 w-full rounded-xl border border-[#2E2820] bg-[#1C1915] px-3.5 text-[14px] text-[#FFFFFF]" />
                    </label>
                    <label className="space-y-1 text-[12.5px] text-[#B2A996]">
                      <span>SKU</span>
                      <input value={editing.sku} onChange={(e) => setEditing({ ...editing, sku: e.target.value })} className="min-h-10 w-full rounded-xl border border-[#2E2820] bg-[#1C1915] px-3.5 font-mono text-[13.5px] text-[#FFFFFF]" />
                    </label>
                    <label className="space-y-1 text-[12.5px] text-[#B2A996]">
                      <span>Categoría</span>
                      <select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className="min-h-10 w-full rounded-xl border border-[#2E2820] bg-[#1C1915] px-3.5 text-[14px] text-[#FFFFFF]">
                        {cats.filter((c) => c !== "Todas").map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </label>
                    <label className="space-y-1 text-[12.5px] text-[#B2A996]">
                      <span>Precio CLP (IVA incl.)</span>
                      <input type="number" value={editing.price} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) || 0 })} className="min-h-10 w-full rounded-xl border border-[#2E2820] bg-[#1C1915] px-3.5 text-[14px] text-[#FFFFFF]" />
                    </label>
                    <div className="flex items-end gap-3">
                      <label className="flex items-center gap-2 text-[13px] text-[#F5F1E6]">
                        <input type="checkbox" checked={editing.isActive} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} className="h-4 w-4 accent-[#D4AF37]" />
                        Activo
                      </label>
                      <label className="flex items-center gap-2 text-[13px] text-[#F5F1E6]">
                        <input type="checkbox" checked={editing.isAvailable} onChange={(e) => setEditing({ ...editing, isAvailable: e.target.checked })} className="h-4 w-4 accent-[#D4AF37]" />
                        Disponible
                      </label>
                    </div>
                  </div>
                )}

                {drawerTab === "fotos" && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-dashed border-[#A3835B]/60 bg-[#1C1915] p-5 text-center">
                      <p className="text-[13.5px] font-medium text-[#FFFFFF]">Arrastra tus fotos aquí (formato 1:1 recomendado)</p>
                      <p className="mt-1 text-[12px] text-[#B2A996]">En el mockup puedes agregar una foto de ejemplo con 1 clic:</p>
                      <div className="mt-3 flex flex-wrap justify-center gap-2">
                        {SAMPLE_PHOTOS.map((src) => (
                          <button
                            key={src}
                            type="button"
                            disabled={editing.photos.length >= 5}
                            onClick={() => setEditing({ ...editing, photos: [...editing.photos, src] })}
                            className="rounded-full border border-[#2E2820] bg-[#0B0B0B] px-3 py-1 text-[11.5px] text-[#D4AF37] hover:border-[#D4AF37] disabled:opacity-40"
                          >
                            + {src.replace("/preview/", "")}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      {editing.photos.map((src, idx) => (
                        <div key={src + idx} className="group relative aspect-square overflow-hidden rounded-xl border border-[#2E2820] bg-[#1C1915]">
                          <Image src={src} alt="" fill sizes="160px" className="object-cover" />
                          {idx === 0 && (
                            <span className="absolute left-2 top-2 rounded-full bg-[#D4AF37] px-2 py-0.5 text-[10px] font-semibold text-[#0B0B0B]">Portada</span>
                          )}
                          <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between gap-1">
                            {idx > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...editing.photos];
                                  [next[0], next[idx]] = [next[idx], next[0]];
                                  setEditing({ ...editing, photos: next });
                                }}
                                className="rounded-full bg-[#0B0B0B]/85 px-2 py-0.5 text-[10px] text-[#D4AF37]"
                              >
                                Hacer portada
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setEditing({ ...editing, photos: editing.photos.filter((_, k) => k !== idx) })}
                              className="ml-auto rounded-full bg-[#0B0B0B]/85 px-2 py-0.5 text-[10px] text-red-300"
                            >
                              Quitar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {drawerTab === "variantes" && (
                  <div className="space-y-4">
                    {editing.optionGroups.map((g, gIdx) => (
                      <div key={g.name + gIdx} className="rounded-xl border border-[#2E2820] bg-[#1C1915] p-4">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-[#FFFFFF]">{g.name}</p>
                          <button
                            type="button"
                            onClick={() => setEditing({ ...editing, optionGroups: editing.optionGroups.filter((_, i) => i !== gIdx) })}
                            className="text-[12px] text-red-300 hover:underline"
                          >
                            Eliminar grupo
                          </button>
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {g.choices.map((c, cIdx) => (
                            <span key={c.label + cIdx} className="inline-flex items-center gap-1.5 rounded-full border border-[#A3835B]/50 bg-[#0B0B0B] px-3 py-1 text-[12px] text-[#F5F1E6]">
                              {c.label}{c.extraPrice ? ` (+${formatPrice(c.extraPrice)})` : ""}
                              <button
                                type="button"
                                onClick={() => {
                                  const nextGroups = editing.optionGroups.map((grp, i) =>
                                    i === gIdx ? { ...grp, choices: grp.choices.filter((_, j) => j !== cIdx) } : grp,
                                  );
                                  setEditing({ ...editing, optionGroups: nextGroups });
                                }}
                                className="text-[#B2A996] hover:text-red-300"
                              >
                                ✕
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}

                    <div className="space-y-3 rounded-xl border border-[#2E2820] bg-[#1C1915] p-4">
                      <p className="text-[12.5px] font-semibold text-[#D4AF37]">Agregar opción de variante</p>
                      <div className="grid gap-2 sm:grid-cols-3">
                        <input value={newGroupName} onChange={(e) => setNewGroupName(e.target.value)} placeholder="Grupo (ej. Relleno)" className="min-h-9 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 text-[13px] text-[#FFFFFF]" />
                        <input value={newChoiceLabel} onChange={(e) => setNewChoiceLabel(e.target.value)} placeholder="Opción (ej. Chocolate)" className="min-h-9 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 text-[13px] text-[#FFFFFF]" />
                        <input type="number" value={newChoiceExtra} onChange={(e) => setNewChoiceExtra(e.target.value)} placeholder="Recargo $ (ej. 1500)" className="min-h-9 rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 text-[13px] text-[#FFFFFF]" />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!newGroupName.trim() || !newChoiceLabel.trim()) return;
                          const extra = Number(newChoiceExtra) || undefined;
                          const idx = editing.optionGroups.findIndex((g) => g.name.toLowerCase() === newGroupName.trim().toLowerCase());
                          const nextGroups = [...editing.optionGroups];
                          if (idx >= 0) {
                            nextGroups[idx] = { ...nextGroups[idx], choices: [...nextGroups[idx].choices, { label: newChoiceLabel.trim(), extraPrice: extra }] };
                          } else {
                            nextGroups.push({ name: newGroupName.trim(), choices: [{ label: newChoiceLabel.trim(), extraPrice: extra }] });
                          }
                          setEditing({ ...editing, optionGroups: nextGroups });
                          setNewChoiceLabel("");
                          setNewChoiceExtra("");
                        }}
                        className="rounded-full border border-[#D4AF37] px-4 py-1.5 text-[12.5px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B0B0B]"
                      >
                        + Agregar al grupo
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Vista previa en vivo de cómo se verá en la tienda */}
              <div className="border-t border-[#2E2820] bg-[#12100D] p-6 lg:col-span-5 lg:border-l lg:border-t-0">
                <p className="mb-3 text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Vista previa en tienda</p>
                <div className="mx-auto max-w-[260px] rounded-2xl border border-[#2E2820] bg-[#1C1915] p-3">
                  <div className="relative aspect-square overflow-hidden rounded-xl bg-[#0B0B0B]">
                    <Image src={editing.photos[0] ?? "/preview/obrador.jpg"} alt="" fill sizes="240px" className={`object-cover ${editing.isAvailable ? "" : "grayscale brightness-75"}`} />
                    {!editing.isAvailable && (
                      <span className="absolute left-2 top-2 rounded-full border border-[#A3835B]/60 bg-[#0B0B0B]/90 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#F5F1E6]">No disponible</span>
                    )}
                    {editing.photos.length > 1 && (
                      <span className="absolute right-2 top-2 rounded-full bg-[#0B0B0B]/80 px-2 py-0.5 text-[10px] text-[#F5F1E6]">1/{editing.photos.length}</span>
                    )}
                  </div>
                  <div className="pt-3">
                    <p className="text-[15px] font-semibold text-[#FFFFFF]">{editing.name}</p>
                    <p className="mt-0.5 text-[12px] text-[#B2A996]">{editing.category}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="pdr-num text-[15.5px] font-semibold text-[#FFFFFF]">{formatPrice(editing.price)}</span>
                      <span className="rounded-full bg-[#D4AF37] px-3 py-1 text-[12px] font-semibold text-[#0B0B0B]">
                        {editing.optionGroups.length ? "Opciones" : "+ Agregar"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
