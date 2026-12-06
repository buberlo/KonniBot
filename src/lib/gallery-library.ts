import { packFromFavourites, type LocalPack } from "../../shared/template-effort.ts";
import { parseShareDocument } from "../../shared/template-activity.ts";
import { parsePackageDocument, type PackageDocument } from "../../shared/package-format.ts";
import type { GalleryLanguage, GalleryTone } from "../../shared/template-gallery-edit.ts";
import { splitExamplePrompt } from "../../shared/template-gallery-plan.ts";
import type { SeenCatalog } from "../../shared/template-gallery-show.ts";

const MINE = "konnibot.gallery.mine";
const SEEN = "konnibot.gallery.seen";
const START = "konnibot.gallery.start";
const CHIP = "konnibot.gallery.chip";
const RECENT = "konnibot.gallery.recent";
const FAVORITES = "konnibot.gallery.favorites";
const PACKS = "konnibot.gallery.packs";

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
  examplePrompt?: string;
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

export function savedFromShare(value: unknown): SavedTemplate | null {
  const file = parseShareDocument(value);
  if (!file) return null;
  return {
    id: newSavedId(),
    sourceId: file.id,
    version: "1.0.0",
    title: file.title,
    name: file.title,
    description: file.purpose,
    instructions: file.workflow,
    toolNames: file.tools.map((tool) => tool.name),
    tone: "plain",
    language: "follow",
    savedAt: new Date().toISOString(),
  };
}

export function savedFromAny(value: unknown): SavedTemplate | null {
  return savedFromShare(value) ?? savedFromPackage(value);
}

export function savedFromPackage(value: unknown): SavedTemplate | null {
  let document: PackageDocument;
  try { document = parsePackageDocument(value); } catch { return null; }
  const preset = document.package.presets?.[0];
  if (!preset) return null;
  const split = splitExamplePrompt(preset.bot.soul || "");
  return {
    id: newSavedId(),
    sourceId: preset.key,
    version: document.package.release,
    title: preset.bot.title || preset.name,
    name: preset.bot.name || preset.name,
    description: preset.bot.description || preset.description || "",
    instructions: split.instructions,
    toolNames: document.package.requirements.capabilities ?? [],
    tone: "plain",
    language: "follow",
    ...(split.examplePrompt ? { examplePrompt: split.examplePrompt } : {}),
    savedAt: new Date().toISOString(),
  };
}

function readIds(key: string): string[] {
  const raw = read(key);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function loadRecentIds(): string[] {
  return readIds(RECENT).slice(0, 8);
}

export function rememberTemplate(id: string): string[] {
  const next = [id, ...loadRecentIds().filter((item) => item !== id)].slice(0, 8);
  write(RECENT, JSON.stringify(next));
  return next;
}

export function loadLocalPacks(): LocalPack[] {
  const raw = read(PACKS);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as LocalPack[];
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item.slug === "string" && Array.isArray(item.templateIds)) : [];
  } catch {
    return [];
  }
}

export function saveFavouritePack(ids: readonly string[]): LocalPack[] {
  const pack = packFromFavourites(ids);
  const next = pack ? [pack, ...loadLocalPacks().filter((item) => item.slug !== pack.slug)].slice(0, 8) : loadLocalPacks();
  write(PACKS, JSON.stringify(next));
  return next;
}

export function loadFavoriteIds(): string[] {
  return readIds(FAVORITES).slice(0, 40);
}

export function toggleFavorite(id: string): string[] {
  const current = loadFavoriteIds();
  const next = current.includes(id) ? current.filter((item) => item !== id) : [id, ...current].slice(0, 40);
  write(FAVORITES, JSON.stringify(next));
  return next;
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
