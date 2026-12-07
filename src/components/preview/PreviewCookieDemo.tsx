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
      className="fixed inset-x-3 bottom-3 z-[45] border border-(--pdr-line) bg-(--pdr-raised)/97 p-5 shadow-2xl backdrop-blur md:inset-x-auto md:right-6 md:bottom-6 md:w-[420px]">
      <p className="flex items-center gap-2"><span className="pdr-eyebrow text-(--pdr-sand)">Cookies</span><span className="pdr-sim">demostración</span></p>
      <p className="mt-2 text-sm leading-relaxed text-(--pdr-ivory)/85">
        Así se vería el aviso de cookies. En el mockup tu elección solo queda en este navegador y no se registra en ningún servicio.
      </p>
      {config && (
        <div className="mt-4 flex flex-col gap-2 text-sm">
          <label className="flex items-center gap-3"><input type="checkbox" checked disabled className="accent-(--pdr-gold)" /> Necesarias (siempre activas)</label>
          <label className="flex items-center gap-3"><input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="accent-(--pdr-gold)" /> Analítica</label>
          <label className="flex items-center gap-3"><input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="accent-(--pdr-gold)" /> Marketing</label>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {config ? (
          <button type="button" onClick={() => decide(analytics, marketing)} className="pdr-cta min-h-11 text-sm">Guardar preferencias</button>
        ) : (
          <>
            <button type="button" onClick={() => decide(true, true)} className="pdr-cta min-h-11 text-sm">Aceptar todas</button>
            <button type="button" onClick={() => decide(false, false)} className="pdr-ghost min-h-11 text-sm">Solo necesarias</button>
            <button type="button" onClick={() => setConfig(true)} className="min-h-11 px-2 text-sm text-(--pdr-sand) underline-offset-4 hover:text-(--pdr-ivory) hover:underline">Configurar</button>
          </>
        )}
      </div>
    </div>
  );
}
