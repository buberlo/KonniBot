import { useEffect, useId, useState, type ReactNode } from "react";
import { t } from "@/lib/i18n";
import type { LocaleKey } from "@/locales";
import { cn } from "@/lib/cn";
import { openExternalLink } from "@/lib/app-links";
import { hasActiveConnection } from "@/lib/connector-status";
import { preloadConnectedApps } from "@/lib/connected-apps";
import { Select } from "../Select";
import { inputCls } from "../bot-settings/field";
import { GALLERY_LANGUAGES, GALLERY_TONES, galleryDiff, galleryFieldChanges, galleryPreview, type GalleryLanguage, type GalleryTone } from "../../../shared/template-gallery-edit.ts";
import { connectionMatch, exampleCards, setupItems } from "../../../shared/template-gallery-show.ts";
import { GALLERY_GOALS, type GalleryGoal } from "../../../shared/template-gallery-rank.ts";
import type { GalleryDetail, GalleryDomain, GalleryExample, GalleryTool, McpServerRecord } from "../../../shared/template-gallery.ts";

const TONE_KEY: Record<GalleryTone, LocaleKey> = {
  plain: "gallery.tone.plain", friendly: "gallery.tone.friendly", direct: "gallery.tone.direct", formal: "gallery.tone.formal",
};
const LANGUAGE_KEY: Record<GalleryLanguage, LocaleKey> = {
  follow: "gallery.language.follow", en: "gallery.language.en", de: "gallery.language.de",
};
const GOAL_KEY: Record<GalleryGoal, LocaleKey> = {
  work: "gallery.goal.work", money: "gallery.goal.money", studying: "gallery.goal.studying",
  creating: "gallery.goal.creating", coding: "gallery.goal.coding", personal: "gallery.goal.personal",
};

export function GoalBar({ goal, onGoal }: { goal: GalleryGoal | ""; onGoal: (goal: GalleryGoal | "") => void }) {
  return <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("gallery.goals")}>
    {GALLERY_GOALS.map((item) => <button key={item} type="button" aria-pressed={goal === item} data-gallery-goal={item} className={cn("rounded-full px-3 py-1 text-[13px]", goal === item ? "bg-ink/[0.08] text-ink" : "bg-ink/[0.05] text-ink-secondary hover:bg-ink/[0.08]")} onClick={() => onGoal(goal === item ? "" : item)}>{t(GOAL_KEY[item])}</button>)}
  </div>;
}

export function TraitFilters({ noAccount, offline, freeOnly, noSetup, onNoAccount, onOffline, onFree, onNoSetup }: { noAccount: boolean; offline: boolean; freeOnly: boolean; noSetup: boolean; onNoAccount: (value: boolean) => void; onOffline: (value: boolean) => void; onFree: (value: boolean) => void; onNoSetup: (value: boolean) => void }) {
  const box = (checked: boolean, label: string, onChange: (value: boolean) => void) => <label className="flex items-center gap-2 text-[13px] text-ink"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />{label}</label>;
  return <div className="flex flex-wrap gap-4" role="group" aria-label={t("gallery.filters")}>
    {box(noAccount, t("gallery.filter.noAccount"), onNoAccount)}
    {box(offline, t("gallery.filter.offline"), onOffline)}
    {box(freeOnly, t("gallery.filter.free"), onFree)}
    {box(noSetup, t("gallery.filter.noSetup"), onNoSetup)}
  </div>;
}

const ROW = 168;

export function WindowedCards({ items, render }: { items: readonly { id: string }[]; render: (item: { id: string }, index: number) => ReactNode }) {
  const [scroll, setScroll] = useState(0);
  const [extra, setExtra] = useState(0);
  const height = 420;
  const start = Math.max(0, Math.floor(scroll / ROW) - 1);
  const count = Math.ceil(height / ROW) + 3 + extra;
  const slice = items.slice(start, start + count);
  if (items.length <= 12) return <ul className="mt-2 grid gap-2 sm:grid-cols-2">{items.map((item, index) => <li key={item.id}>{render(item, index)}</li>)}</ul>;
  return <div className="mt-2 h-[420px] overflow-y-auto" onScroll={(event) => setScroll(event.currentTarget.scrollTop)}>
    <ul className="relative" style={{ height: items.length * ROW }}>
      {slice.map((item, index) => <li key={item.id} className="absolute inset-x-0 px-0.5" style={{ top: (start + index) * ROW, height: ROW }} onFocus={() => { if (index >= slice.length - 2) setExtra((value) => value + 8); }}>{render(item, start + index)}</li>)}
    </ul>
  </div>;
}

