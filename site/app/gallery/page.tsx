import type { Metadata } from "next";
import { CatalogBrowser } from "@/components/catalog-browser";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Template gallery",
  description: "Search and filter all 366 KonniBot templates by domain, category, goal, risk, and tool constraints.",
  alternates: { canonical: "/gallery" },
};

export default function GalleryPage() {
  const catalog = getCatalog();
  const counts = new Map<string, number>();
  for (const entry of catalog.entries) counts.set(entry.domain, (counts.get(entry.domain) ?? 0) + 1);
  return (
    <CatalogBrowser
      entries={catalog.entries}
      domains={catalog.domains.map((domain) => ({ slug: domain.slug, title: domain.title, count: counts.get(domain.slug) ?? 0 }))}
      domainTitle={catalog.domainTitle}
      categoryTitle={catalog.categoryTitle}
      staffIds={catalog.staffIds}
      latestIds={catalog.latestIds}
      counts={{ templates: catalog.counts.templates, domains: catalog.counts.domains, categories: catalog.counts.categories }}
    />
  );
}
