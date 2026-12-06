import type { GalleryIndexEntry, GalleryRisk } from "./template-gallery.ts";

const STOP = new Set([
  "a", "an", "the", "to", "for", "and", "or", "of", "in", "on", "with", "my", "me", "it", "is", "be", "do", "you", "your", "want", "get", "done",
  "der", "die", "das", "und", "oder", "ein", "eine", "einer", "fuer", "mit", "ich", "du", "wir", "zu", "im", "am", "auf", "von", "den", "dem", "des",
  "ist", "sind", "will", "moechte", "bitte", "mir", "mein", "meine", "was", "soll", "kann", "kannst", "mal", "nicht", "auch", "dass", "wie", "ein",
]);

/** Folded tokens that should pull in the English words the catalog actually uses. */
const EXTRA: Record<string, readonly string[]> = {
  newsletter: ["rundbrief"],
  rundbrief: ["newsletter"],
  schreiben: ["write", "draft"],
  schreib: ["write", "draft"],
  write: ["draft"],
  draft: ["write"],
  entwurf: ["draft", "write"],
  invoice: ["finance"],
  geld: ["money", "finance", "budget"],
  money: ["finance", "budget"],
  budget: ["finance"],
  steuer: ["tax", "finance"],
  tax: ["finance"],
  lernen: ["study", "education"],
  study: ["education"],
  hausaufgabe: ["homework", "education", "study"],
  homework: ["education", "study"],
  programmieren: ["coding", "code", "software"],
  coding: ["code", "software"],
  code: ["coding", "software"],
  fehler: ["bug", "fix"],
  bug: ["fix"],
  fix: ["bug"],
  pruefen: ["review"],
  review: ["pr"],
  bewerbung: ["recruiting", "resume"],
  lebenslauf: ["resume", "recruiting"],
  resume: ["recruiting"],
  mail: ["email"],
  email: ["mail"],
  termin: ["meeting", "calendar"],
  meeting: ["calendar"],
  kalender: ["calendar", "meeting"],
  calendar: ["meeting"],
  gesundheit: ["health", "fitness"],
  health: ["fitness"],
  fitness: ["health"],
  reise: ["travel"],
  travel: ["reise"],
  urlaub: ["travel"],
  vertrag: ["contract", "legal"],
  contract: ["legal"],
  kunde: ["customer", "support"],
  customer: ["support"],
  folien: ["slides", "presentation"],
  slides: ["presentation"],
  uebersetzen: ["translate"],
  translate: ["translation"],
  zusammenfassen: ["summary", "summarize"],
  zusammenfassung: ["summary"],
  summary: ["summarize"],
  recherche: ["research"],
  research: ["knowledge"],
  projekt: ["project"],
  project: ["project"],
  sicherheit: ["security"],
  daten: ["data", "analytics"],
  verkauf: ["sales"],
  inhalt: ["content"],
  arbeit: ["work"],
  buero: ["office", "work"],
};

export const GALLERY_GOALS = ["work", "money", "studying", "creating", "coding", "personal"] as const;
export type GalleryGoal = (typeof GALLERY_GOALS)[number];

const GOAL_DOMAINS: Record<GalleryGoal, readonly string[]> = {
  work: ["project-management", "hr-recruiting", "legal-admin", "office-documents", "customer-service", "sales-crm", "communication", "it-operations-support", "automation", "real-estate"],
  money: ["finance"],
  studying: ["education", "research-knowledge", "science-engineering"],
  creating: ["content-marketing", "media"],
  coding: ["software-development", "devops-cloud", "ai-ops", "agent-platforms", "security", "data-analytics", "hardware-embedded", "gaming-modding"],
  personal: ["personal-lifestyle", "health-fitness", "travel-events"],
};

