import type { GalleryExample, GalleryTool } from "./template-gallery.ts";

export interface ExampleCard {
  title: string;
  label: string;
  kind: GalleryExample["kind"];
  prompt: string;
  output: string;
  sourceUrl?: string;
  generated: boolean;
}

function labeledFence(body: string, label: string): string {
  const match = new RegExp(`${label}:[\\s\\S]*?\`\`\`[a-z]*\\n([\\s\\S]*?)\`\`\``, "i").exec(body);
  return match?.[1]?.trim() ?? "";
}

export function exampleCards(examples: readonly GalleryExample[]): ExampleCard[] {
  return examples.slice(0, 3).map((example) => {
    const prompt = labeledFence(example.body, "Prompt");
    const output = labeledFence(example.body, "Expected result");
    return {
      title: example.title.replace(/^###\s*/, "").trim(),
      label: example.label,
      kind: example.kind,
      prompt,
      output,
      ...(example.sourceUrl ? { sourceUrl: example.sourceUrl } : {}),
      generated: example.kind !== "real-world",
    };
  }).filter((card) => card.prompt || card.output || card.title);
}

export interface SetupItem {
  key: string;
  name: string;
  recommended: boolean;
  why: string;
  access: string;
  catalogId?: string;
  url?: string;
}

function clip(text: string): string {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length <= 180 ? line : `${line.slice(0, 179).trimEnd()}…`;
}

export function setupItems(
  tools: readonly GalleryTool[],
  recommendedIds: readonly string[],
  servers: readonly { id: string; name: string; url: string; auth: string; riskNotes: string }[],
  alternatives: readonly { name: string; url: string; use: string }[],
): SetupItem[] {
  const items: SetupItem[] = tools.map((tool) => ({
    key: `tool:${tool.name}`,
    name: tool.name,
    recommended: true,
    why: clip(tool.why || tool.install),
    access: clip(tool.versionNotes || tool.install),
    ...(tool.catalogId ? { catalogId: tool.catalogId } : {}),
  }));
  for (const id of recommendedIds) {
    const server = servers.find((item) => item.id === id);
    if (!server || items.some((item) => item.catalogId === id || item.name === server.name)) continue;
    items.push({
      key: `mcp:${id}`,
      name: server.name,
      recommended: true,
      why: clip(server.riskNotes),
      access: clip(`${server.auth}. ${server.riskNotes}`),
      catalogId: id,
      url: server.url,
    });
  }
  for (const alternative of alternatives) {
    if (items.some((item) => item.name === alternative.name || item.url === alternative.url)) continue;
    items.push({
      key: `alt:${alternative.name}`,
      name: alternative.name,
      recommended: false,
      why: clip(alternative.use),
      access: clip(alternative.use),
      url: alternative.url,
    });
  }
  return items;
}

export function connectionMatch(label: string, keys: readonly string[]): boolean {
  const needle = label.toLowerCase().replace(/[^a-z0-9]+/g, "");
  if (needle.length < 4) return false;
  return keys.some((key) => {
    const folded = key.toLowerCase().replace(/[^a-z0-9]+/g, "");
    return folded.length >= 4 && (folded === needle || folded.startsWith(needle) || needle.startsWith(folded));
  });
}

export interface SeenCatalog { pin: string; versions: Record<string, string> }

export function freshTemplateIds(entries: readonly { id: string; version: string }[], seen: SeenCatalog | null): Set<string> {
  if (!seen?.pin) return new Set();
  const ids = new Set<string>();
  for (const entry of entries) {
    const previous = seen.versions[entry.id];
    if (!previous || previous !== entry.version) ids.add(entry.id);
  }
  return ids;
}

export function catalogChanged(seen: SeenCatalog | null, pin: string): boolean {
  return Boolean(seen?.pin && seen.pin !== pin);
}

export function versionNote(entry: { version: string; updated: string; id: string }, seen: SeenCatalog | null): { version: string; updated: string; previous?: string } {
  const previous = seen?.versions[entry.id];
  return { version: entry.version, updated: entry.updated, ...(previous && previous !== entry.version ? { previous } : {}) };
}

export function matchesSetupTool(
  tool: { name: string; catalogId?: string },
  item: { name: string; catalogId?: string },
): boolean {
  return tool.name === item.name || Boolean(item.catalogId && tool.catalogId === item.catalogId);
}
