import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Loader2, Search, X } from "lucide-react";
import { t } from "@/lib/i18n";
import type { LocaleKey } from "@/locales";
import { cn } from "@/lib/cn";
import { copyText } from "@/lib/copy-text";
import { openExternalLink } from "@/lib/app-links";
import { useShowThreads } from "@/lib/thread-preferences";
import { announceNewBot } from "@/lib/new-bot";
import { createGalleryBot, galleryDraft } from "@/lib/template-gallery-create";
import { prefillDraft } from "@/lib/drafts";
import { loadSavedTemplates, loadSeenCatalog, newSavedId, removeSavedTemplate, saveTemplate, savedFromPackage, storeSeenCatalog, type SavedTemplate } from "@/lib/gallery-library";
import {
  loadGalleryAdapters, loadGalleryDetail, loadGalleryDomains, loadGalleryIndex, loadGalleryManifest, loadGalleryPacks, loadGalleryUseCases, loadMcpCatalog, loadSourceUrls,
} from "@/lib/template-gallery-client";
import type { Bot } from "@/state/store";
import { sameItems, useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { Select } from "../Select";
import { boostedTemplateIds, rankTemplates, staffPicks, type GalleryGoal } from "../../../shared/template-gallery-rank.ts";
import { exportPreview, instructionsFor, templatePackage, type GalleryBotDraft } from "../../../shared/template-gallery-package.ts";
import type { GalleryLanguage, GalleryTone } from "../../../shared/template-gallery-edit.ts";
import { catalogChanged, freshTemplateIds, versionNote, type SeenCatalog } from "../../../shared/template-gallery-show.ts";
import type { GalleryAdapter, GalleryDetail, GalleryDomain, GalleryIndexEntry, GalleryPack, GalleryRisk, GalleryTool, GalleryUseCase, McpServerRecord } from "../../../shared/template-gallery.ts";
import { KonniHead } from "../KonniHead";
import { ExampleList, GoalBar, SetupList, TemplateEditor, TraitFilters, WindowedCards } from "./GalleryPanels";
import { Layer } from "../Layer";
import { inputCls } from "../bot-settings/field";

const RISKS: GalleryRisk[] = ["low", "medium", "high"];
const RISK_KEY: Record<GalleryRisk, LocaleKey> = {
  low: "gallery.risk.low", medium: "gallery.risk.medium", high: "gallery.risk.high",
};

function riskClass(risk: GalleryRisk): string {
  if (risk === "high") return "border-danger/30 bg-danger/10 text-danger";
  if (risk === "medium") return "border-warning/30 bg-warning/10 text-warning";
  return "border-success/30 bg-success/10 text-success";
}

function domainTitle(domains: readonly GalleryDomain[], slug: string): string {
  return domains.find((domain) => domain.slug === slug)?.title ?? slug;
}

export function TemplateGallery(props: { onClose: () => void; initialQuery?: string; initialId?: string; onCreated?: (bot: Bot) => void }) {
  return <Layer modal><GalleryBody {...props} /></Layer>;
}

function GalleryBody({ onClose, initialQuery = "", initialId, onCreated }: { onClose: () => void; initialQuery?: string; initialId?: string; onCreated?: (bot: Bot) => void }) {
  const dispatch = useStoreDispatch();
  const bots = useStoreSelector((state) => state.bots, sameItems);
  const showThreads = useShowThreads();
  const [query, setQuery] = useState(initialQuery);
  const [domain, setDomain] = useState("");
  const [category, setCategory] = useState("");
  const [risk, setRisk] = useState<GalleryRisk | "">("");
  const [goal, setGoal] = useState<GalleryGoal | "">("");
  const [noAccount, setNoAccount] = useState(false);
  const [offline, setOffline] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);
  const [tone, setTone] = useState<GalleryTone>("plain");
  const [language, setLanguage] = useState<GalleryLanguage>("follow");
  const [saved, setSaved] = useState(false);
  const [mine, setMine] = useState<SavedTemplate[]>([]);
  const [seen, setSeen] = useState<SeenCatalog | null>(null);
  const [pin, setPin] = useState("");
  const [shown, setShown] = useState(8);
  const [entries, setEntries] = useState<GalleryIndexEntry[] | null>(null);
  const [domains, setDomains] = useState<GalleryDomain[]>([]);
  const [packs, setPacks] = useState<GalleryPack[]>([]);
  const [cases, setCases] = useState<GalleryUseCase[]>([]);
  const [adapters, setAdapters] = useState<GalleryAdapter[]>([]);
  const [servers, setServers] = useState<McpServerRecord[]>([]);
  const [sources, setSources] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const [view, setView] = useState<"home" | "detail" | "mcp" | "pack" | "guides" | "sources">(initialId ? "detail" : "home");
  const [detail, setDetail] = useState<GalleryDetail | null>(null);
  const [serverId, setServerId] = useState("");
  const [packSlug, setPackSlug] = useState("");
  const [guideId, setGuideId] = useState("grokbot");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [tools, setTools] = useState<GalleryTool[]>([]);
  const [includeGuide, setIncludeGuide] = useState(true);
  const [exportKind, setExportKind] = useState<"generic" | "claude" | "cursor">("generic");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    setMine(loadSavedTemplates());
    setSeen(loadSeenCatalog());
    void Promise.all([loadGalleryIndex(), loadGalleryDomains(), loadGalleryPacks(), loadGalleryUseCases(), loadGalleryAdapters(), loadMcpCatalog(), loadGalleryManifest()])
      .then(([nextEntries, nextDomains, nextPacks, nextCases, nextAdapters, nextServers, manifest]) => {
        if (!live) return;
        setEntries(nextEntries);
        setDomains(nextDomains);
        setPacks(nextPacks);
        setCases(nextCases);
        setAdapters(nextAdapters);
        setServers(nextServers);
        setPin(manifest.pin.templates);
      })
      .catch((cause: unknown) => { if (live) setError(cause instanceof Error ? cause.message : t("gallery.loadError")); });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (!initialId) return;
    let live = true;
    void loadGalleryDetail(initialId).then((next) => {
      if (!live) return;
      setDetail(next);
      setName(next.title);
      setDescription(next.purpose);
      setInstructions(instructionsFor(next));
      setTools(next.tools);
      setTone("plain");
      setLanguage("follow");
      setSaved(false);
      setIncludeGuide(true);
      setGuideId(next.targets.includes("grokbot") ? "grokbot" : "generic");
      setView("detail");
    }).catch((cause: unknown) => {
      if (live) setError(cause instanceof Error ? cause.message : t("gallery.detailMissing"));
    });
    return () => { live = false; };
  }, [initialId]);

  function close() {
    if (entries && pin) storeSeenCatalog({ pin, versions: Object.fromEntries(entries.map((entry) => [entry.id, entry.version])) });
    onClose();
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { event.preventDefault(); close(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, entries, pin]);

  function openDetail(next: GalleryDetail) {
    setDetail(next);
    setName(next.title);
    setDescription(next.purpose);
    setInstructions(instructionsFor(next));
    setTools(next.tools);
    setTone("plain");
    setLanguage("follow");
    setSaved(false);
    setIncludeGuide(true);
    setGuideId(next.targets.includes("grokbot") ? "grokbot" : "generic");
    setView("detail");
    setError("");
  }

  const boosted = useMemo(() => boostedTemplateIds(cases, query), [cases, query]);
  const fresh = useMemo(() => entries ? freshTemplateIds(entries, seen) : new Set<string>(), [entries, seen]);
  const narrowed = Boolean(query.trim() || domain || category || risk || goal || noAccount || offline || freeOnly);
  const results = useMemo(() => entries ? rankTemplates(entries, { text: query, domain, category, risk, goal, boostedIds: boosted, noAccount, offline, freeOnly, limit: narrowed ? 200 : shown + 1 }) : [], [entries, query, domain, category, risk, goal, boosted, noAccount, offline, freeOnly, shown, narrowed]);
  const visible = narrowed ? results : results.slice(0, shown);
  const browsing = !narrowed;
  const categories = domains.find((item) => item.slug === domain)?.categories ?? [];
  const server = servers.find((item) => item.id === serverId);
  const pack = packs.find((item) => item.slug === packSlug);
  const guide = adapters.find((item) => item.id === guideId) ?? adapters.find((item) => item.id === "grokbot");

  async function createOne(draft: GalleryBotDraft, names: Bot[]): Promise<Bot | null> {
    const { bot, warnings, paused } = await createGalleryBot(draft, names);
    announceNewBot(dispatch, bot, warnings, { showThreads, source: "preset", paused });
    names.push(bot);
    return bot;
  }

  async function useTemplate() {
    if (!detail || busy || !name.trim()) return;
    setBusy(true);
    setError("");
    try {
      const bot = await createOne(galleryDraft(detail, { name, description, instructions, tools, voice: { tone, language }, guide: includeGuide ? guide : undefined }), [...bots]);
      if (bot) { dispatch({ type: "select", id: bot.id }); onCreated?.(bot); close(); }
    } catch (cause) {
      setError(t("gallery.error", { error: cause instanceof Error ? cause.message : String(cause) }));
    } finally {
      setBusy(false);
    }
  }

  async function usePack() {
    if (!pack || busy) return;
    setBusy(true);
    setError("");
    const names = [...bots];
    try {
      let last: Bot | null = null;
      for (const id of pack.templateIds) {
        const full = await loadGalleryDetail(id);
        const adapter = adapters.find((entry) => entry.id === "grokbot");
        last = await createOne(galleryDraft(full, { name: full.title, description: full.purpose, instructions: instructionsFor(full), tools: full.tools, guide: adapter }), names);
      }
      if (last) { dispatch({ type: "select", id: last.id }); onCreated?.(last); }
      close();
    } catch (cause) {
      setError(t("gallery.error", { error: cause instanceof Error ? cause.message : String(cause) }));
    } finally {
      setBusy(false);
    }
  }

  async function tryPrompt(prompt: string) {
    if (!detail || busy) return;
    setBusy(true);
    setError("");
    try {
      const bot = await createOne(galleryDraft(detail, { name, description, instructions, tools, voice: { tone, language }, guide: includeGuide ? guide : undefined }), [...bots]);
      if (bot) {
        prefillDraft(`bot:${bot.id}:${bot.threadId}`, prompt);
        dispatch({ type: "select", id: bot.id });
        onCreated?.(bot);
        close();
      }
    } catch (cause) {
      setError(t("gallery.error", { error: cause instanceof Error ? cause.message : String(cause) }));
    } finally {
      setBusy(false);
    }
  }

  function remember() {
    if (!detail) return;
    setMine(saveTemplate({ id: newSavedId(), sourceId: detail.id, version: detail.version, title: detail.title, name, description, instructions, toolNames: tools.map((tool) => tool.name), tone, language, savedAt: new Date().toISOString() }));
    setSaved(true);
  }

  function downloadPackage() {
    if (!detail) return;
    const document = templatePackage(galleryDraft(detail, { name, description, instructions, tools, voice: { tone, language }, guide: includeGuide ? guide : undefined }));
    const url = URL.createObjectURL(new Blob([JSON.stringify(document, null, 2)], { type: "application/json" }));
    const link = window.document.createElement("a");
    link.href = url;
    link.download = `${detail.id}.openmaus.package.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importPackage(file: File) {
    try {
      const next = savedFromPackage(JSON.parse(await file.text()));
      if (!next) throw new Error("empty");
      setMine(saveTemplate(next));
      setError("");
    } catch {
      setError(t("gallery.importFailed"));
    }
  }

  async function useSaved(item: SavedTemplate) {
    setBusy(true);
    setError("");
    try {
      const bot = await createOne({
        id: item.id, version: /^\d+\.\d+\.\d+$/.test(item.version) ? item.version : "1.0.0", title: item.title, name: item.name, description: item.description,
        instructions: item.instructions, domain: "personal-lifestyle", category: "saved", risk: "low", outputs: [], workflow: "",
        tools: item.toolNames.map((tool) => ({ name: tool, install: "", versionNotes: "" })),
      }, [...bots]);
      if (bot) { dispatch({ type: "select", id: bot.id }); onCreated?.(bot); close(); }
    } catch (cause) {
      setError(t("gallery.error", { error: cause instanceof Error ? cause.message : String(cause) }));
    } finally {
      setBusy(false);
    }
  }

  const picks = entries ? staffPicks(entries) : [];
  const updated = catalogChanged(seen, pin);

  return <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-3 sm:p-5">
    <div role="dialog" aria-modal="true" aria-label={t("gallery.title")} data-template-gallery="" className="flex h-[min(820px,94dvh)] w-full max-w-[980px] flex-col overflow-hidden rounded-2xl border border-hairline/50 bg-panel shadow-2xl">
      <header className="flex shrink-0 items-center gap-3 border-b border-hairline/40 px-5 py-4">
        {view !== "home" && <button type="button" aria-label={t("gallery.back")} className="flex size-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-ink/[0.06] hover:text-ink" onClick={() => setView("home")}><ArrowLeft size={18} /></button>}
        <h2 className="min-w-0 flex-1 text-[17px] font-semibold tracking-[-0.01em] text-ink">{t("gallery.title")}</h2>
        <button type="button" aria-label={t("gallery.close")} className="flex size-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-ink/[0.06] hover:text-ink" onClick={close}><X size={18} /></button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {entries === null && !error && <p role="status" className="flex items-center gap-2 text-[13px] text-ink-secondary"><Loader2 size={16} className="animate-spin" />{t("gallery.loading")}</p>}
        {view === "home" && entries && <Home
          entries={entries}
          query={query} setQuery={(value) => { setQuery(value); setShown(value.trim() ? 12 : 8); }}
          domain={domain} category={category} risk={risk} domains={domains} categories={categories}
          onDomain={(value) => { setDomain(value); setCategory(""); setShown(12); }}
          onCategory={(value) => { setCategory(value); setShown(12); }}
          onRisk={(value) => { setRisk(value); setShown(12); }}
          browsing={browsing} visible={visible} more={!narrowed && results.length > shown} onMore={() => setShown((count) => count + 12)}
          goal={goal} onGoal={(value) => { setGoal(value); setShown(12); }}
          noAccount={noAccount} offline={offline} freeOnly={freeOnly}
          onNoAccount={(value) => { setNoAccount(value); setShown(12); }} onOffline={(value) => { setOffline(value); setShown(12); }} onFree={(value) => { setFreeOnly(value); setShown(12); }}
          picks={picks} fresh={fresh} updated={updated} mine={mine} onUseSaved={(item) => void useSaved(item)} onRemoveSaved={(id) => setMine(removeSavedTemplate(id))}
          packs={packs} cases={cases} onOpen={(id) => void loadGalleryDetail(id).then(openDetail).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : t("gallery.detailMissing")))}
          onPack={(slug) => { setPackSlug(slug); setView("pack"); }}
          onMcp={() => setView("mcp")} onGuides={() => setView("guides")} onSources={() => { setView("sources"); if (!sources) void loadSourceUrls().then(setSources).catch(() => setSources([])); }}
        />}
        {view === "detail" && detail && <Detail
          detail={detail} domains={domains} servers={servers} adapters={adapters} seen={seen}
          name={name} setName={setName} description={description} setDescription={setDescription}
          instructions={instructions} setInstructions={setInstructions} tools={tools} setTools={setTools}
          tone={tone} setTone={setTone} language={language} setLanguage={setLanguage}
          includeGuide={includeGuide} setIncludeGuide={setIncludeGuide} guideId={guideId} setGuideId={setGuideId}
          exportKind={exportKind} setExportKind={setExportKind}
          copied={copied} onCopy={() => { void copyText(exportPreview(exportKind, detail, tools)).then((result) => setCopied(result === "copied")); }}
          onServer={(id) => { setServerId(id); setView("mcp"); }}
          onConnect={() => { dispatch({ type: "togglePlugins", open: true, surface: "apps" }); close(); }}
          busy={busy} saved={saved} onUse={() => void useTemplate()} onTry={(prompt) => void tryPrompt(prompt)}
          onSave={remember} onDuplicate={() => { setName(t("gallery.copyName", { name })); setSaved(false); }}
          onExport={downloadPackage} onImport={(file) => void importPackage(file)}
        />}
        {view === "mcp" && <McpList servers={server ? [server] : servers} query={query} onQuery={setQuery} selected={server} onSelect={setServerId} onClear={() => setServerId("")} />}
        {view === "pack" && pack && <PackView pack={pack} entries={entries ?? []} busy={busy} onOpen={(id) => void loadGalleryDetail(id).then(openDetail)} onCreate={() => void usePack()} />}
        {view === "guides" && <Guides adapters={adapters} />}
        {view === "sources" && <Sources urls={sources} />}
        {error && <p role="alert" className="mt-3 text-[13px] text-danger">{error}</p>}
      </div>
    </div>
  </div>;
}

function Home(props: {
  entries: GalleryIndexEntry[];
  query: string; setQuery: (value: string) => void;
  domain: string; category: string; risk: GalleryRisk | ""; domains: GalleryDomain[]; categories: GalleryDomain["categories"];
  onDomain: (value: string) => void; onCategory: (value: string) => void; onRisk: (value: GalleryRisk | "") => void;
  browsing: boolean; visible: GalleryIndexEntry[]; more: boolean; onMore: () => void;
  goal: GalleryGoal | ""; onGoal: (goal: GalleryGoal | "") => void;
  noAccount: boolean; offline: boolean; freeOnly: boolean;
  onNoAccount: (value: boolean) => void; onOffline: (value: boolean) => void; onFree: (value: boolean) => void;
  picks: GalleryIndexEntry[]; fresh: ReadonlySet<string>; updated: boolean; mine: SavedTemplate[];
  onUseSaved: (item: SavedTemplate) => void; onRemoveSaved: (id: string) => void;
  packs: GalleryPack[]; cases: GalleryUseCase[];
  onOpen: (id: string) => void; onPack: (slug: string) => void; onMcp: () => void; onGuides: () => void; onSources: () => void;
}) {
  return <div className="space-y-6">
    <label className="block text-[13px] text-ink-secondary">{t("gallery.search")}
      <span className="relative mt-1.5 block">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-tertiary" />
        <input autoFocus className={cn(inputCls, "pl-9")} value={props.query} placeholder={t("gallery.searchPlaceholder")} onChange={(event) => props.setQuery(event.target.value)} />
      </span>
    </label>
    <GoalBar goal={props.goal} onGoal={props.onGoal} />
    <div className="flex flex-wrap gap-2" role="group" aria-label={t("gallery.filters")}>
      <Filter label={t("gallery.allDomains")} value={props.domain} onChange={props.onDomain} options={props.domains.map((item) => [item.slug, item.title])} />
      <Filter label={t("gallery.allCategories")} value={props.category} onChange={props.onCategory} options={props.categories.map((item) => [item.slug, item.title])} />
      <Filter label={t("gallery.allRisks")} value={props.risk} onChange={(value) => props.onRisk(value as GalleryRisk | "")} options={RISKS.map((item) => [item, t(RISK_KEY[item])])} />
    </div>
    <TraitFilters noAccount={props.noAccount} offline={props.offline} freeOnly={props.freeOnly} onNoAccount={props.onNoAccount} onOffline={props.onOffline} onFree={props.onFree} />
    {props.updated && <p role="status" className="text-[13px] text-ink-secondary">{t("gallery.freshNote")}</p>}
    <section>
      <h3 className="text-[13px] font-medium text-ink-secondary">{props.browsing ? t("gallery.suggested") : t("gallery.results", { count: props.visible.length })}</h3>
      {props.visible.length === 0 ? <p className="mt-2 text-[13px] text-ink-tertiary">{t("gallery.noMatches")}</p> : <WindowedCards items={props.visible} render={(item) => {
        const entry = item as GalleryIndexEntry;
        return <TemplateCard entry={entry} domain={domainTitle(props.domains, entry.domain)} fresh={props.fresh.has(entry.id)} onOpen={() => props.onOpen(entry.id)} />;
      }} />}
      {props.more && <button type="button" className="mt-2 text-[13px] text-accent-text hover:underline" onClick={props.onMore}>{t("gallery.showMore")}</button>}
    </section>
    {props.browsing && <>
      {props.picks.length > 0 && <section>
        <h3 className="text-[13px] font-medium text-ink-secondary">{t("gallery.featured")}</h3>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">{props.picks.map((entry) => <li key={entry.id}><TemplateCard entry={entry} domain={domainTitle(props.domains, entry.domain)} fresh={props.fresh.has(entry.id)} onOpen={() => props.onOpen(entry.id)} /></li>)}</ul>
      </section>}
      <section>
        <h3 className="text-[13px] font-medium text-ink-secondary">{t("gallery.mine")}</h3>
        {props.mine.length === 0 ? <p className="mt-2 text-[13px] text-ink-tertiary">{t("gallery.mineEmpty")}</p> : <ul className="mt-2 space-y-1">{props.mine.map((item) => <li key={item.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-ink/[0.04]">
          <button type="button" className="min-w-0 text-left text-[13px] text-ink" onClick={() => props.onUseSaved(item)}>{item.name}</button>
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
          {props.domains.map((item) => <li key={item.slug}><button type="button" className="w-full rounded-xl border border-hairline/40 px-3 py-2 text-left hover:bg-ink/[0.04]" onClick={() => props.onDomain(item.slug)}>
            <span className="block text-[13px] text-ink">{item.title}</span>
            <span className="text-[12px] text-ink-tertiary">{t("gallery.domainCount", { count: props.entries.filter((entry) => entry.domain === item.slug).length })}</span>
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

function Filter({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: Array<[string, string]> }) {
  return <Select size="sm" className="w-auto" value={value} onChange={(event) => onChange(event.target.value)} aria-label={label}>
    <option value="">{label}</option>
    {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
  </Select>;
}

function TemplateCard({ entry, domain, fresh, onOpen }: { entry: GalleryIndexEntry; domain: string; fresh?: boolean; onOpen: () => void }) {
  return <button type="button" data-gallery-result={entry.id} className="flex h-full w-full gap-3 rounded-xl border border-hairline/40 bg-card p-3 text-left hover:bg-ink/[0.04]" onClick={onOpen}>
    <img src={entry.screenshot} alt="" className="h-16 w-24 shrink-0 rounded-lg bg-inset object-cover" />
    <span className="min-w-0">
      <span className="flex flex-wrap items-center gap-2">
        <span className="text-[14px] font-medium text-ink">{entry.title}</span>
        {fresh && <span className="text-[11px] text-ink-tertiary">{t("gallery.badgeUpdated")}</span>}
        <span className={cn("rounded-full border px-1.5 py-0.5 text-[11px]", riskClass(entry.risk))}>{t(RISK_KEY[entry.risk])}</span>
      </span>
      <span className="mt-1 block text-[12px] text-ink-tertiary">{domain}</span>
      <span className="mt-1 line-clamp-2 block text-[13px] text-ink-secondary">{entry.purpose}</span>
    </span>
  </button>;
}

function Detail(props: {
  detail: GalleryDetail; domains: GalleryDomain[]; servers: McpServerRecord[]; adapters: GalleryAdapter[]; seen: SeenCatalog | null;
  name: string; setName: (value: string) => void; description: string; setDescription: (value: string) => void;
  instructions: string; setInstructions: (value: string) => void; tools: GalleryTool[]; setTools: (value: GalleryTool[]) => void;
  tone: GalleryTone; setTone: (value: GalleryTone) => void; language: GalleryLanguage; setLanguage: (value: GalleryLanguage) => void;
  includeGuide: boolean; setIncludeGuide: (value: boolean) => void; guideId: string; setGuideId: (value: string) => void;
  exportKind: "generic" | "claude" | "cursor"; setExportKind: (value: "generic" | "claude" | "cursor") => void;
  copied: boolean; onCopy: () => void; onServer: (id: string) => void; onConnect: () => void;
  busy: boolean; saved: boolean; onUse: () => void; onTry: (prompt: string) => void;
  onSave: () => void; onDuplicate: () => void; onExport: () => void; onImport: (file: File) => void;
}) {
  const { detail } = props;
  const domain = props.domains.find((item) => item.slug === detail.domain);
  const category = domain?.categories.find((item) => item.slug === detail.category);
  const note = versionNote(detail, props.seen);
  const original = { name: detail.title, goal: detail.purpose, instructions: instructionsFor(detail), tools: detail.tools.map((tool) => tool.name) };
  return <div data-gallery-detail={detail.id} className="space-y-5">
    <div className="flex flex-wrap items-center gap-2">
      <h3 className="text-[20px] font-semibold tracking-[-0.01em] text-ink">{detail.title}</h3>
      <span className={cn("rounded-full border px-2 py-0.5 text-[12px]", riskClass(detail.risk))}>{t(RISK_KEY[detail.risk])}</span>
    </div>
    <p className="text-[13px] text-ink-tertiary">{domain?.title ?? detail.domain} · {category?.title ?? detail.category}</p>
    <p className="text-[12px] text-ink-tertiary">{t("gallery.changelog", { version: note.version, date: note.updated })}{note.previous ? ` ${t("gallery.changelogWas", { version: note.previous })}` : ""}</p>
    <img src={detail.screenshot} alt={detail.title} className="w-full rounded-xl border border-hairline/40 bg-inset" />
    {detail.video?.file && <video controls src={detail.video.file} className="w-full rounded-xl" />}
    {detail.video?.youtubeId && <div className="rounded-xl border border-hairline/40 bg-card px-3 py-3">
      <button type="button" className="text-[14px] font-medium text-accent-text hover:underline" onClick={() => void openExternalLink(`https://www.youtube.com/watch?v=${detail.video!.youtubeId}`)}>{t("gallery.video")}</button>
      <p className="mt-1 text-[12px] text-ink-tertiary">{t("gallery.videoNote")}</p>
    </div>}
    <ExampleList examples={detail.examples} onTry={props.onTry} />
    <Block title={t("gallery.purpose")} text={detail.purpose} />
    <Block title={t("gallery.when")} text={detail.whenToUse} />
    <SetupList detail={detail} domain={domain} servers={props.servers} tools={props.tools} setTools={props.setTools} onConnect={props.onConnect} onServer={props.onServer} />
    <Block title={t("gallery.workflow")} text={detail.workflow} />
    <Block title={t("gallery.security")} text={detail.security} />
    <TemplateEditor
      original={original}
      name={props.name} setName={props.setName} goal={props.description} setGoal={props.setDescription}
      instructions={props.instructions} setInstructions={props.setInstructions} tools={props.tools.map((tool) => tool.name)}
      tone={props.tone} setTone={props.setTone} language={props.language} setLanguage={props.setLanguage}
      busy={props.busy} onUse={props.onUse} onSave={props.onSave} saved={props.saved}
      onDuplicate={props.onDuplicate} onExport={props.onExport} onImport={props.onImport}
    />
    <label className="flex items-center gap-2 text-[13px] text-ink">
      <input type="checkbox" checked={props.includeGuide} onChange={(event) => props.setIncludeGuide(event.target.checked)} />
      {t("gallery.includeGuide")}
    </label>
    {props.includeGuide && <Select size="sm" className="w-auto" value={props.guideId} onChange={(event) => props.setGuideId(event.target.value)} aria-label={t("gallery.guides")}>
      {props.adapters.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
    </Select>}
    <div className="flex flex-wrap items-center gap-2">
      <label className="text-[13px] text-ink-secondary">{t("gallery.copyFor")}
        <Select size="sm" className="ml-2 w-auto" value={props.exportKind} onChange={(event) => props.setExportKind(event.target.value as "generic" | "claude" | "cursor")}>
          <option value="generic">Generic</option>
          <option value="claude">Claude</option>
          <option value="cursor">Cursor</option>
        </Select>
      </label>
      <button type="button" className="rounded-lg px-2 py-1 text-[13px] text-ink-secondary hover:bg-ink/[0.06]" onClick={props.onCopy}>{props.copied ? t("gallery.copied") : t("gallery.copyFor")}</button>
    </div>
  </div>;
}

function Block({ title, text }: { title: string; text: string }) {
  if (!text.trim()) return null;
  return <section>
    <h4 className="text-[15px] font-semibold text-ink">{title}</h4>
    <pre className="mt-1 whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-ink-secondary">{text}</pre>
  </section>;
}

function McpList({ servers, query, onQuery, selected, onSelect, onClear }: { servers: McpServerRecord[]; query: string; onQuery: (value: string) => void; selected?: McpServerRecord; onSelect: (id: string) => void; onClear: () => void }) {
  const shown = servers.filter((server) => !query.trim() || `${server.name} ${server.type} ${server.categories.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, selected ? 1 : 40);
  return <div>
    <h3 className="text-[17px] font-semibold text-ink">{t("gallery.mcp")}</h3>
    <p className="mt-1 text-[13px] text-ink-secondary">{t("gallery.mcpIntro")}</p>
    {!selected && <input className={cn(inputCls, "mt-3")} value={query} placeholder={t("gallery.toolSearch")} onChange={(event) => onQuery(event.target.value)} />}
    <ul className="mt-3 space-y-2">
      {shown.map((server) => <li key={server.id}>
        <button type="button" className="w-full rounded-xl border border-hairline/40 px-3 py-2 text-left hover:bg-ink/[0.04]" onClick={() => selected ? onClear() : onSelect(server.id)}>
          <span className="text-[14px] font-medium text-ink">{server.name}</span>
          <span className="mt-1 block text-[12px] text-ink-tertiary">{server.type} · {t("gallery.notConnected")}</span>
        </button>
        {selected?.id === server.id && <div className="mt-2 space-y-2 px-1 text-[13px] text-ink-secondary">
          <p>{server.riskNotes}</p>
          <p>{t("gallery.auth")}: {server.auth}</p>
          <p>{t("gallery.setup")}: {server.categories.join(", ")}</p>
          <button type="button" className="text-accent-text hover:underline" onClick={() => void openExternalLink(server.url)}>{t("gallery.openSource")}</button>
        </div>}
      </li>)}
    </ul>
  </div>;
}

function PackView({ pack, entries, busy, onOpen, onCreate }: { pack: GalleryPack; entries: GalleryIndexEntry[]; busy: boolean; onOpen: (id: string) => void; onCreate: () => void }) {
  return <div>
    <h3 className="text-[17px] font-semibold text-ink">{pack.title}</h3>
    <p className="mt-1 text-[13px] text-ink-secondary">{t("gallery.packCount", { count: pack.templateIds.length })} · {t("gallery.toolsNote")}</p>
    <ul className="mt-3 space-y-1">
      {pack.templateIds.map((id) => {
        const entry = entries.find((item) => item.id === id);
        return <li key={id} className="flex items-center gap-2"><KonniHead id={id} shape="round" size={28} /><button type="button" className="text-[14px] text-accent-text hover:underline" onClick={() => onOpen(id)}>{entry?.title ?? id}</button></li>;
      })}
    </ul>
    <button type="button" disabled={busy} className="mt-4 rounded-lg bg-accent px-4 py-2 text-[13px] font-medium text-white disabled:opacity-40" onClick={onCreate}>{busy ? t("gallery.creating") : t("gallery.packCreate")}</button>
  </div>;
}

function Guides({ adapters }: { adapters: GalleryAdapter[] }) {
  const [id, setId] = useState(adapters[0]?.id ?? "");
  const guide = adapters.find((item) => item.id === id);
  return <div>
    <h3 className="text-[17px] font-semibold text-ink">{t("gallery.guides")}</h3>
    <p className="mt-1 text-[13px] text-ink-secondary">{t("gallery.adaptersIntro")}</p>
    <div className="mt-3 flex flex-wrap gap-1.5">
      {adapters.map((item) => <button key={item.id} type="button" className={cn("rounded-full px-3 py-1 text-[12px]", item.id === id ? "bg-ink/[0.08] text-ink" : "bg-ink/[0.05] text-ink-secondary")} onClick={() => setId(item.id)}>{item.title}</button>)}
    </div>
    {guide && <pre className="mt-3 whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-ink-secondary">{guide.body}</pre>}
  </div>;
}

function Sources({ urls }: { urls: string[] | null }) {
  const [query, setQuery] = useState("");
  const shown = (urls ?? []).filter((url) => !query.trim() || url.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 40);
  return <div>
    <h3 className="text-[17px] font-semibold text-ink">{t("gallery.sources")}</h3>
    <p className="mt-1 text-[13px] text-ink-secondary">{t("gallery.sourcesIntro")}</p>
    <input className={cn(inputCls, "mt-3")} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("gallery.toolSearch")} />
    {urls === null ? <p className="mt-3 text-[13px] text-ink-secondary">{t("gallery.loading")}</p> : <ul className="mt-3 space-y-1">
      {shown.map((url) => <li key={url}><button type="button" className="break-all text-left text-[12px] text-accent-text hover:underline" onClick={() => void openExternalLink(url)}>{url}</button></li>)}
    </ul>}
  </div>;
}