const GOAL_WORDS: Record<GalleryGoal, readonly string[]> = {
  work: ["work", "arbeit", "job", "meeting", "projekt", "project", "office", "buero", "team", "bewerbung"],
  money: ["money", "geld", "invoice", "rechnung", "budget", "tax", "steuer", "finance"],
  studying: ["study", "lernen", "homework", "hausaufgabe", "education", "research", "recherche", "course"],
  creating: ["content", "newsletter", "video", "write", "schreiben", "draft", "marketing", "inhalt", "folien"],
  coding: ["code", "coding", "programmieren", "bug", "fehler", "software", "github", "pull"],
  personal: ["personal", "health", "gesundheit", "fitness", "travel", "reise", "urlaub"],
};

const ACCOUNT = /github|slack|gmail|notion|google|microsoft|stripe|aws|azure|oauth|salesforce|hubspot|jira/;
const NETWORK = /slack|email|gmail|github|browser|web|http|notion|drive|calendar|crm|stripe|shop|api/;
const PAID = /openai|anthropic|midjourney|elevenlabs/;
const TASK_VERBS = ["write", "draft", "fix", "review", "plan", "summarize", "make", "create", "build", "find", "help", "prepare", "check", "schreib", "entwirf", "pruef", "mach", "hilf", "erstell", "bau", "finde", "plane", "zusammenfass", "recherch", "uebersetz", "organisiere", "organize", "implement", "debug"];

export interface GalleryQuery {
  text?: string;
  domain?: string;
  category?: string;
  risk?: GalleryRisk | "";
  goal?: GalleryGoal | "";
  /** Template ids a matching starter job already named. */
  boostedIds?: ReadonlySet<string>;
  noAccount?: boolean;
  offline?: boolean;
  freeOnly?: boolean;
  /** Local tools only: no account and no remote MCP server. */
  noSetup?: boolean;
  /** A tool name, matched loosely against the template's tools. */
  tool?: string;
  /** When set, only these template ids stay. */
  packIds?: ReadonlySet<string>;
  featured?: boolean;
  /** Template ids that are new or updated since the last visit. */
  freshIds?: ReadonlySet<string>;
  freshOnly?: boolean;
  limit?: number;
}

export interface RankedTemplate {
  entry: GalleryIndexEntry;
  why: string;
  score: number;
}

export function foldGalleryText(text: string): string {
  return text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim();
}

function queryWords(text: string): string[] {
  return foldGalleryText(text).split(" ").filter((word) => word.length > 1 && !STOP.has(word))
    .map((word) => word === "rechnung" ? "invoice" : word);
}

function tokens(text: string): string[] {
  const raw = queryWords(text);
  const extra: string[] = [];
  for (const word of raw) {
    const direct = EXTRA[word];
    if (direct) extra.push(...direct);
    else {
      for (const [key, values] of Object.entries(EXTRA)) {
        if (key.length >= 6 && word.startsWith(key)) { extra.push(...values); break; }
      }
    }
  }
  return [...new Set([...raw, ...extra.map((word) => foldGalleryText(word))].filter((word) => word.length > 1 && !STOP.has(word)))];
}

const foldedHaystack = new WeakMap<GalleryIndexEntry, string>();

function haystack(entry: GalleryIndexEntry): string {
  const cached = foldedHaystack.get(entry);
  if (cached) return cached;
  const next = foldGalleryText([entry.title, entry.domain, entry.category, entry.purpose, entry.whenToUse, entry.workflow, entry.exampleLead, entry.tags.join(" "), entry.toolNames.join(" ")].join("\n"));
  foldedHaystack.set(entry, next);
  return next;
}

export function goalForDomain(domain: string): GalleryGoal | "" {
  const found = GALLERY_GOALS.find((goal) => GOAL_DOMAINS[goal].includes(domain));
  return found ?? "";
}

/** An account or a remote MCP server. A filesystem server is already on this computer. */
export function needsConnection(name: string): boolean {
  const folded = name.toLowerCase();
  if (ACCOUNT.test(folded)) return true;
  return /mcp/.test(folded) && !/filesystem/.test(folded);
}

