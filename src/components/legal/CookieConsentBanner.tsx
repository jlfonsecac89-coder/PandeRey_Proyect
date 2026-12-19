"use client";

import { useEffect, useRef, useState } from "react";
import { saveCookieConsent } from "@/lib/legal/cookie-consent";

const STORAGE_KEY = "pdr_cookie_consent";

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [saving, setSaving] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);

  // Se carga después del montaje a propósito (no en un lazy initializer):
  // localStorage no existe en el render de servidor, y leerlo en el primer
  // render de cliente causaría un mismatch de hidratación.
  useEffect(() => {
    const decided = localStorage.getItem(STORAGE_KEY);
    if (!decided) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVisible(true);
    }
  }, []);

  // El banner es `fixed` al fondo del viewport — sin este padding, tapa
  // (e intercepta clics de) cualquier botón que también viva al fondo de la
  // página, ej. el formulario de baja de cuenta en /cuenta/datos. Se mide el
  // alto real porque "Personalizar" cambia la altura del banner.
  useEffect(() => {
    if (!visible) {
      document.body.style.paddingBottom = "";
      return;
    }
    const el = bannerRef.current;
    if (!el) return;
    const applyPadding = () => {
      document.body.style.paddingBottom = `${el.offsetHeight}px`;
    };
    applyPadding();
    const observer = new ResizeObserver(applyPadding);
    observer.observe(el);
    return () => {
      observer.disconnect();
      document.body.style.paddingBottom = "";
    };
  }, [visible, customizing]);

  async function decide(nextAnalytics: boolean, nextMarketing: boolean) {
    setSaving(true);
    await saveCookieConsent(nextAnalytics, nextMarketing);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ analytics: nextAnalytics, marketing: nextMarketing, decidedAt: new Date().toISOString() }),
    );
    setVisible(false);
    setSaving(false);
  }

  if (!visible) return null;

  return (
    <div
      ref={bannerRef}
      role="dialog"
      aria-label="Preferencias de cookies"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-[#2E2820] bg-[#141412]/95 p-4 text-[#F5F1E6] shadow-[0_-12px_32px_rgba(0,0,0,0.75)] backdrop-blur"
    >
      <div className="mx-auto max-w-4xl">
        <p className="text-sm leading-relaxed text-[#F5F1E6]">
          Usamos cookies necesarias para que el sitio funcione (carrito, sesión) y, si nos das permiso, cookies de
          analítica y marketing. Puedes elegir qué aceptar.
        </p>

        {customizing && (
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2 text-[#B2A996]">
              <input type="checkbox" checked disabled className="h-4 w-4 accent-[#D4AF37]" />
              Necesarias (siempre activas)
            </label>
            <label className="flex items-center gap-2 text-[#F5F1E6] cursor-pointer">
              <input
                type="checkbox"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
                className="h-4 w-4 accent-[#D4AF37]"
              />
              Analítica
            </label>
            <label className="flex items-center gap-2 text-[#F5F1E6] cursor-pointer">
              <input
                type="checkbox"
                checked={marketing}
                onChange={(e) => setMarketing(e.target.checked)}
                className="h-4 w-4 accent-[#D4AF37]"
              />
              Marketing
            </label>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          {customizing ? (
            <button
              type="button"
              disabled={saving}
              onClick={() => decide(analytics, marketing)}
              className="rounded-full bg-[#D4AF37] px-5 py-2 text-sm font-semibold text-[#0B0B0B] transition hover:bg-[#E2C15A] disabled:opacity-50"
            >
              Guardar preferencias
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => decide(true, true)}
                className="rounded-full bg-[#D4AF37] px-5 py-2 text-sm font-semibold text-[#0B0B0B] transition hover:bg-[#E2C15A] disabled:opacity-50"
              >
                Aceptar todas
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => decide(false, false)}
                className="rounded-full border border-[#A3835B]/60 bg-[#0B0B0B] px-5 py-2 text-sm font-medium text-[#F5F1E6] transition hover:border-[#D4AF37] hover:text-[#D4AF37] disabled:opacity-50"
              >
                Solo necesarias
              </button>
              <button
                type="button"
                onClick={() => setCustomizing(true)}
                className="rounded-full border border-[#2E2820] px-4 py-2 text-sm font-medium text-[#D4AF37] transition hover:border-[#D4AF37] hover:bg-[#1C1915]"
              >
                Personalizar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
