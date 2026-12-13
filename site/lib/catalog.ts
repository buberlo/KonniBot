import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";
import { needsSetup, staffPicks } from "./rank";
import type {
  AdapterRecord, CatalogCounts, DomainRecord, McpRecord, PackRecord, RankEntry, TemplateDetail, UseCaseRef,
} from "./types";

export interface Catalog {
  pin: { templates: string; web: string };
  counts: CatalogCounts;
  entries: RankEntry[];
  domains: DomainRecord[];
  domainTitle: Record<string, string>;
  categoryTitle: Record<string, string>;
  packs: PackRecord[];
  servers: McpRecord[];
  adapters: AdapterRecord[];
  useCases: UseCaseRef[];
  staffIds: string[];
  latestIds: string[];
  latestDate: string;
}

let cache: Catalog | null = null;

function galleryRoot(): string {
  return process.env.KONNIBOT_GALLERY ?? path.resolve(process.cwd(), "..", "public", "template-gallery");
}

function readJson<T>(name: string): T {
  const file = path.join(galleryRoot(), name);
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not read ${file}. Run the site build from the KonniBot checkout so public/template-gallery is available. ${detail}`);
  }
}

function latestCohort(entries: readonly RankEntry[]): { date: string; ids: string[] } {
  const date = entries.reduce((max, entry) => (entry.updated > max ? entry.updated : max), "");
  const ids = entries.filter((entry) => entry.updated === date).map((entry) => entry.id);
  if (!date || ids.length > entries.length * 0.2) return { date, ids: [] };
  return { date, ids };
}

export function getCatalog(): Catalog {
  if (cache) return cache;
  const index = readJson<{ templates: RankEntry[] }>("index.json");
  const domains = readJson<DomainRecord[]>("domains.json");
  const packs = readJson<PackRecord[]>("packs.json");
  const mcp = readJson<{ servers: McpRecord[] }>("mcp.json");
  const adapters = readJson<AdapterRecord[]>("adapters.json");
  const useCases = readJson<UseCaseRef[]>("use-cases.json");
  const manifest = readJson<{ pin: { templates: string; web: string }; counts: CatalogCounts }>("manifest.json");
  const pinFile = JSON.parse(readFileSync(path.resolve(process.cwd(), "..", "template-gallery/pin.json"), "utf8")) as {
    templates: { sha: string; templates: number; domains: number; categories: number; mcp: number; adapters: number };
    web: { sha: string; packs: number };
  };
  const counts = manifest.counts;
  const expected = pinFile.templates;
  if (
    counts.templates !== expected.templates
    || counts.domains !== expected.domains
    || counts.categories !== expected.categories
    || counts.mcp !== expected.mcp
    || counts.adapters !== expected.adapters
    || counts.packs !== pinFile.web.packs
    || manifest.pin.templates !== pinFile.templates.sha
    || manifest.pin.web !== pinFile.web.sha
  ) {
    throw new Error("The template gallery does not match template-gallery/pin.json.");
  }
  const domainTitle: Record<string, string> = {};
  const categoryTitle: Record<string, string> = {};
  for (const domain of domains) {
    domainTitle[domain.slug] = domain.title;
    for (const category of domain.categories) categoryTitle[`${domain.slug}/${category.slug}`] = category.title;
  }
  const packSlugs = new Map<string, string[]>();
  for (const pack of packs) {
    for (const id of pack.templateIds) packSlugs.set(id, [...(packSlugs.get(id) ?? []), pack.slug]);
  }
  const mcpIds = new Map<string, string[]>();
  for (const entry of index.templates) {
    const file = path.join(galleryRoot(), "templates", `${entry.id}.json`);
    try {
      const detail = JSON.parse(readFileSync(file, "utf8")) as { recommendedMcpIds?: string[] };
      mcpIds.set(entry.id, detail.recommendedMcpIds ?? []);
    } catch {
      mcpIds.set(entry.id, []);
    }
  }
  const entries = index.templates.map((entry) => ({
    ...entry,
    mcpIds: mcpIds.get(entry.id) ?? [],
    packSlugs: packSlugs.get(entry.id) ?? [],
    setupNeeded: needsSetup(entry),
  })).sort((a, b) => a.title.localeCompare(b.title));
  const cohort = latestCohort(entries);
  cache = {
    pin: manifest.pin,
    counts,
    entries,
    domains,
    domainTitle,
    categoryTitle,
    packs,
    servers: mcp.servers,
    adapters,
    useCases,
    staffIds: staffPicks(entries, 6).map((entry) => entry.id),
    latestIds: cohort.ids,
    latestDate: cohort.date,
  };
  return cache;
}

export function getTemplate(id: string): TemplateDetail | null {
  if (!/^[a-z0-9-]+$/.test(id)) return null;
  try {
    return readJson<TemplateDetail>(path.join("templates", `${id}.json`));
  } catch {
    return null;
  }
}

export function templatesIn(ids: readonly string[]): RankEntry[] {
  const catalog = getCatalog();
  const byId = new Map(catalog.entries.map((entry) => [entry.id, entry]));
  return ids.flatMap((id) => {
    const entry = byId.get(id);
    return entry ? [entry] : [];
  });
}

export function relatedTemplates(entry: RankEntry, limit = 3): RankEntry[] {
  return getCatalog().entries
    .filter((item) => item.id !== entry.id && item.domain === entry.domain && item.category === entry.category)
    .slice(0, limit);
}
