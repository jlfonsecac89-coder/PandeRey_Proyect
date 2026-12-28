import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Fraunces, Work_Sans, Geist_Mono } from "next/font/google";
import { CookieConsentGate } from "@/components/legal/CookieConsentGate";
import { WebVitalsReporter } from "@/components/analytics/WebVitalsReporter";
import "./globals.css";
import { cn } from "@/lib/utils";

const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

const workSans = Work_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://panderey.cl").replace(/\/$/, "");
const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();

export const viewport: Viewport = {
  themeColor: "#0B0B0B",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Pan de Rey | Panadería Artesanal Premium en Santiago",
    template: "%s | Pan de Rey",
  },
  description:
    "Panadería, pastelería y cafetería artesanal chilena y venezolana en Santiago. Marraqueta crujiente, pan de jamón por encargo, hallullas y pastelería con retiro en tienda o despacho.",
  keywords: [
    "Pan de Rey",
    "panadería artesanal Santiago",
    "pan de jamón Chile",
    "marraqueta artesanal",
    "hallulla artesanal",
    "pastelería Santiago",
    "panadería venezolana Chile",
    "pedidos online panadería",
  ],
  authors: [{ name: "Pan de Rey", url: SITE_URL }],
  creator: "Pan de Rey",
  publisher: "Pan de Rey",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "es_CL",
    url: SITE_URL,
    siteName: "Pan de Rey",
    title: "Pan de Rey | Panadería Artesanal Premium",
    description:
      "Dos tradiciones en un mismo horno: marraqueta crujiente, pan de jamón artesanal y pastelería de autor en Santiago.",
    images: [
      {
        url: "/preview/hero.jpg",
        width: 1200,
        height: 630,
        alt: "Pan de Rey — Panadería Artesanal Premium",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pan de Rey | Panadería Artesanal Premium",
    description:
      "Panadería y pastelería artesanal chilena y venezolana. Retiro en sucursal o despacho a domicilio.",
    images: ["/preview/hero.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Pan de Rey",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icons/icon-192.png",
    shortcut: "/favicon.ico",
    apple: "/icons/apple-touch-icon.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-CL"
      className={cn("h-full", "antialiased", fraunces.variable, workSans.variable, geistMono.variable, "font-sans")}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <CookieConsentGate />
        <WebVitalsReporter />
        {GA_ID ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${GA_ID}', { anonymize_ip: true });`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
