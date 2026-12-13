import type { GalleryRisk } from "./template-gallery.ts";

export type TemplateCost = "none" | "low" | "metered";

export interface TemplateEffort {
  minutes: number;
  cost: TemplateCost;
}

/** A rough local guess from the steps and tools. It is not a quote. */
export function estimateRun(input: { risk: GalleryRisk; toolCount: number; workflow: string }): TemplateEffort {
  const steps = input.workflow.split("\n").map((line) => line.trim()).filter(Boolean).length;
  const minutes = Math.min(90, Math.max(5, 4 + steps * 2 + Math.max(0, input.toolCount) * 3));
  const cost: TemplateCost = input.toolCount === 0 ? "none" : input.risk === "high" || input.toolCount >= 4 ? "metered" : "low";
  return { minutes, cost };
}

export interface LocalPack {
  slug: string;
  title: string;
  templateIds: string[];
}

export function packFromFavourites(ids: readonly string[]): LocalPack | null {
  const templateIds = [...new Set(ids.map((id) => id.trim()).filter(Boolean))].slice(0, 12);
  if (templateIds.length < 2) return null;
  return { slug: "favourites", title: "Favourites", templateIds };
}

/** Only an https address. A file the person already has uses the file picker. */
export function templateImportUrl(value: string): string | null {
  let url: URL;
  try { url = new URL(value.trim()); } catch { return null; }
  if (url.protocol !== "https:" || !url.hostname) return null;
  return url.href;
}

export function nextResultIndex(length: number, index: number, key: "ArrowDown" | "ArrowUp" | "Home" | "End"): number | null {
  if (length <= 0 || index < 0) return null;
  if (key === "Home") return 0;
  if (key === "End") return length - 1;
  const next = index + (key === "ArrowDown" ? 1 : -1);
  return next >= 0 && next < length ? next : null;
}
