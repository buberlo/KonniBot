import { useState, type KeyboardEvent } from "react";
import { Search } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/cn";
import type { GalleryGoal } from "../../../shared/template-gallery-rank.ts";
import type { GalleryDomain, GalleryIndexEntry, GalleryPack, GalleryRisk, GalleryUseCase } from "../../../shared/template-gallery.ts";
import type { SavedTemplate } from "@/lib/gallery-library";
import { Select } from "../Select";
import { KonniHead } from "../KonniHead";
import { inputCls } from "../bot-settings/field";
import { nextResultIndex } from "../../../shared/template-effort.ts";
import { GoalBar, TraitFilters, WindowedCards } from "./GalleryPanels";
import { IntentAsk } from "./IntentAsk";
import { SampleRun } from "./SampleRun";
import { BadgePills, riskClass, RISK_KEY } from "./GalleryPlan";

const RISKS: GalleryRisk[] = ["low", "medium", "high"];

function domainTitle(domains: readonly GalleryDomain[], slug: string): string {
  return domains.find((domain) => domain.slug === slug)?.title ?? slug;
}

const DOMAIN_COLORS = ["#e07a5f", "#d4a017", "#7cb342", "#2a9d8f", "#4c6ef5", "#9b5de5", "#c17f59", "#3d5a80"];

function domainColor(slug: string): string {
  let hash = 0;
  for (const char of slug) hash = Math.imul(hash, 31) + char.charCodeAt(0);
  return DOMAIN_COLORS[Math.abs(hash) % DOMAIN_COLORS.length] ?? DOMAIN_COLORS[0]!;
}

function DomainArt({ slug, title }: { slug: string; title: string }) {
  return <svg viewBox="0 0 96 64" data-gallery-domain-art={slug} className="h-16 w-24 shrink-0 rounded-lg" aria-hidden="true">
    <rect width="96" height="64" rx="12" fill={domainColor(slug)} />
    <text x="48" y="38" textAnchor="middle" fill="#fff" fontSize="13" fontFamily="sans-serif">{title.slice(0, 12)}</text>
  </svg>;
}

function CardArt({ src, slug, title }: { src: string; slug: string; title: string }) {
  const [broken, setBroken] = useState(false);
  if (broken || !src) return <DomainArt slug={slug} title={title} />;
  return <img src={src} alt="" className="h-16 w-24 shrink-0 rounded-lg bg-inset object-cover" onError={() => setBroken(true)} />;
}

function moveFocus(event: KeyboardEvent<HTMLElement>) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Home" && event.key !== "End") return;
  const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-gallery-result]")];
  const index = buttons.findIndex((button) => button === document.activeElement);
  const next = nextResultIndex(buttons.length, index, event.key);
  if (next === null) return;
  event.preventDefault();
  buttons[next]?.focus();
}

