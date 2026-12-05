import { parsePackageDocument, type PackageDocument } from "../../shared/package-format.ts";
import type { GalleryLanguage, GalleryTone } from "../../shared/template-gallery-edit.ts";
import type { SeenCatalog } from "../../shared/template-gallery-show.ts";

const MINE = "konnibot.gallery.mine";
const SEEN = "konnibot.gallery.seen";
const START = "konnibot.gallery.start";
const CHIP = "konnibot.gallery.chip";

export interface SavedTemplate {
  id: string;
  sourceId: string;
  version: string;
  title: string;
  name: string;
  description: string;
  instructions: string;
  toolNames: string[];
  tone: GalleryTone;
  language: GalleryLanguage;
  savedAt: string;
}

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

function write(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* a private window can refuse storage */ }
}

export function loadSavedTemplates(): SavedTemplate[] {
  const raw = read(MINE);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as SavedTemplate[];
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item.id === "string" && typeof item.name === "string") : [];
  } catch {
    return [];
  }
}

export function saveTemplate(template: SavedTemplate): SavedTemplate[] {
  const next = [template, ...loadSavedTemplates().filter((item) => item.id !== template.id)].slice(0, 40);
  write(MINE, JSON.stringify(next));
  return next;
}

export function removeSavedTemplate(id: string): SavedTemplate[] {
  const next = loadSavedTemplates().filter((item) => item.id !== id);
  write(MINE, JSON.stringify(next));
  return next;
}

export function newSavedId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return `mine-${[...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

export function savedFromPackage(value: unknown): SavedTemplate | null {
  let document: PackageDocument;
  try { document = parsePackageDocument(value); } catch { return null; }
  const preset = document.package.presets?.[0];
  if (!preset) return null;
  return {
    id: newSavedId(),
    sourceId: preset.key,
    version: document.package.release,
    title: preset.bot.title || preset.name,
    name: preset.bot.name || preset.name,
    description: preset.bot.description || preset.description || "",
    instructions: preset.bot.soul || "",
    toolNames: document.package.requirements.capabilities ?? [],
    tone: "plain",
    language: "follow",
    savedAt: new Date().toISOString(),
  };
}

export function loadSeenCatalog(): SeenCatalog | null {
  const raw = read(SEEN);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SeenCatalog;
    if (!parsed || typeof parsed.pin !== "string" || !parsed.versions) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function storeSeenCatalog(seen: SeenCatalog): void {
  write(SEEN, JSON.stringify(seen));
}

export function galleryStartDismissed(): boolean {
  return read(START) === "1";
}

export function dismissGalleryStart(): void {
  write(START, "1");
}

export function chipDismissed(key: string): boolean {
  const raw = read(CHIP);
  if (!raw) return false;
  try { return (JSON.parse(raw) as string[]).includes(key); } catch { return false; }
}

export function dismissChip(key: string): void {
  const raw = read(CHIP);
  let keys: string[] = [];
  try { keys = raw ? JSON.parse(raw) as string[] : []; } catch { keys = []; }
  write(CHIP, JSON.stringify([...keys, key].slice(-40)));
}