export function ExampleList({ examples, onTry }: { examples: readonly GalleryExample[]; onTry: (prompt: string) => void }) {
  const cards = exampleCards(examples);
  if (!cards.length) return null;
  return <section>
    <h4 className="text-[15px] font-semibold text-ink">{t("gallery.whatItDoes")}</h4>
    <ul className="mt-2 space-y-3">
      {cards.map((card) => <li key={card.title} className="rounded-xl bg-card px-3 py-3">
        <p className="text-[13px] font-medium text-ink">{card.title}</p>
        {card.generated && <p className="mt-1 text-[12px] text-ink-tertiary">{card.label || t("gallery.generated")}</p>}
        {card.prompt && <p className="mt-2 text-[13px] text-ink-secondary"><span className="text-ink-tertiary">{t("gallery.examplePrompt")}: </span>{card.prompt}</p>}
        {card.output && <p className="mt-1 text-[13px] text-ink-secondary"><span className="text-ink-tertiary">{t("gallery.exampleOutput")}: </span>{card.output}</p>}
        {card.sourceUrl && <button type="button" className="mt-2 text-[12px] text-accent-text hover:underline" onClick={() => void openExternalLink(card.sourceUrl!)}>{t("gallery.source")}</button>}
        {card.prompt && <button type="button" className="mt-2 block text-[13px] text-accent-text hover:underline" onClick={() => onTry(card.prompt)}>{t("gallery.try")}</button>}
      </li>)}
    </ul>
  </section>;
}

export function SetupList(props: { detail: GalleryDetail; domain?: GalleryDomain; servers: readonly McpServerRecord[]; tools: GalleryTool[]; setTools: (tools: GalleryTool[]) => void; onConnect: () => void; onServer: (id: string) => void }) {
  const category = props.domain?.categories.find((item) => item.slug === props.detail.category);
  const items = setupItems(props.detail.tools, props.detail.recommendedMcpIds, props.servers, category?.recommended ?? []);
  const [connected, setConnected] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    void preloadConnectedApps().then((inventory) => {
      if (!live) return;
      setConnected(Object.entries(inventory.services).filter(([, status]) => hasActiveConnection(status)).map(([key]) => key));
    }).catch(() => { if (live) setConnected([]); });
    return () => { live = false; };
  }, []);
  return <section data-gallery-setup="">
    <h4 className="text-[15px] font-semibold text-ink">{t("gallery.setupTitle")}</h4>
    <p className="mt-1 text-[12px] text-ink-tertiary">{t("gallery.toolsNote")}</p>
    <ul className="mt-2 space-y-2">
      {items.map((item) => {
        const on = props.tools.some((tool) => tool.name === item.name || tool.catalogId === item.catalogId);
        const linked = connectionMatch(item.catalogId ?? item.name, connected);
        return <li key={item.key} className="rounded-lg border border-hairline/40 px-3 py-2">
          <div className="flex items-start justify-between gap-2">
            <label className="flex items-start gap-2 text-[13px] text-ink">
              <input type="checkbox" className="mt-0.5" checked={on} onChange={() => {
                if (on) props.setTools(props.tools.filter((tool) => tool.name !== item.name && tool.catalogId !== item.catalogId));
                else props.setTools([...props.tools, { name: item.name, install: item.url ?? "", versionNotes: item.access, why: item.why, ...(item.catalogId ? { catalogId: item.catalogId } : {}) }]);
              }} />
              <span><span className="font-medium">{item.name}</span> <span className="text-ink-tertiary">{item.recommended ? t("gallery.setupRecommended") : t("gallery.setupAlternative")}</span></span>
            </label>
            {linked ? <span className="text-[12px] text-success">{t("gallery.setupConnected")}</span> : <button type="button" className="shrink-0 text-[12px] text-accent-text hover:underline" onClick={props.onConnect}>{t("gallery.setupConnect")}</button>}
          </div>
          <p className="mt-1 text-[12px] text-ink-secondary">{item.why}</p>
          <p className="mt-1 text-[12px] text-ink-tertiary">{t("gallery.setupAccess")}: {item.access}</p>
          {item.catalogId && <button type="button" className="mt-1 text-[12px] text-accent-text hover:underline" onClick={() => props.onServer(item.catalogId!)}>{t("gallery.mcp")}</button>}
        </li>;})}
    </ul>
  </section>;
}

