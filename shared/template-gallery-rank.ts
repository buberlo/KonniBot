import type { GalleryIndexEntry, GalleryRisk } from "./template-gallery.ts";

const STOP = new Set(["a", "an", "the", "to", "for", "and", "or", "of", "in", "on", "with", "my", "me", "it", "is", "be"]);

export interface GalleryQuery {
  text?: string;
  domain?: string;
  category?: string;
  risk?: GalleryRisk | "";
  /** Template ids a matching starter job already named. */
  boostedIds?: ReadonlySet<string>;
  limit?: number;
}

function tokens(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter((word) => word.length > 1 && !STOP.has(word));
}

function haystack(entry: GalleryIndexEntry): string {
  return [entry.title, entry.domain, entry.category, entry.purpose, entry.whenToUse, entry.workflow, entry.tags.join(" "), entry.toolNames.join(" ")].join("\n").toLowerCase();
}

function score(entry: GalleryIndexEntry, query: string, words: string[], boosted?: ReadonlySet<string>): number {
  if (!words.length) return entry.quality + (entry.targets.includes("grokbot") ? 0.15 : 0);
  const blob = haystack(entry);
  let total = entry.quality;
  const phrase = query.trim().toLowerCase();
  if (phrase.length > 2 && entry.title.toLowerCase().includes(phrase)) total += 8;
  if (phrase.length > 2 && blob.includes(phrase)) total += 4;
  for (const word of words) {
    if (entry.title.toLowerCase().includes(word)) total += 5;
    if (entry.tags.some((tag) => tag.toLowerCase().includes(word))) total += 4;
    if (entry.domain.includes(word) || entry.category.includes(word)) total += 3;
    if (entry.toolNames.some((name) => name.toLowerCase().includes(word))) total += 3;
    if (entry.purpose.toLowerCase().includes(word)) total += 2;
    if (entry.whenToUse.toLowerCase().includes(word) || entry.workflow.toLowerCase().includes(word)) total += 1;
  }
  if (boosted?.has(entry.id)) total += 6;
  return total;
}

/** Ranked templates for a job description. An empty query returns the strongest starting points, not the whole library. */
export function rankTemplates(entries: readonly GalleryIndexEntry[], query: GalleryQuery = {}): GalleryIndexEntry[] {
  const text = query.text?.trim() ?? "";
  const words = tokens(text);
  const filtered = entries.filter((entry) =>
    (!query.domain || entry.domain === query.domain)
    && (!query.category || entry.category === query.category)
    && (!query.risk || entry.risk === query.risk));
  const ranked = filtered
    .map((entry) => ({ entry, score: score(entry, text, words, query.boostedIds) }))
    .filter((row) => !words.length || row.score > row.entry.quality)
    .sort((a, b) => b.score - a.score || b.entry.quality - a.entry.quality || a.entry.title.localeCompare(b.entry.title));
  const limit = query.limit ?? (words.length || query.domain || query.category || query.risk ? 24 : 8);
  return ranked.slice(0, limit).map((row) => row.entry);
}

/** Use-case rows whose title or domain overlaps the query, so those templates rank higher. */
export function boostedTemplateIds(cases: readonly { title: string; domain: string; templateIds: readonly string[] }[], text: string): Set<string> {
  const words = tokens(text);
  const ids = new Set<string>();
  if (!words.length) return ids;
  for (const entry of cases) {
    const blob = `${entry.title} ${entry.domain}`.toLowerCase();
    if (words.some((word) => blob.includes(word))) for (const id of entry.templateIds) ids.add(id);
  }
  return ids;
}
