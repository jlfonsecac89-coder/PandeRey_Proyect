"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { categories, products } from "@/lib/preview/demo-data";
import { PreviewSeal } from "../../PreviewSeal";
import { usePreviewCart } from "../../PreviewCart";
import { E, ROMAN } from "../paths";
import { CartCount, CloseIcon } from "../VariantKit";

export function EditorialHeader() {
  const { setOpen } = usePreviewCart();
  const [menu, setMenu] = useState(false);
  const path = usePathname();
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- cerrar el índice al navegar
    setMenu(false);
  }, [path]);
  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menu]);

  const links = [["Tienda", `${E}/tienda`], ["Navidad", `${E}/tienda/navidad`], ["Cómo pedir", `${E}#como-pedir`]];
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-(--line) bg-(--paper)/92 backdrop-blur-md">
        <div className="pv-wrap flex h-16 items-center justify-between">
          <Link href={E} className="flex items-center gap-3" aria-label="Pan de Rey, inicio">
            <PreviewSeal size={38} />
            <span className="pve-serif text-[1.375rem] leading-none text-(--ivory)">Pan de Rey</span>
          </Link>
          <nav aria-label="Principal" className="hidden items-center gap-8 text-[14px] md:flex">
            {links.map(([l, h]) => (
              <Link key={h} href={h} aria-current={path === h ? "page" : undefined} className="pdr-link text-(--ivory) aria-[current=page]:text-(--accent)">{l}</Link>
            ))}
            <button type="button" onClick={() => setOpen(true)} className="pdr-link inline-flex items-baseline gap-1.5 text-(--ivory)">
              Pedido <span className="pve-serif text-[1.05rem] italic text-(--accent)">(<CartCount />)</span>
            </button>
          </nav>
          <div className="flex items-center gap-1 md:hidden">
            <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-baseline gap-1 px-2 text-[14px] text-(--ivory)">
              Pedido <span className="pve-serif italic text-(--accent)">(<CartCount />)</span>
            </button>
            <button type="button" onClick={() => setMenu(true)} aria-expanded={menu} aria-controls="pve-index" className="min-h-11 px-2 text-[14px] text-(--ivory) underline decoration-(--accent-aged) underline-offset-4">Índice</button>
          </div>
        </div>
      </header>

      <div id="pve-index" role="dialog" aria-modal="true" aria-label="Índice" inert={!menu}
        className={`fixed inset-0 z-[60] flex flex-col bg-(--paper) px-5 pb-8 transition-[opacity,transform] duration-500 ease-[cubic-bezier(.16,1,.3,1)] md:hidden ${menu ? "visible opacity-100" : "invisible -translate-y-2 opacity-0"}`}>
        <div className="flex h-16 items-center justify-between border-b border-(--line)">
          <span className="pve-serif text-[1.375rem] text-(--ivory)">Índice</span>
          <button type="button" onClick={() => setMenu(false)} aria-label="Cerrar índice" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-(--ivory) hover:bg-(--paper-2)"><CloseIcon /></button>
        </div>
        <nav aria-label="Capítulos" className="flex flex-1 flex-col">
          <Link href={`${E}/tienda`} className="flex items-baseline justify-between border-b border-(--line) py-4">
            <span className="pve-serif text-[1.75rem] text-(--ivory)">Toda la tienda</span><span className="pv-cap">{products.length}</span>
          </Link>
          {categories.map((c, i) => (
            <Link key={c.slug} href={`${E}/tienda/${c.slug}`} className="flex items-baseline gap-4 border-b border-(--line) py-4">
              <span className="pve-roman w-8 text-[1.1rem]">{ROMAN[i]}</span>
              <span className="pve-serif flex-1 text-[1.75rem] text-(--ivory)">{c.name}</span>
              <span className="pv-cap">{products.filter((p) => p.category === c.slug).length}</span>
            </Link>
          ))}
        </nav>
        <Link href={E} className="pv-cap pt-6">← Portada</Link>
      </div>
    </>
  );
}
