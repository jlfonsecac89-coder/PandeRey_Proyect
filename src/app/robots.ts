import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://panderey.cl").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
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