export function templateNeedsSetup(entry: Pick<GalleryIndexEntry, "toolNames">): boolean {
  return entry.toolNames.some((name) => needsConnection(name));
}

export function templateTraits(entry: Pick<GalleryIndexEntry, "toolNames">): { noAccount: boolean; offline: boolean; free: boolean } {
  const names = entry.toolNames.map((name) => name.toLowerCase());
  return {
    noAccount: names.every((name) => !ACCOUNT.test(name)),
    offline: names.every((name) => !NETWORK.test(name)),
    free: names.every((name) => !PAID.test(name)),
  };
}

function near(left: string, right: string): boolean {
  if (Math.abs(left.length - right.length) > 1) return false;
  let edits = 0;
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) { i += 1; j += 1; continue; }
    edits += 1;
    if (edits > 1) return false;
    if (left.length > right.length) i += 1;
    else if (right.length > left.length) j += 1;
    else { i += 1; j += 1; }
  }
  return edits + (left.length - i) + (right.length - j) <= 1;
}

function nearTitle(title: string, word: string): boolean {
  if (word.length < 5) return false;
  return foldGalleryText(title).split(" ").some((token) => token.length >= 5 && token !== word && near(token, word));
}

function clip(text: string): string {
  const line = text.replace(/\s+/g, " ").replace(/^[-*#\s]+/, "").trim();
  return line.length <= 140 ? line : `${line.slice(0, 139).trimEnd()}…`;
}

export function whyThisFits(entry: GalleryIndexEntry, words: readonly string[]): string {
  const purpose = clip(entry.purpose);
  const foldedPurpose = foldGalleryText(entry.purpose);
  const foldedTitle = foldGalleryText(entry.title);
  if (words.some((word) => foldedTitle.includes(word) || foldedPurpose.includes(word)) && purpose) return purpose;
  const when = entry.whenToUse.split("\n").map((line) => line.trim()).find((line) => line && !foldGalleryText(line).startsWith("when not"));
  if (when && words.some((word) => foldGalleryText(when).includes(word))) return clip(when);
  return purpose || entry.title;
}

function score(entry: GalleryIndexEntry, query: string, leadPhrase: string, words: string[], boosted?: ReadonlySet<string>): number {
  const base = entry.quality + (entry.targets.includes("grokbot") ? 0.15 : 0);
  if (!words.length) return base;
  const blob = haystack(entry);
  let total = entry.quality;
  const phrase = foldGalleryText(query);
  if (leadPhrase && foldGalleryText(entry.purpose).startsWith(leadPhrase)) total += 12;
  if (phrase.length > 2 && foldGalleryText(entry.title).includes(phrase)) total += 8;
  if (phrase.length > 2 && blob.includes(phrase)) total += 4;
  const goalHits = GALLERY_GOALS.filter((goal) => words.some((word) => GOAL_WORDS[goal].includes(word)));
  if (goalHits.some((goal) => GOAL_DOMAINS[goal].includes(entry.domain))) total += 4;
  for (const word of words) {
    if (foldGalleryText(entry.title).includes(word)) total += 5;
    if (entry.tags.some((tag) => foldGalleryText(tag).includes(word))) total += 4;
    if (foldGalleryText(`${entry.domain} ${entry.category}`).includes(word)) total += 3;
    if (entry.toolNames.some((name) => foldGalleryText(name).includes(word))) total += 3;
    if (foldGalleryText(entry.purpose).includes(word)) total += 2;
    if (foldGalleryText(entry.exampleLead).includes(word)) total += 2;
    if (foldGalleryText(`${entry.whenToUse} ${entry.workflow}`).includes(word)) total += 1;
    if (!foldGalleryText(entry.title).includes(word) && nearTitle(entry.title, word)) total += 3;
  }
  if (boosted?.has(entry.id)) total += 6;
  return total;
}

export function rankMatches(entries: readonly GalleryIndexEntry[], query: GalleryQuery = {}): RankedTemplate[] {
  const text = query.text?.trim() ?? "";
  const words = tokens(text);
  const originalWords = queryWords(text);
  const leadPhrase = originalWords.length >= 3 ? originalWords.join(" ") : "";
  const filtered = entries.filter((entry) => {
    if (query.domain && entry.domain !== query.domain) return false;
    if (query.category && entry.category !== query.category) return false;
    if (query.risk && entry.risk !== query.risk) return false;
    if (query.goal && !GOAL_DOMAINS[query.goal].includes(entry.domain)) return false;
    if (query.featured && entry.quality < 0.85) return false;
    if (query.freshOnly && !query.freshIds?.has(entry.id)) return false;
    const traits = templateTraits(entry);
    if (query.noAccount && !traits.noAccount) return false;
    if (query.offline && !traits.offline) return false;
    if (query.freeOnly && !traits.free) return false;
    if (query.noSetup && templateNeedsSetup(entry)) return false;
    if (query.tool && !entry.toolNames.some((name) => foldGalleryText(name).includes(foldGalleryText(query.tool ?? "")))) return false;
    if (query.packIds && !query.packIds.has(entry.id)) return false;
    return true;
  });
  const ranked = filtered
    .map((entry) => ({ entry, score: score(entry, text, leadPhrase, words, query.boostedIds), why: whyThisFits(entry, words) }))
    .filter((row) => !words.length || row.score > row.entry.quality)
    .sort((a, b) => b.score - a.score || b.entry.quality - a.entry.quality || a.entry.title.localeCompare(b.entry.title));
  const narrowed = Boolean(words.length || query.domain || query.category || query.risk || query.goal || query.noAccount || query.offline || query.freeOnly || query.noSetup || query.tool || query.packIds || query.featured || query.freshOnly);
  const limit = query.limit ?? (narrowed ? 24 : 8);
  return ranked.slice(0, limit);
}

/** Ranked templates for a job description. An empty query returns the strongest starting points, not the whole library. */
export function rankTemplates(entries: readonly GalleryIndexEntry[], query: GalleryQuery = {}): GalleryIndexEntry[] {
  return rankMatches(entries, query).map((row) => row.entry);
}

export function staffPicks(entries: readonly GalleryIndexEntry[], limit = 6): GalleryIndexEntry[] {
  return rankTemplates(entries, { featured: true, limit });
}

const GREETING = /^(hi|hello|hey|hallo|danke|thanks|thank|ok|okay|yes|no|ja|nein)\b/;

export function looksLikeTask(text: string): boolean {
  const folded = foldGalleryText(text);
  if (folded.length < 12 || GREETING.test(folded)) return false;
  const words = folded.split(" ").filter(Boolean);
  return folded.includes("?") || words.some((word) => TASK_VERBS.some((verb) => word.startsWith(verb)));
}

export function taskMatch(entries: readonly GalleryIndexEntry[], text: string, boostedIds?: ReadonlySet<string>): RankedTemplate | null {
  if (!looksLikeTask(text)) return null;
  const [top] = rankMatches(entries, { text, boostedIds, limit: 1 });
  if (!top || top.score < top.entry.quality + 4) return null;
  return top;
}

/** Use-case rows whose title or domain overlaps the query, so those templates rank higher. */
export function boostedTemplateIds(cases: readonly { title: string; domain: string; templateIds: readonly string[] }[], text: string): Set<string> {
  const words = tokens(text);
  const ids = new Set<string>();
  if (!words.length) return ids;
  for (const entry of cases) {
    const blob = foldGalleryText(`${entry.title} ${entry.domain}`);
    if (words.some((word) => blob.includes(word))) for (const id of entry.templateIds) ids.add(id);
  }
  return ids;
}