function Filter({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: Array<[string, string]> }) {
  return <Select size="sm" className="w-auto" value={value} onChange={(event) => onChange(event.target.value)} aria-label={label}>
    <option value="">{label}</option>
    {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
  </Select>;
}

function TemplateCard(props: { entry: GalleryIndexEntry; domain: string; fresh?: boolean; popular?: boolean; recommended?: boolean; favorite?: boolean; onOpen: () => void; onFavorite: () => void }) {
  const { entry } = props;
  return <div className="flex h-full gap-2 rounded-xl border border-hairline/40 bg-card p-3 hover:bg-ink/[0.04]">
    <button type="button" data-gallery-result={entry.id} className="flex min-w-0 flex-1 gap-3 text-left" onClick={props.onOpen}>
      <CardArt src={entry.screenshot} slug={entry.domain} title={props.domain} />
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2">
          <KonniHead id={entry.id} size={28} />
          <span className="text-[14px] font-medium text-ink">{entry.title}</span>
          {props.fresh && <span className="text-[11px] text-ink-tertiary">{t("gallery.badgeUpdated")}</span>}
          <span className={cn("rounded-full border px-1.5 py-0.5 text-[11px]", riskClass(entry.risk))}>{t(RISK_KEY[entry.risk])}</span>
        </span>
        <span className="mt-1 block"><BadgePills entry={entry} popular={props.popular} recommended={props.recommended} /></span>
        <span className="mt-1 block text-[12px] text-ink-tertiary">{props.domain}</span>
        <span className="mt-1 line-clamp-2 block text-[13px] text-ink-secondary">{entry.purpose}</span>
      </span>
    </button>
    <button type="button" aria-pressed={props.favorite} aria-label={props.favorite ? t("gallery.favoriteRemove") : t("gallery.favoriteAdd")} className={cn("h-8 shrink-0 rounded-lg px-2 text-[13px]", props.favorite ? "text-ink" : "text-ink-tertiary hover:text-ink")} onClick={props.onFavorite}>{props.favorite ? "★" : "☆"}</button>
  </div>;
}

export function GalleryHome(props: {
  entries: GalleryIndexEntry[];
  query: string; setQuery: (value: string) => void;
  domain: string; category: string; risk: GalleryRisk | ""; domains: GalleryDomain[]; categories: GalleryDomain["categories"];
  onDomain: (value: string) => void; onCategory: (value: string) => void; onRisk: (value: GalleryRisk | "") => void;
  tool: string; onTool: (value: string) => void; pack: string; onPackFilter: (value: string) => void;
  browsing: boolean; visible: GalleryIndexEntry[]; more: boolean; onMore: () => void;
  goal: GalleryGoal | ""; onGoal: (goal: GalleryGoal | "") => void;
  noAccount: boolean; offline: boolean; freeOnly: boolean; noSetup: boolean;
  onNoAccount: (value: boolean) => void; onOffline: (value: boolean) => void; onFree: (value: boolean) => void; onNoSetup: (value: boolean) => void;
  onClear: () => void; narrowed: boolean;
  picks: GalleryIndexEntry[]; fresh: ReadonlySet<string>; updated: boolean;
  recommendedIds: ReadonlySet<string>; packedIds: ReadonlySet<string>; favoriteIds: ReadonlySet<string>; onFavorite: (id: string) => void;
  recent: GalleryIndexEntry[]; favorites: GalleryIndexEntry[]; suggested: GalleryIndexEntry[];
  mine: SavedTemplate[]; onUseSaved: (item: SavedTemplate) => void; onRemoveSaved: (id: string) => void;
  packs: GalleryPack[]; cases: GalleryUseCase[];
  onOpen: (id: string) => void; onStart: (id: string) => void; onPack: (slug: string) => void; onMcp: () => void; onGuides: () => void; onSources: () => void;
  ask?: string;
  onImportFile: (file: File) => void;
  onImportUrl: (url: string) => void;
  onPackFavourites: () => void;
  canPack: boolean;
}) {
  const card = (entry: GalleryIndexEntry) => <TemplateCard entry={entry} domain={domainTitle(props.domains, entry.domain)} fresh={props.fresh.has(entry.id)} popular={props.packedIds.has(entry.id)} recommended={props.recommendedIds.has(entry.id)} favorite={props.favoriteIds.has(entry.id)} onOpen={() => props.onOpen(entry.id)} onFavorite={() => props.onFavorite(entry.id)} />;
  const row = (title: string, items: GalleryIndexEntry[]) => items.length > 0 && <section>
    <h3 className="text-[13px] font-medium text-ink-secondary">{title}</h3>
    <ul className="mt-2 grid gap-2 sm:grid-cols-2">{items.map((entry) => <li key={entry.id}>{card(entry)}</li>)}</ul>
  </section>;
  return <div className="space-y-6" onKeyDown={moveFocus}>
    <IntentAsk inputId="gallery-home-ask" initialQuery={props.ask ?? ""} onUse={props.onStart} onOpen={props.onOpen} />
    {props.browsing && <SampleRun compact />}
    {props.browsing && <LibraryBar onImportFile={props.onImportFile} onImportUrl={props.onImportUrl} onPackFavourites={props.onPackFavourites} canPack={props.canPack} />}
    <label className="block text-[13px] text-ink-secondary">{t("gallery.search")}
      <span className="relative mt-1.5 block">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-tertiary" />
        <input className={cn(inputCls, "pl-9")} value={props.query} placeholder={t("gallery.searchPlaceholder")} onChange={(event) => props.setQuery(event.target.value)} />
      </span>
    </label>
    <GoalBar goal={props.goal} onGoal={props.onGoal} />
    <div className="flex flex-wrap gap-2" role="group" aria-label={t("gallery.filters")}>
      <Filter label={t("gallery.allDomains")} value={props.domain} onChange={props.onDomain} options={props.domains.map((item) => [item.slug, item.title])} />
      <Filter label={t("gallery.allCategories")} value={props.category} onChange={props.onCategory} options={props.categories.map((item) => [item.slug, item.title])} />
      <Filter label={t("gallery.allRisks")} value={props.risk} onChange={(value) => props.onRisk(value as GalleryRisk | "")} options={RISKS.map((item) => [item, t(RISK_KEY[item])])} />
      <Filter label={t("gallery.filter.pack")} value={props.pack} onChange={props.onPackFilter} options={props.packs.map((item) => [item.slug, item.title])} />
      <label className="text-[13px] text-ink-secondary">{t("gallery.filter.tool")}
        <input className={cn(inputCls, "ml-2 w-40")} value={props.tool} aria-label={t("gallery.filter.tool")} onChange={(event) => props.onTool(event.target.value)} />
      </label>
    </div>
    <TraitFilters noAccount={props.noAccount} offline={props.offline} freeOnly={props.freeOnly} noSetup={props.noSetup} onNoAccount={props.onNoAccount} onOffline={props.onOffline} onFree={props.onFree} onNoSetup={props.onNoSetup} />
    {props.narrowed && <button type="button" className="text-[13px] text-accent-text hover:underline" onClick={props.onClear}>{t("gallery.filter.clear")}</button>}
    {props.updated && <p role="status" className="text-[13px] text-ink-secondary">{t("gallery.freshNote")}</p>}
    {props.browsing && <>
      {row(t("gallery.suggested"), props.suggested)}
      {row(t("gallery.recent"), props.recent)}
      {row(t("gallery.favorites"), props.favorites)}
    </>}
    <section>
      <h3 className="text-[13px] font-medium text-ink-secondary">{props.browsing ? t("gallery.startHere") : t("gallery.results", { count: props.visible.length })}</h3>
      {props.visible.length === 0 ? <div className="mt-3 rounded-xl border border-hairline/40 px-4 py-6 text-center">
        <p className="text-[15px] font-medium text-ink">{t("gallery.emptyTitle")}</p>
        <p className="mt-1 text-[13px] text-ink-tertiary">{t("gallery.noMatches")}</p>
        <button type="button" className="mt-3 text-[13px] text-accent-text hover:underline" onClick={props.onClear}>{t("gallery.filter.clear")}</button>
      </div> : <WindowedCards items={props.visible} render={(item) => card(item as GalleryIndexEntry)} />}
      {props.more && <button type="button" className="mt-2 text-[13px] text-accent-text hover:underline" onClick={props.onMore}>{t("gallery.showMore")}</button>}
    </section>
    {props.browsing && <>
      {props.picks.length > 0 && <section>
        <h3 className="text-[13px] font-medium text-ink-secondary">{t("gallery.featured")}</h3>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">{props.picks.map((entry) => <li key={entry.id}>{card(entry)}</li>)}</ul>
      </section>}
      <section>
        <h3 className="text-[13px] font-medium text-ink-secondary">{t("gallery.mine")}</h3>
        {props.mine.length === 0 ? <p className="mt-2 text-[13px] text-ink-tertiary">{t("gallery.mineEmpty")}</p> : <ul className="mt-2 space-y-1">{props.mine.map((item) => <li key={item.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-ink/[0.04]">
          <button type="button" className="flex min-w-0 items-center gap-2 text-left text-[13px] text-ink" onClick={() => props.onUseSaved(item)}><KonniHead id={item.sourceId} shape="round" size={28} />{item.name}</button>
          <button type="button" className="text-[12px] text-ink-tertiary hover:text-ink" onClick={() => props.onRemoveSaved(item.id)}>{t("gallery.removeTool", { name: item.name })}</button>
        </li>)}</ul>}
      </section>
      <section>
        <h3 className="text-[13px] font-medium text-ink-secondary">{t("gallery.jobs")}</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {props.cases.filter((item) => item.agent === "grokbot").slice(0, 8).map((item) => <button key={item.id} type="button" className="rounded-full bg-ink/[0.05] px-3 py-1 text-[12px] text-ink hover:bg-ink/[0.08]" onClick={() => { props.onDomain(item.domain); props.setQuery(""); }}>{item.title}</button>)}
        </div>
      </section>
      <section>
        <h3 className="text-[13px] font-medium text-ink-secondary">{t("gallery.starterTeams")}</h3>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {props.packs.map((item) => <li key={item.slug}><button type="button" className="w-full rounded-xl border border-hairline/40 bg-card px-3 py-3 text-left hover:bg-ink/[0.04]" onClick={() => props.onPack(item.slug)}>
            <span className="mb-2 flex -space-x-2">{item.templateIds.slice(0, 4).map((id) => <KonniHead key={id} id={id} shape="round" size={28} />)}</span>
            <span className="block text-[14px] font-medium text-ink">{item.title}</span>
            <span className="mt-1 block text-[12px] text-ink-tertiary">{t("gallery.packCount", { count: item.templateIds.length })}</span>
          </button></li>)}
        </ul>
      </section>
      <section>
        <h3 className="text-[13px] font-medium text-ink-secondary">{t("gallery.domains")}</h3>
        <ul className="mt-2 grid gap-2 sm:grid-cols-3">
          {props.domains.map((item) => <li key={item.slug}><button type="button" className="flex w-full items-center gap-2 rounded-xl border border-hairline/40 px-3 py-2 text-left hover:bg-ink/[0.04]" onClick={() => props.onDomain(item.slug)}>
            <DomainArt slug={item.slug} title={item.title} />
            <span>
              <span className="block text-[13px] text-ink">{item.title}</span>
              <span className="text-[12px] text-ink-tertiary">{t("gallery.domainCount", { count: props.entries.filter((entry) => entry.domain === item.slug).length })}</span>
            </span>
          </button></li>)}
        </ul>
      </section>
      <div className="flex flex-wrap gap-4 text-[13px]">
        <button type="button" className="text-accent-text hover:underline" onClick={props.onMcp}>{t("gallery.mcp")}</button>
        <button type="button" className="text-accent-text hover:underline" onClick={props.onGuides}>{t("gallery.guides")}</button>
        <button type="button" className="text-accent-text hover:underline" onClick={props.onSources}>{t("gallery.sources")}</button>
      </div>
    </>}
  </div>;
}

function LibraryBar(props: { onImportFile: (file: File) => void; onImportUrl: (url: string) => void; onPackFavourites: () => void; canPack: boolean }) {
  const [url, setUrl] = useState("");
  return <section className="space-y-2 rounded-xl border border-hairline/40 px-3 py-3" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const file = event.dataTransfer.files[0]; if (file) props.onImportFile(file); }}>
    <p className="text-[13px] text-ink-secondary">{t("gallery.importDropHint")}</p>
    <div className="flex flex-wrap gap-2">
      <label className="ui-button cursor-pointer focus-within:outline-2 focus-within:outline-focus">{t("gallery.importOpenFile")}
        <input type="file" accept="application/json,.json" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) props.onImportFile(file); event.target.value = ""; }} />
      </label>
      <button type="button" className="ui-button" disabled={!props.canPack} onClick={props.onPackFavourites}>{t("gallery.packFavourites")}</button>
    </div>
    <form className="flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); if (url.trim()) props.onImportUrl(url); }}>
      <label className="min-w-0 flex-1 text-[13px] text-ink-secondary">{t("gallery.importUrl")}
        <input className={`${inputCls} mt-1.5`} value={url} inputMode="url" placeholder={t("gallery.importUrlPlaceholder")} onChange={(event) => setUrl(event.target.value)} />
      </label>
      <button type="submit" disabled={!url.trim()} className="ui-button self-end">{t("gallery.importOpenUrl")}</button>
    </form>
  </section>;
}
