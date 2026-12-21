"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "pdr-pwa-dismissed";

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in window.navigator && (window.navigator as { standalone?: boolean }).standalone === true);
    if (standalone) return;

    try {
      if (localStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {}

    const ua = window.navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) && !("MSStream" in window);
    const safari = /^((?!chrome|android).)*safari/i.test(ua);
    if (ios && safari) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsIosSafari(true);
      setVisible(true);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  if (!visible) return null;

  function dismiss() {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {}
  }

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === "accepted") {
      setVisible(false);
    }
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-md rounded-2xl border border-[#D4AF37]/45 bg-[#141412]/95 p-3.5 shadow-2xl backdrop-blur-md sm:left-auto sm:right-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#2E2820] bg-[#0B0B0B] text-[#D4AF37]">
          {isIosSafari ? <Share className="h-4 w-4" /> : <Download className="h-4 w-4" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-semibold text-[#FFFFFF]">Instalar app Pan de Rey</p>
          {isIosSafari ? (
            <p className="mt-0.5 text-[12px] leading-snug text-[#A8A095]">
              En Safari pulsa <strong className="text-[#F5F1E6]">Compartir</strong> y luego{" "}
              <strong className="text-[#D4AF37]">Agregar a inicio</strong>.
            </p>
          ) : (
            <p className="mt-0.5 text-[12px] leading-snug text-[#A8A095]">
              Accede más rápido a tus pedidos y tienda desde tu pantalla de inicio.
            </p>
          )}
          {!isIosSafari && deferredPrompt && (
            <button
              type="button"
              onClick={handleInstall}
              className="mt-2.5 inline-flex min-h-8 items-center rounded-full bg-[#D4AF37] px-4 text-[12px] font-semibold text-[#0B0B0B] transition-colors hover:bg-[#E0BE52]"
            >
              Instalar aplicación
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Cerrar aviso de instalación"
          className="rounded-full p-1 text-[#A8A095] transition-colors hover:text-[#FFFFFF]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
