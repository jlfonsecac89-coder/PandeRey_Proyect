"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { productBySlug } from "@/lib/preview/demo-data";

// Carrito SOLO del mockup /preview. Vive en localStorage con su propia clave
// ("pdr-preview-cart"); no importa ni comparte estado con lib/cart, el
// checkout, pedidos, pagos ni Server Actions.
export type PreviewLine = { key: string; slug: string; qty: number; variant?: string; extraPrice?: number; day?: string };

type Ctx = {
  lines: PreviewLine[];
  count: number;
  total: number;
  open: boolean;
  bump: number;
  store: string;
  slot: string;
  setOpen: (v: boolean) => void;
  add: (slug: string, qty?: number, opts?: { variant?: string; extraPrice?: number; day?: string; openDrawer?: boolean }) => void;
  setQty: (key: string, qty: number) => void;
  clear: () => void;
  setStore: (id: string) => void;
  setSlot: (s: string) => void;
};

const PreviewCartContext = createContext<Ctx | null>(null);
const KEY = "pdr-preview-cart";

export function PreviewCartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<PreviewLine[]>([]);
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const [store, setStore] = useState("s1");
  const [slot, setSlot] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hidratar desde localStorage una sola vez
      if (raw) setLines(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines, ready]);

  const add = useCallback<Ctx["add"]>((slug, qty = 1, opts) => {
    const key = [slug, opts?.variant ?? "", opts?.day ?? ""].join("|");
    setLines((prev) => {
      const found = prev.find((l) => l.key === key);
      if (found) return prev.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l));
      return [...prev, { key, slug, qty, variant: opts?.variant, extraPrice: opts?.extraPrice, day: opts?.day }];
    });
    setBump((b) => b + 1);
    if (opts?.openDrawer) setOpen(true);
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    setLines((prev) => (qty <= 0 ? prev.filter((l) => l.key !== key) : prev.map((l) => (l.key === key ? { ...l, qty } : l))));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<Ctx>(() => {
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const total = lines.reduce((s, l) => s + ((productBySlug(l.slug)?.price ?? 0) + (l.extraPrice ?? 0)) * l.qty, 0);
    return { lines, count, total, open, bump, store, slot, setOpen, add, setQty, clear, setStore, setSlot };
  }, [lines, open, bump, store, slot, add, setQty, clear]);

  return <PreviewCartContext.Provider value={value}>{children}</PreviewCartContext.Provider>;
}

export function usePreviewCart() {
  const ctx = useContext(PreviewCartContext);
  if (!ctx) throw new Error("usePreviewCart fuera de PreviewCartProvider");
  return ctx;
}
