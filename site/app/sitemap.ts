import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const catalog = getCatalog();
  const root = siteUrl();
  const paths = [
    "",
    "/gallery",
    "/packs",
    "/mcp",
    ...catalog.packs.map((pack) => `/packs/${pack.slug}`),
    ...catalog.domains.map((domain) => `/domains/${domain.slug}`),
    ...catalog.entries.map((entry) => `/templates/${entry.id}`),
  ];
  return paths.map((path) => ({ url: `${root}${path}`, changeFrequency: "weekly", priority: path === "" ? 1 : 0.6 }));
}
