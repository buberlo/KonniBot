// Rebuild public/template-gallery from the pinned AgentStencil checkouts.
// Same template id and version keep a real screenshot or video already on disk.
// Content text is read again from that commit, so a version bump replaces the entry.
//
//   node --experimental-strip-types scripts/template-gallery/update.ts --fetch
//   node --experimental-strip-types scripts/template-gallery/update.ts --templates <checkout> --web <checkout>
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";

import {
  galleryAdapterSchema, galleryDetailSchema, galleryDomainSchema, galleryIndexSchema, galleryManifestSchema,
  galleryPackSchema, galleryUseCaseSchema, mcpServerSchema,
  type GalleryDetail, type GalleryExample, type GalleryRisk,
} from "../../shared/template-gallery.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = join(ROOT, "public/template-gallery");
const MEDIA = join(OUT, "media");
const DETAILS = join(OUT, "templates");
const PIN_FILE = join(ROOT, "template-gallery/pin.json");

const SECTION_NAMES: Record<string, string> = {
  purpose: "Purpose",
  whenToUse: "When to use",
  toolStack: "Tool stack",
  systemPrompt: "System prompt",
  workflow: "Workflow",
  definitionOfDone: "Definition of done",
  security: "Security",
  pitfalls: "Pitfalls",
  examples: "Basic examples",
};

const AGENT_LABELS: Record<string, string> = {
  hermes: "Hermes",
  grokbot: "Grok Bot",
  openclaw: "OpenClaw",
  "claude-code": "Claude Code",
  codex: "Codex",
  cursor: "Cursor",
  "generic-mcp-agents": "Generic MCP agents",
  generic: "Generic",
};

interface Pin {
  templates: { repo: string; sha: string; templates: number; domains: number; categories: number; mcp: number; adapters: number };
  web: { repo: string; sha: string; packs: number };
}

interface Frontmatter {
  id: string;
  title: string;
  domain: string;
  category: string;
  tags: string[];
  target_agents: string[];
  required_tools: Array<{ name: string; install: string; version_notes?: string }>;
  inputs: string[];
  outputs: string[];
  risk_level: GalleryRisk;
  version: string;
  updated: string;
}

interface McpRaw {
  name: string;
  url: string;
  type?: string;
  stars?: number | null;
  categories?: string[];
  auth?: string;
  risk_notes?: string;
}

const args = process.argv.slice(2);
const flag = (name: string) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};

function readPin(): Pin {
  return JSON.parse(readFileSync(PIN_FILE, "utf8")) as Pin;
}

function checkout(repo: string, sha: string, dest: string): void {
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dirname(dest), { recursive: true });
  execFileSync("git", ["clone", "--filter=blob:none", "--no-checkout", `https://github.com/${repo}.git`, dest], { stdio: "inherit" });
  execFileSync("git", ["fetch", "--depth", "1", "origin", sha], { cwd: dest, stdio: "inherit" });
  execFileSync("git", ["checkout", "--detach", "FETCH_HEAD"], { cwd: dest, stdio: "inherit" });
}

function splitFrontmatter(text: string, file: string): { data: Frontmatter; body: string } {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error(`${file} is missing YAML frontmatter`);
  const data = parseYaml(match[1]!) as Frontmatter;
  if (!data?.id || !data.title) throw new Error(`${file} is missing id or title`);
  return { data, body: match[2]! };
}

