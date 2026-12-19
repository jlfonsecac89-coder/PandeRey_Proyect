"use client";

import { useEffect, useState } from "react";

// Banner de cookies SOLO de demostración para /preview. No importa ni llama a
// saveCookieConsent (Server Action de producción), no hace fetch, y guarda la
// elección en una clave propia del mockup ("pdr-preview-cookie-demo"), distinta
// de la clave real "pdr_cookie_consent".
const KEY = "pdr-preview-cookie-demo";

export function PreviewCookieDemo() {
  const [visible, setVisible] = useState(false);
  const [config, setConfig] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- leer localStorage tras montar
    if (!localStorage.getItem(KEY)) setVisible(true);
  }, []);

  function decide(a: boolean, m: boolean) {
    localStorage.setItem(KEY, JSON.stringify({ analytics: a, marketing: m, demo: true }));
    setVisible(false);
  }

  if (!visible) return null;
  return (
    <div role="region" aria-label="Cookies (demostración)" data-preview-cookie-demo
      className="pdr-frost pdr-in fixed inset-x-3 bottom-3 z-[45] rounded-[22px] border border-(--line) p-5 shadow-[0_24px_60px_-24px_rgba(20,18,16,0.4)] md:inset-x-auto md:right-6 md:bottom-6 md:w-[420px]">
      <p className="flex items-center gap-2 text-[14px] font-medium">Cookies <span className="pdr-sim">demostración</span></p>
      <p className="mt-2 text-[14px] leading-relaxed text-(--mute)">
        Así se vería el aviso de cookies. En el mockup tu elección solo queda en este navegador y no se registra en ningún servicio.
      </p>
      {config && (
        <div className="mt-4 flex flex-col gap-2 text-[14px]">
          <label className="flex items-center gap-3"><input type="checkbox" checked disabled className="accent-(--accent)" /> Necesarias (siempre activas)</label>
          <label className="flex items-center gap-3"><input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="accent-(--accent)" /> Analítica</label>
          <label className="flex items-center gap-3"><input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="accent-(--accent)" /> Marketing</label>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {config ? (
          <button type="button" onClick={() => decide(analytics, marketing)} className="pdr-btn pdr-cta min-h-11 text-[14px]">Guardar preferencias</button>
        ) : (
          <>
            <button type="button" onClick={() => decide(true, true)} className="pdr-btn pdr-cta min-h-11 text-[14px]">Aceptar todas</button>
            <button type="button" onClick={() => decide(false, false)} className="pdr-btn pdr-ghost min-h-11 text-[14px]">Solo necesarias</button>
            <button type="button" onClick={() => setConfig(true)} className="pdr-link min-h-11 px-2 text-[14px] text-(--mute)">Configurar</button>
          </>
        )}
      </div>
    </div>
  );
}
