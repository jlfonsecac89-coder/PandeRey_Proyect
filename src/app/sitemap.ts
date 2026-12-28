import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const SITE_URL = (await getSiteUrl()).replace(/\/$/, "");
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/tienda`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/terminos`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  try {
    const supabase = await createClient();
    const [{ data: categories }, { data: products }] = await Promise.all([
      supabase
        .from<{ slug: string }>("categories")
        .select("slug")
        .eq("is_active", true),
      supabase
        .from<{ slug: string; updated_at: string | null }>("products")
        .select("slug, updated_at")
        .eq("is_active", true),
    ]);

    for (const c of categories ?? []) {
      entries.push({
        url: `${SITE_URL}/tienda?categoria=${encodeURIComponent(c.slug)}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }

    for (const p of products ?? []) {
      entries.push({
        url: `${SITE_URL}/tienda/${encodeURIComponent(p.slug)}`,
        lastModified: p.updated_at ? new Date(p.updated_at) : now,
        changeFrequency: "weekly",
        priority: 0.85,
      });
    }
  } catch {
    // Fallback gracefully to static entries if DB is unavailable at build time
  }

  return entries;
}