function sectionsOf(body: string): Record<string, string> {
  const starts = [...body.matchAll(/^##\s+.+$/gm)].map((match) => ({ index: match.index ?? 0, heading: match[0] }));
  const sections: Record<string, string> = {};
  for (let i = 0; i < starts.length; i += 1) {
    const end = i + 1 < starts.length ? starts[i + 1]!.index : body.length;
    const chunk = body.slice(starts[i]!.index, end);
    const heading = starts[i]!.heading.trim();
    for (const [key, name] of Object.entries(SECTION_NAMES)) {
      if (new RegExp(`^##\\s+${name}\\s*$`, "i").test(heading)) {
        sections[key] = chunk.replace(/^##[^\n]+\n?/, "").trim();
      }
    }
  }
  return sections;
}

function fenced(markdown: string): string {
  return markdown.match(/```(?:text)?\s*\n([\s\S]*?)```/)?.[1]?.trim() ?? "";
}

function examplesOf(section: string): GalleryExample[] {
  const headers = [...section.matchAll(/^###\s+(?:Beispiel|Example)\s+\d+[^\n]*/gim)];
  return headers.map((match, index) => {
    const start = match.index ?? 0;
    const end = index + 1 < headers.length ? (headers[index + 1]!.index ?? section.length) : section.length;
    const block = section.slice(start, end).trim();
    const label = match[0].match(/\((.+)\)\s*$/)?.[1]?.trim() ?? "";
    const lower = label.toLowerCase();
    const kind = /example data|beispieldaten|synthetic/.test(lower) ? "synthetic" as const
      : /real|echtwelt|production|live/.test(lower) ? "real-world" as const
        : "unknown" as const;
    const sourceUrl = block.match(/(?:\*\*Quelle:\*\*|\*\*Source:\*\*|Source:)\s*(https?:\/\/[^\s)]+)/i)?.[1];
    return { title: match[0].replace(/^###\s+/, "").trim(), label, kind, body: block, ...(sourceUrl ? { sourceUrl } : {}) };
  });
}

function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 3).trimEnd()}...`;
}

function quality(body: string): number {
  const names = Object.values(SECTION_NAMES);
  const passed = names.filter((name) => new RegExp(`^##\\s+${name}\\s*$`, "im").test(body)).length;
  const examples = [...body.matchAll(/^###\s+(?:Example|Beispiel)\s+/gm)].length;
  return (passed + (examples >= 2 ? 1 : 0)) / (names.length + 1);
}

function norm(value: string): string {
  return value.toLowerCase().replace(/\s*\((?:hermes-catalog|community)\)\s*$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function slugify(value: string, used: Set<string>): string {
  const base = norm(value).slice(0, 64) || "mcp";
  let slug = base;
  let n = 2;
  while (used.has(slug)) slug = `${base.slice(0, 58)}-${n++}`;
  used.add(slug);
  return slug;
}

function heading(text: string, fallback: string): string {
  return text.match(/^#\s+(.+)$/m)?.[1]?.trim() || fallback;
}

function sectionText(text: string, name: string): string {
  const match = text.match(new RegExp(`^##\\s+${name}\\s*$([\\s\\S]*?)(?=^##\\s+|\\Z)`, "im"));
  return match?.[1]?.trim() ?? "";
}

function tableRows(text: string): string[][] {
  return text.split("\n").filter((line) => line.trim().startsWith("|") && !/^\|\s*-+/.test(line.trim())).slice(1).map((line) =>
    line.split("|").slice(1, -1).map((cell) => cell.trim()));
}

function xml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]!);
}

function cardSvg(title: string, domain: string, lead: string, label: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
  <rect width="960" height="540" rx="28" fill="#241c18"/>
  <rect x="36" y="36" width="888" height="468" rx="20" fill="#3a2e28"/>
  <text x="72" y="120" fill="#f4efe8" font-family="Georgia, serif" font-size="40">${xml(clip(title, 42))}</text>
  <text x="72" y="168" fill="#e7b89a" font-family="sans-serif" font-size="18">${xml(clip(domain, 64))}</text>
  <text x="72" y="250" fill="#f4efe8" font-family="sans-serif" font-size="22">${xml(clip(lead || label || "Example", 70))}</text>
  <text x="72" y="460" fill="#cbb8aa" font-family="sans-serif" font-size="16">${xml(label || "Placeholder")} · KonniBot</text>
</svg>
`;
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

function screenshotFor(id: string, title: string, domain: string, lead: string, label: string): string {
  for (const ext of [".webp", ".png", ".jpg", ".jpeg"]) {
    if (existsSync(join(MEDIA, `${id}${ext}`))) return `/template-gallery/media/${id}${ext}`;
  }
  for (const ext of [".mp4", ".webm"]) {
    if (existsSync(join(MEDIA, id + ext))) { /* video is separate */ }
  }
  writeFileSync(join(MEDIA, `${id}.svg`), cardSvg(title, domain, lead, label));
  return `/template-gallery/media/${id}.svg`;
}

function videoFor(id: string, targets: string[], videos: Record<string, string>): GalleryDetail["video"] {
  for (const ext of [".mp4", ".webm"]) {
    if (existsSync(join(MEDIA, `${id}${ext}`))) return { file: `/template-gallery/media/${id}${ext}`, title: "Walkthrough" };
  }
  if (targets.includes("grokbot") && videos.grokbot) return { youtubeId: videos.grokbot, title: "Walkthrough for this style of bot" };
  if (targets.includes("hermes") && videos.hermes) return { youtubeId: videos.hermes, title: "Walkthrough for this style of bot" };
  return undefined;
}

function readPacks(source: string): Array<{ slug: string; templateIds: string[] }> {
  return [...source.matchAll(/slug:\s*"([^"]+)"\s*,\s*templateIds:\s*\[([^\]]+)\]/g)].map((match) => ({
    slug: match[1]!,
    templateIds: [...match[2]!.matchAll(/"([^"]+)"/g)].map((item) => item[1]!),
  }));
}

function readVideos(source: string): Record<string, string> {
  const block = source.match(/WALKTHROUGH_VIDEO_IDS\s*=\s*\{([^}]+)\}/)?.[1] ?? "";
  return Object.fromEntries([...block.matchAll(/(\w+):\s*"([^"]+)"/g)].map((match) => [match[1]!, match[2]!]));
}

function titleFromSlug(slug: string): string {
  const text = slug.replace(/-/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function main(): void {
  const pin = readPin();
  const fetch = args.includes("--fetch");
  const cache = join(ROOT, ".cache/agent-stencil");
  const templatesRoot = flag("--templates") ?? (fetch ? join(cache, "templates") : "");
  const webRoot = flag("--web") ?? (fetch ? join(cache, "web") : "");
  if (fetch) {
    checkout(pin.templates.repo, pin.templates.sha, templatesRoot);
    checkout(pin.web.repo, pin.web.sha, webRoot);
  }
  if (!templatesRoot || !existsSync(join(templatesRoot, "domains"))) {
    throw new Error("Pass --templates <checkout> and --web <checkout>, or --fetch");
  }
  if (!webRoot || !existsSync(join(webRoot, "lib/content/packs.ts"))) throw new Error("The web checkout is missing lib/content/packs.ts");

  const domainsDir = join(templatesRoot, "domains");
  const domainSlugs = readdirSync(domainsDir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  const domains = domainSlugs.map((slug) => {
    const raw = readFileSync(join(domainsDir, slug, "_domain.md"), "utf8");
    const categories = readdirSync(join(domainsDir, slug), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort().map((category) => {
      const categoryFile = join(domainsDir, slug, category, "_category.md");
      const categoryRaw = existsSync(categoryFile) ? readFileSync(categoryFile, "utf8") : "";
      const recommended = tableRows(categoryRaw).filter((cells) => cells.length >= 4 && cells[0] && !/^name$/i.test(cells[0])).map((cells) => ({
        name: cells[0] ?? "",
        type: cells[1] ?? "",
        url: cells[2] ?? "",
        use: cells[3] ?? "",
      }));
      return { slug: category, title: heading(categoryRaw, titleFromSlug(category)), summary: clip(sectionText(categoryRaw, "Summary") || categoryRaw, 700), recommended };
    });
    return galleryDomainSchema.parse({ slug, title: heading(raw, titleFromSlug(slug)), overview: clip(sectionText(raw, "Overview") || raw, 700), categories });
  });

  const catalog = JSON.parse(readFileSync(join(templatesRoot, "mcp/catalog.json"), "utf8")) as { count: number; servers: McpRaw[] };
  const usedIds = new Set<string>();
  const servers = catalog.servers.map((server) => mcpServerSchema.parse({
    id: slugify(server.name, usedIds),
    name: server.name,
    url: server.url,
    type: server.type ?? "",
    stars: typeof server.stars === "number" ? server.stars : null,
    categories: server.categories ?? [],
    auth: server.auth ?? "",
    riskNotes: server.risk_notes ?? "",
  }));
  const byNorm = new Map(servers.map((server) => [norm(server.name), server]));

  const videos = readVideos(readFileSync(join(webRoot, "lib/content/walkthrough-videos.ts"), "utf8"));
  mkdirSync(DETAILS, { recursive: true });
  mkdirSync(MEDIA, { recursive: true });

  const files = walk(domainsDir).filter((file) => file.endsWith(".md") && !file.endsWith("/_domain.md") && !file.endsWith("/_category.md"));
  const details: GalleryDetail[] = [];
  for (const file of files) {
    const { data, body } = splitFrontmatter(readFileSync(file, "utf8"), file);
    const sections = sectionsOf(body);
    const examples = examplesOf(sections.examples ?? "");
    const tools = (data.required_tools ?? []).map((tool) => {
      const match = byNorm.get(norm(tool.name));
      const why = [tool.install, tool.version_notes, match?.riskNotes].filter(Boolean).join(" ");
      return {
        name: String(tool.name),
        install: String(tool.install ?? ""),
        versionNotes: String(tool.version_notes ?? ""),
        why,
        ...(match ? { catalogId: match.id } : {}),
      };
    });
    const categoryKey = `${data.domain}/${data.category}`;
    const recommendedMcpIds = servers.filter((server) => server.categories.includes(categoryKey)).sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0)).slice(0, 8).map((server) => server.id);
    const lead = examples[0]?.title ?? "";
    const label = examples[0]?.label ?? "";
    const screenshot = screenshotFor(data.id, data.title, `${data.domain} / ${data.category}`, lead, label);
    const video = videoFor(data.id, data.target_agents ?? [], videos);
    const detail = galleryDetailSchema.parse({
      id: data.id,
      version: data.version,
      title: data.title,
      domain: data.domain,
      category: data.category,
      tags: data.tags ?? [],
      risk: data.risk_level,
      updated: data.updated,
      purpose: sections.purpose ?? "",
      whenToUse: sections.whenToUse ?? "",
      workflow: sections.workflow ?? "",
      toolNames: tools.map((tool) => tool.name),
      targets: data.target_agents ?? [],
      quality: quality(body),
      exampleLead: lead,
      screenshot,
      inputs: data.inputs ?? [],
      outputs: data.outputs ?? [],
      toolStack: sections.toolStack ?? "",
      systemPrompt: fenced(sections.systemPrompt ?? "") || (sections.systemPrompt ?? ""),
      definitionOfDone: sections.definitionOfDone ?? "",
      security: sections.security ?? "",
      pitfalls: sections.pitfalls ?? "",
      examples,
      tools,
      recommendedMcpIds,
      ...(video ? { video } : {}),
      sourcePath: relative(templatesRoot, file).split("\\").join("/"),
    });
    details.push(detail);
    writeFileSync(join(DETAILS, `${detail.id}.json`), JSON.stringify(detail));
  }

  const known = new Set(details.map((detail) => detail.id));
  for (const name of readdirSync(DETAILS)) {
    if (name.endsWith(".json") && !known.has(name.slice(0, -5))) rmSync(join(DETAILS, name));
  }

  const packs = readPacks(readFileSync(join(webRoot, "lib/content/packs.ts"), "utf8")).map((pack) => galleryPackSchema.parse({
    slug: pack.slug,
    title: titleFromSlug(pack.slug),
    templateIds: pack.templateIds.filter((id) => known.has(id)),
  }));
  const missingPackIds = readPacks(readFileSync(join(webRoot, "lib/content/packs.ts"), "utf8")).flatMap((pack) => pack.templateIds.filter((id) => !known.has(id)));
  if (missingPackIds.length) throw new Error(`Packs name missing templates: ${missingPackIds.join(", ")}`);

  const useCases = [];
  const grouped = new Map<string, string[]>();
  for (const detail of details) {
    for (const agent of detail.targets) {
      const key = `${agent}\0${detail.domain}`;
      grouped.set(key, [...(grouped.get(key) ?? []), detail.id]);
    }
  }
  for (const [key, ids] of grouped) {
    if (ids.length < 3) continue;
    const [agent, domain] = key.split("\0");
    useCases.push(galleryUseCaseSchema.parse({
      id: `${agent}-${domain}`,
      agent,
      agentLabel: AGENT_LABELS[agent!] ?? agent,
      domain,
      title: `${AGENT_LABELS[agent!] ?? agent} for ${titleFromSlug(domain!)}`,
      templateIds: ids.sort(),
    }));
  }
  useCases.sort((a, b) => a.title.localeCompare(b.title));

  const adapters = readdirSync(join(templatesRoot, "adapters")).filter((name) => name.endsWith(".md")).sort().map((name) => {
    const body = readFileSync(join(templatesRoot, "adapters", name), "utf8");
    const id = name.slice(0, -3);
    return galleryAdapterSchema.parse({ id, title: heading(body, titleFromSlug(id)), body });
  });

  const sources = readFileSync(join(templatesRoot, "research/SOURCES.md"), "utf8").split("\n").map((line) => line.match(/^- (https?:\/\/\S+)/)?.[1]).filter((url): url is string => Boolean(url));

  const index = galleryIndexSchema.parse({
    templates: details.map(({ inputs: _inputs, outputs: _outputs, toolStack: _toolStack, systemPrompt: _systemPrompt, definitionOfDone: _done, security: _security, pitfalls: _pitfalls, examples: _examples, tools: _tools, recommendedMcpIds: _recommended, video: _video, sourcePath: _source, ...entry }) => ({
      ...entry,
      whenToUse: clip(entry.whenToUse, 700),
      workflow: clip(entry.workflow, 500),
    })).sort((a, b) => a.title.localeCompare(b.title)),
  });

  const manifest = galleryManifestSchema.parse({
    pin: { templates: pin.templates.sha, web: pin.web.sha },
    counts: {
      templates: details.length,
      domains: domains.length,
      categories: domains.reduce((sum, domain) => sum + domain.categories.length, 0),
      mcp: servers.length,
      adapters: adapters.length,
      packs: packs.length,
      useCases: useCases.length,
    },
  });
  const expected = pin.templates;
  const got = manifest.counts;
  if (got.templates !== expected.templates || got.domains !== expected.domains || got.categories !== expected.categories || got.mcp !== expected.mcp || got.adapters !== expected.adapters || got.packs !== pin.web.packs) {
    throw new Error(`Counts ${JSON.stringify(got)} do not match pin ${JSON.stringify({ ...expected, packs: pin.web.packs })}`);
  }
  if (catalog.count !== servers.length) throw new Error(`MCP catalog says ${catalog.count} but parsed ${servers.length}`);

  writeFileSync(join(OUT, "index.json"), JSON.stringify(index));
  writeFileSync(join(OUT, "domains.json"), JSON.stringify(domains));
  writeFileSync(join(OUT, "mcp.json"), JSON.stringify({ generatedFrom: pin.templates.sha, servers }));
  writeFileSync(join(OUT, "packs.json"), JSON.stringify(packs));
  writeFileSync(join(OUT, "adapters.json"), JSON.stringify(adapters));
  writeFileSync(join(OUT, "use-cases.json"), JSON.stringify(useCases));
  writeFileSync(join(OUT, "videos.json"), JSON.stringify(videos));
  writeFileSync(join(OUT, "sources.json"), JSON.stringify({ urls: sources }));
  writeFileSync(join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(`template gallery: ${got.templates} templates, ${got.mcp} MCP entries, ${got.packs} packs, ${got.useCases} jobs`);
}

main();
