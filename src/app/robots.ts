import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const SITE_URL = (await getSiteUrl()).replace(/\/$/, "");
  const disallowPrivate = [
    "/admin",
    "/admin-login",
    "/api/",
    "/auth/",
    "/carrito",
    "/checkout",
    "/cuenta",
    "/pedido",
    "/repartidor",
    "/preview",
  ];

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/tienda", "/tienda/", "/terminos", "/seguimiento", "/llms.txt"],
        disallow: disallowPrivate,
      },
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "GPTBot",
          "ClaudeBot",
          "Claude-Web",
          "anthropic-ai",
          "Google-Extended",
          "PerplexityBot",
          "Applebot-Extended",
        ],
        allow: ["/", "/tienda", "/tienda/", "/terminos", "/llms.txt"],
        disallow: disallowPrivate,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
