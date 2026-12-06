import { needsConnection, templateNeedsSetup } from "./template-gallery-rank.ts";
import type { GalleryIndexEntry } from "./template-gallery.ts";

/** The line a shared template file uses to keep an edited example prompt with the instructions. */
export const EXAMPLE_PROMPT_MARK = "\n\nExample prompt:\n";

export function splitExamplePrompt(instructions: string): { instructions: string; examplePrompt: string } {
  const at = instructions.lastIndexOf(EXAMPLE_PROMPT_MARK);
  if (at < 0) return { instructions, examplePrompt: "" };
  return { instructions: instructions.slice(0, at), examplePrompt: instructions.slice(at + EXAMPLE_PROMPT_MARK.length).trim() };
}

export function withExamplePrompt(instructions: string, prompt: string): string {
  const base = splitExamplePrompt(instructions).instructions;
  const text = prompt.trim();
  return text ? `${base}${EXAMPLE_PROMPT_MARK}${text}` : base;
}

export function planSteps(workflow: string): string[] {
  const lines = workflow.split("\n").map((line) => line.replace(/^\s*(?:\d+[.)]|[-*])\s*/, "").replace(/`/g, "").trim()).filter((line) => line.length > 0);
  const picked = lines.length >= 2 ? lines : workflow.split(/(?<=[.!])\s+/).map((line) => line.trim()).filter((line) => line.length > 12);
  return picked.slice(0, 6);
}

export type BadgeDifficulty = "easy" | "care" | "careful";
export type BadgeSetup = "ready" | "minute" | "minutes";

export interface TemplateBadges {
  difficulty: BadgeDifficulty;
  setup: BadgeSetup;
  popular: boolean;
  recommended: boolean;
}

export function templateBadges(entry: Pick<GalleryIndexEntry, "risk" | "toolNames">, marks: { popular?: boolean; recommended?: boolean } = {}): TemplateBadges {
  const difficulty: BadgeDifficulty = entry.risk === "high" ? "careful" : entry.risk === "medium" ? "care" : "easy";
  const setup: BadgeSetup = !templateNeedsSetup(entry) ? "ready" : entry.toolNames.length <= 2 ? "minute" : "minutes";
  const recommended = Boolean(marks.recommended);
  return { difficulty, setup, recommended, popular: Boolean(marks.popular) && !recommended };
}

export function fallbackTemplate<T extends Pick<GalleryIndexEntry, "id" | "domain" | "quality" | "title" | "toolNames">>(entries: readonly T[], currentId: string, domain: string): T | null {
  const ready = entries.filter((entry) => entry.id !== currentId && !templateNeedsSetup(entry));
  const same = ready.filter((entry) => entry.domain === domain);
  const pool = same.length ? same : ready;
  return [...pool].sort((a, b) => b.quality - a.quality || a.title.localeCompare(b.title))[0] ?? null;
}

export function packChecklist(entries: readonly Pick<GalleryIndexEntry, "toolNames">[]): { name: string; needsSetup: boolean }[] {
  const map = new Map<string, boolean>();
  for (const entry of entries) {
    for (const name of entry.toolNames) map.set(name, Boolean(map.get(name)) || needsConnection(name));
  }
  return [...map.entries()].map(([name, needsSetup]) => ({ name, needsSetup })).sort((a, b) => Number(b.needsSetup) - Number(a.needsSetup) || a.name.localeCompare(b.name));
}

export function suggestForYou<T extends Pick<GalleryIndexEntry, "id" | "domain" | "quality" | "title">>(entries: readonly T[], usedIds: readonly string[], limit = 6): T[] {
  const used = new Set(usedIds);
  const domains = new Set(entries.filter((entry) => used.has(entry.id)).map((entry) => entry.domain));
  if (!domains.size) return [];
  return [...entries].filter((entry) => !used.has(entry.id) && domains.has(entry.domain)).sort((a, b) => b.quality - a.quality || a.title.localeCompare(b.title)).slice(0, limit);
}

export function riskSentence(security: string): string {
  const line = security.replace(/\s+/g, " ").replace(/^[-*#\s]+/, "").trim();
  const clipped = line.length <= 180 ? line : `${line.slice(0, 179).trimEnd()}…`;
  return clipped;
}
