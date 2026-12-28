"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

function detectDeviceType(): "mobile" | "tablet" | "tv" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth;
  const ua = navigator.userAgent.toLowerCase();
  if (/smart-tv|smarttv|googletv|appletv|hbbtv|web0s|tizen/.test(ua) || w >= 1920) {
    return "tv";
  }
  if (w < 640) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

function sendVital(metric: string, value: number, rating: string, path: string) {
  const payload = JSON.stringify({
    metric,
    value,
    rating,
    path,
    device: detectDeviceType(),
  });
  if (navigator.sendBeacon) {
    const blob = new Blob([payload], { type: "application/json" });
    navigator.sendBeacon("/api/analytics/vitals", blob);
  } else {
    fetch("/api/analytics/vitals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }
}

export function WebVitalsReporter() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined" || typeof PerformanceObserver === "undefined") {
      return;
    }

    const navEntry = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;
    if (navEntry && navEntry.responseStart > 0) {
      const ttfb = navEntry.responseStart;
      sendVital("TTFB", ttfb, ttfb < 800 ? "good" : ttfb < 1800 ? "needs-improvement" : "poor", pathname);
    }

    let clsValue = 0;
    const observers: PerformanceObserver[] = [];

    try {
      const lcpObs = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) {
          const val = last.startTime;
          sendVital("LCP", val, val < 2500 ? "good" : val < 4000 ? "needs-improvement" : "poor", pathname);
        }
      });
      lcpObs.observe({ type: "largest-contentful-paint", buffered: true });
      observers.push(lcpObs);
    } catch {
      // Unsupported browser
    }

    try {
      const clsObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { hadRecentInput?: boolean; value?: number })[]) {
          if (!entry.hadRecentInput && typeof entry.value === "number") {
            clsValue += entry.value;
          }
        }
      });
      clsObs.observe({ type: "layout-shift", buffered: true });
      observers.push(clsObs);
    } catch {
      // Unsupported browser
    }

    const onHidden = () => {
      if (document.visibilityState === "hidden" && clsValue > 0) {
        sendVital("CLS", clsValue, clsValue < 0.1 ? "good" : clsValue < 0.25 ? "needs-improvement" : "poor", pathname);
      }
    };
    document.addEventListener("visibilitychange", onHidden);

    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      for (const obs of observers) obs.disconnect();
    };
  }, [pathname]);

  return null;
}
