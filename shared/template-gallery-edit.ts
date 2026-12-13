export const GALLERY_TONES = ["plain", "friendly", "direct", "formal"] as const;
export type GalleryTone = (typeof GALLERY_TONES)[number];

export const GALLERY_LANGUAGES = ["follow", "en", "de"] as const;
export type GalleryLanguage = (typeof GALLERY_LANGUAGES)[number];

const TONE_LINE: Record<GalleryTone, string> = {
  plain: "Write in plain words.",
  friendly: "Write in a warm, friendly voice.",
  direct: "Be direct and brief.",
  formal: "Write in a formal voice.",
};

const LANGUAGE_LINE: Record<GalleryLanguage, string> = {
  follow: "Answer in the person's language.",
  en: "Answer in English.",
  de: "Answer in German.",
};

export interface GalleryVoice {
  tone: GalleryTone;
  language: GalleryLanguage;
}

export function withVoice(instructions: string, voice: GalleryVoice): string {
  return `${instructions.trim()}\n\nVoice\n${TONE_LINE[voice.tone]}\n${LANGUAGE_LINE[voice.language]}`.trim();
}

export interface GalleryPreview {
  name: string;
  goal: string;
  tools: string[];
  tone: GalleryTone;
  language: GalleryLanguage;
}

export function galleryPreview(input: { name: string; goal: string; tools: readonly string[]; tone: GalleryTone; language: GalleryLanguage }): GalleryPreview {
  const goal = input.goal.replace(/\s+/g, " ").trim();
  return {
    name: input.name.trim() || "This bot",
    goal: goal.length <= 180 ? goal : `${goal.slice(0, 179).trimEnd()}…`,
    tools: input.tools.map((tool) => tool.trim()).filter(Boolean).slice(0, 8),
    tone: input.tone,
    language: input.language,
  };
}

export interface GalleryDiffLine { kind: "same" | "add" | "remove"; text: string }

/** Line changes against the original template. An unchanged draft has no lines. */
export function galleryDiff(before: string, after: string): GalleryDiffLine[] {
  if (before.trim() === after.trim()) return [];
  const left = before.split("\n");
  const right = after.split("\n");
  const lines: GalleryDiffLine[] = [];
  const max = Math.max(left.length, right.length);
  for (let index = 0; index < max && lines.length < 40; index += 1) {
    if (left[index] === right[index]) continue;
    if (left[index] !== undefined) lines.push({ kind: "remove", text: left[index]! });
    if (right[index] !== undefined && lines.length < 40) lines.push({ kind: "add", text: right[index]! });
  }
  return lines;
}

export interface GalleryFieldChange { field: "name" | "goal" | "instructions" | "tools"; before: string; after: string }

export function galleryFieldChanges(original: { name: string; goal: string; instructions: string; tools: readonly string[] }, next: { name: string; goal: string; instructions: string; tools: readonly string[] }): GalleryFieldChange[] {
  const changes: GalleryFieldChange[] = [];
  if (original.name.trim() !== next.name.trim()) changes.push({ field: "name", before: original.name, after: next.name });
  if (original.goal.trim() !== next.goal.trim()) changes.push({ field: "goal", before: original.goal, after: next.goal });
  if (original.instructions.trim() !== next.instructions.trim()) changes.push({ field: "instructions", before: original.instructions, after: next.instructions });
  if (original.tools.join("\n") !== next.tools.join("\n")) changes.push({ field: "tools", before: original.tools.join(", "), after: next.tools.join(", ") });
  return changes;
}