export function TemplateEditor(props: {
  original: { name: string; goal: string; instructions: string; tools: string[] };
  name: string; setName: (value: string) => void;
  goal: string; setGoal: (value: string) => void;
  instructions: string; setInstructions: (value: string) => void;
  tools: string[];
  tone: GalleryTone; setTone: (value: GalleryTone) => void;
  language: GalleryLanguage; setLanguage: (value: GalleryLanguage) => void;
  examplePrompt: string; setExamplePrompt: (value: string) => void;
  busy: boolean; onUse: () => void;
  onSave: () => void; saved: boolean; onDuplicate: () => void; onExport: () => void; onImport: (file: File) => void;
}) {
  const instructionsId = useId();
  const [advanced, setAdvanced] = useState(false);
  const preview = galleryPreview({ name: props.name, goal: props.goal, tools: props.tools, tone: props.tone, language: props.language });
  const changes = galleryFieldChanges(props.original, { name: props.name, goal: props.goal, instructions: props.instructions, tools: props.tools });
  const diff = galleryDiff(props.original.instructions, props.instructions);
  const toneLabel = t(TONE_KEY[props.tone]);
  const languageLabel = t(LANGUAGE_KEY[props.language]);
  return <section data-gallery-editor="" className="space-y-3 rounded-xl border border-hairline/40 px-3 py-3">
    <h4 className="text-[15px] font-semibold text-ink">{t("gallery.preview")}</h4>
    <p className="text-[13px] leading-relaxed text-ink-secondary">{t("gallery.previewBody", { name: preview.name, goal: preview.goal || t("gallery.askPlaceholder"), tools: preview.tools.join(", ") || t("gallery.emptyTools"), tone: toneLabel, language: languageLabel })}</p>
    <label className="block text-[13px] text-ink-secondary">{t("gallery.editName")}
      <input dir="auto" className={cn(inputCls, "mt-1.5")} value={props.name} onChange={(event) => props.setName(event.target.value)} />
    </label>
    <label className="block text-[13px] text-ink-secondary">{t("gallery.editDescription")}
      <textarea dir="auto" className={cn(inputCls, "mt-1.5 min-h-20")} value={props.goal} onChange={(event) => props.setGoal(event.target.value)} />
    </label>
    <div className="flex flex-wrap gap-2">
      <label className="text-[13px] text-ink-secondary">{t("gallery.tone")}
        <Select size="sm" className="ml-2 w-auto" value={props.tone} onChange={(event) => props.setTone(event.target.value as GalleryTone)} aria-label={t("gallery.tone")}>
          {GALLERY_TONES.map((tone) => <option key={tone} value={tone}>{t(TONE_KEY[tone])}</option>)}
        </Select>
      </label>
      <label className="text-[13px] text-ink-secondary">{t("gallery.language")}
        <Select size="sm" className="ml-2 w-auto" value={props.language} onChange={(event) => props.setLanguage(event.target.value as GalleryLanguage)} aria-label={t("gallery.language")}>
          {GALLERY_LANGUAGES.map((language) => <option key={language} value={language}>{t(LANGUAGE_KEY[language])}</option>)}
        </Select>
      </label>
    </div>
    <label className="block text-[13px] text-ink-secondary">{t("gallery.editPrompt")}
      <textarea dir="auto" className={cn(inputCls, "mt-1.5 min-h-16")} value={props.examplePrompt} onChange={(event) => props.setExamplePrompt(event.target.value)} />
    </label>
    <button type="button" className="text-[13px] text-accent-text hover:underline" aria-expanded={advanced} aria-controls={instructionsId} onClick={() => setAdvanced((value) => !value)}>{t("gallery.advanced")}</button>
    <div id={instructionsId} hidden={!advanced}><label className="block text-[13px] text-ink-secondary">{t("gallery.editInstructions")}
      <textarea dir="auto" className={cn(inputCls, "mt-1.5 min-h-40 font-mono text-[13px]")} value={props.instructions} onChange={(event) => props.setInstructions(event.target.value)} />
    </label></div>
    <div>
      <h5 className="text-[13px] font-medium text-ink">{t("gallery.diff")}</h5>
      {changes.length === 0 && diff.length === 0 ? <p className="mt-1 text-[12px] text-ink-tertiary">{t("gallery.diffNone")}</p> : <ul className="mt-1 space-y-1">
        {changes.filter((change) => change.field !== "instructions").map((change) => <li key={change.field} className="text-[12px] text-ink-secondary">{change.field}: {change.after}</li>)}
        {diff.slice(0, 12).map((line, index) => <li key={`${line.kind}-${index}`} className={cn("font-mono text-[12px]", line.kind === "add" ? "text-success" : "text-danger")}>{line.kind === "add" ? "+ " : "− "}{line.text}</li>)}
      </ul>}
    </div>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="ui-button" onClick={props.onSave}>{props.saved ? t("gallery.saved") : t("gallery.saveMine")}</button>
      <button type="button" className="ui-button" onClick={props.onDuplicate}>{t("gallery.duplicate")}</button>
      <button type="button" className="ui-button" onClick={props.onExport}>{t("gallery.exportPackage")}</button>
      <label className="ui-button cursor-pointer focus-within:outline-2 focus-within:outline-focus">{t("gallery.importPackage")}
        <input type="file" accept="application/json,.json" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) props.onImport(file); event.target.value = ""; }} />
      </label>
    </div>
    <button type="button" disabled={props.busy || !props.name.trim()} className="ui-button ui-button-primary" onClick={props.onUse}>{props.busy ? t("gallery.creating") : t("gallery.use")}</button>
  </section>;
}
