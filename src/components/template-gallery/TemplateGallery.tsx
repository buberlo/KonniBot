import { useModalDialog } from "@/hooks/use-modal-dialog";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Loader2, X } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/cn";
import { copyText } from "@/lib/copy-text";
import { openExternalLink } from "@/lib/app-links";
import { useShowThreads } from "@/lib/thread-preferences";
import { announceNewBot } from "@/lib/new-bot";
import { createGalleryBot, galleryDraft } from "@/lib/template-gallery-create";
import { prefillDraft } from "@/lib/drafts";
import { loadFavoriteIds, loadLocalPacks, loadRecentIds, loadSavedTemplates, loadSeenCatalog, newSavedId, rememberTemplate, removeSavedTemplate, saveFavouritePack, saveTemplate, storeSeenCatalog, toggleFavorite, type SavedTemplate } from "@/lib/gallery-library";
import { readTemplateFile, readTemplateUrl } from "@/lib/template-import";
import {
  loadGalleryAdapters, loadGalleryDetail, loadGalleryDomains, loadGalleryIndex, loadGalleryManifest, loadGalleryPacks, loadGalleryUseCases, loadMcpCatalog, loadSourceUrls,
} from "@/lib/template-gallery-client";
import type { Bot } from "@/state/store";
import { sameItems, useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { Select } from "../Select";
import { boostedTemplateIds, rankTemplates, staffPicks, type GalleryGoal } from "../../../shared/template-gallery-rank.ts";
import { exportPreview, instructionsFor, templatePackage, type GalleryBotDraft } from "../../../shared/template-gallery-package.ts";
import type { GalleryLanguage, GalleryTone } from "../../../shared/template-gallery-edit.ts";
import { catalogChanged, exampleCards, freshTemplateIds, versionNote, type SeenCatalog } from "../../../shared/template-gallery-show.ts";
import { fallbackTemplate, packChecklist, suggestForYou, withExamplePrompt } from "../../../shared/template-gallery-plan.ts";
import type { GalleryAdapter, GalleryDetail, GalleryDomain, GalleryIndexEntry, GalleryPack, GalleryRisk, GalleryTool, GalleryUseCase, McpServerRecord } from "../../../shared/template-gallery.ts";
import { KonniHead } from "../KonniHead";
import { ExampleList, SetupList, TemplateEditor } from "./GalleryPanels";
import { GalleryHome } from "./GalleryHome";
import { PlanCard, riskClass, RISK_KEY, RunEstimate, SetupWizard } from "./GalleryPlan";
import { HarnessExport, harnessFromDetail } from "./HarnessExport";
import { Layer } from "../Layer";
import { inputCls } from "../bot-settings/field";
import { TemplateDesk } from "./TemplateDesk";
import { armSchedule, loadActivity, recordTemplateRun, recordTemplateSchedule, recordTemplateSignal } from "@/lib/template-activity-store";
import type { TemplateActivity, TemplateSchedule } from "../../../shared/template-activity.ts";

export function TemplateGallery(props: { onClose: () => void; initialQuery?: string; initialAsk?: string; initialId?: string; planFirst?: boolean; page?: boolean; exportOnly?: boolean; onCreated?: (bot: Bot) => void }) {
  if (props.page) return <GalleryBody {...props} />;
  return <Layer modal><GalleryBody {...props} /></Layer>;
}

function GalleryBody({ onClose, initialQuery = "", initialAsk = "", initialId, planFirst = false, page = false, exportOnly = false, onCreated }: { onClose: () => void; initialQuery?: string; initialAsk?: string; initialId?: string; planFirst?: boolean; page?: boolean; exportOnly?: boolean; onCreated?: (bot: Bot) => void }) {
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
  const [noSetup, setNoSetup] = useState(false);
  const [toolFilter, setToolFilter] = useState("");
  const [packFilter, setPackFilter] = useState("");
  const [tone, setTone] = useState<GalleryTone>("plain");
  const [language, setLanguage] = useState<GalleryLanguage>("follow");
  const [saved, setSaved] = useState(false);
  const [mine, setMine] = useState<SavedTemplate[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [seen, setSeen] = useState<SeenCatalog | null>(null);
  const [pin, setPin] = useState("");
  const [shown, setShown] = useState(8);
  const [catalogFailed, setCatalogFailed] = useState(false);
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const [entries, setEntries] = useState<GalleryIndexEntry[] | null>(null);
  const [domains, setDomains] = useState<GalleryDomain[]>([]);
  const [packs, setPacks] = useState<GalleryPack[]>([]);
  const [cases, setCases] = useState<GalleryUseCase[]>([]);
  const [adapters, setAdapters] = useState<GalleryAdapter[]>([]);
  const [servers, setServers] = useState<McpServerRecord[]>([]);
  const [sources, setSources] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const [view, setView] = useState<"home" | "detail" | "plan" | "wizard" | "mcp" | "pack" | "guides" | "sources">(initialId ? (planFirst ? "plan" : "detail") : "home");
  const [detail, setDetail] = useState<GalleryDetail | null>(null);
  const [serverId, setServerId] = useState("");
  const [packSlug, setPackSlug] = useState("");
  const [guideId, setGuideId] = useState("grokbot");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [prompt, setPrompt] = useState("");
  const [tools, setTools] = useState<GalleryTool[]>([]);
  const [includeGuide, setIncludeGuide] = useState(true);
  const [exportKind, setExportKind] = useState<"generic" | "claude" | "cursor">("generic");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [importStatus, setImportStatus] = useState("");
  const [exporting, setExporting] = useState<GalleryDetail[] | null>(null);
  const [activity, setActivity] = useState<TemplateActivity>(() => loadActivity());
  const [localPacks, setLocalPacks] = useState(() => loadLocalPacks());

  useEffect(() => {
    setMine(loadSavedTemplates());
    setRecentIds(loadRecentIds());
    setFavoriteIds(loadFavoriteIds());
    setSeen(loadSeenCatalog());
  }, []);

  useEffect(() => {
    let live = true;
    void loadGalleryIndex().then((next) => {
      if (live) { setEntries(next); setCatalogFailed(false); }
    }).catch(() => {
      if (live) { setEntries([]); setCatalogFailed(true); }
    });
    void loadGalleryDomains().then((next) => { if (live) setDomains(next); }).catch(() => {});
    void loadGalleryPacks().then((next) => { if (live) setPacks(next); }).catch(() => {});
    void loadGalleryUseCases().then((next) => { if (live) setCases(next); }).catch(() => {});
    void loadGalleryManifest().then((next) => { if (live) setPin(next.pin.templates); }).catch(() => {});
    return () => { live = false; };
  }, [catalogAttempt]);

  useEffect(() => {
    if (!catalogFailed) return;
    const retry = () => setCatalogAttempt((attempt) => attempt + 1);
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [catalogFailed]);

  useEffect(() => {
    if (view !== "detail" && view !== "plan" && view !== "pack" && view !== "guides" && view !== "mcp") return;
    let live = true;
    if (view !== "mcp") void loadGalleryAdapters().then((next) => { if (live) setAdapters(next); }).catch(() => {});
    if (view === "mcp" || view === "detail") void loadMcpCatalog().then((next) => { if (live) setServers(next); }).catch(() => {});
    return () => { live = false; };
  }, [view]);

  useEffect(() => {
    if (!initialId) return;
    let live = true;
    void loadGalleryDetail(initialId).then((next) => {
      if (!live) return;
      setDetail(next);
      setName(next.title);
      setDescription(next.purpose);
      setInstructions(instructionsFor(next));
      setPrompt(exampleCards(next.examples)[0]?.prompt ?? "");
      setTools(next.tools);
      setTone("plain");
      setLanguage("follow");
      setSaved(false);
      setIncludeGuide(true);
      setGuideId(next.targets.includes("grokbot") ? "grokbot" : "generic");
      setView(planFirst ? "plan" : "detail");
    }).catch((cause: unknown) => {
      if (live) setError(cause instanceof Error ? cause.message : t("gallery.detailMissing"));
    });
    return () => { live = false; };
  }, [initialId, planFirst]);

  function close() {
    if (entries && pin && !catalogFailed) storeSeenCatalog({ pin, versions: Object.fromEntries(entries.map((entry) => [entry.id, entry.version])) });
    onClose();
  }

  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousView = useRef(view);
  useModalDialog(dialogRef, close);
  useEffect(() => {
    if (previousView.current === view) return;
    previousView.current = view;
    setImportStatus("");
    headingRef.current?.focus();
  }, [view]);
  function showDetail(next: GalleryDetail, mode: "detail" | "plan") {
    setDetail(next);
    setName(next.title);
    setDescription(next.purpose);
    setInstructions(instructionsFor(next));
    setPrompt(exampleCards(next.examples)[0]?.prompt ?? "");
    setTools(next.tools);
    setTone("plain");
    setLanguage("follow");
    setSaved(false);
    setIncludeGuide(true);
    setGuideId(next.targets.includes("grokbot") ? "grokbot" : "generic");
    setView(mode);
    setError("");
  }

  const boosted = useMemo(() => boostedTemplateIds(cases, query), [cases, query]);
  const fresh = useMemo(() => entries ? freshTemplateIds(entries, seen) : new Set<string>(), [entries, seen]);
  const allPacks = useMemo(() => [...localPacks, ...packs], [localPacks, packs]);
  const packIds = useMemo(() => packFilter ? new Set(allPacks.find((item) => item.slug === packFilter)?.templateIds ?? []) : undefined, [allPacks, packFilter]);
  const narrowed = Boolean(query.trim() || domain || category || risk || goal || noAccount || offline || freeOnly || noSetup || toolFilter.trim() || packFilter);
  const results = useMemo(() => entries ? rankTemplates(entries, { text: query, domain, category, risk, goal, boostedIds: boosted, noAccount, offline, freeOnly, noSetup, tool: toolFilter, packIds, limit: narrowed ? 200 : shown + 1 }) : [], [entries, query, domain, category, risk, goal, boosted, noAccount, offline, freeOnly, noSetup, toolFilter, packIds, shown, narrowed]);
  const visible = narrowed ? results : results.slice(0, shown);
  const browsing = !narrowed;
  const categories = domains.find((item) => item.slug === domain)?.categories ?? [];
  const server = servers.find((item) => item.id === serverId);
  const pack = allPacks.find((item) => item.slug === packSlug);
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
      if (bot) {
        setRecentIds(rememberTemplate(detail.id));
        setActivity(recordTemplateRun({ templateId: detail.id, title: name, prompt: prompt.trim(), status: "ok", summary: name }));
        if (prompt.trim()) prefillDraft(`bot:${bot.id}:${bot.threadId}`, prompt.trim());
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

  async function usePack() {
    if (!pack || busy) return;
    setBusy(true);
    setError("");
    const names = [...bots];
    try {
      let last: Bot | null = null;
      const templates = await Promise.all(pack.templateIds.map(loadGalleryDetail));
      for (const full of templates) {
        const adapter = adapters.find((entry) => entry.id === "grokbot");
        last = await createOne(galleryDraft(full, { name: full.title, description: full.purpose, instructions: instructionsFor(full), tools: full.tools, guide: adapter }), names);
        setRecentIds(rememberTemplate(full.id));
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
        setRecentIds(rememberTemplate(detail.id));
        setActivity(recordTemplateRun({ templateId: detail.id, title: name, prompt, status: "ok", summary: name }));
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
    setMine(saveTemplate({ id: newSavedId(), sourceId: detail.id, version: detail.version, title: detail.title, name, description, instructions, toolNames: tools.map((tool) => tool.name), tone, language, ...(prompt.trim() ? { examplePrompt: prompt.trim() } : {}), savedAt: new Date().toISOString() }));
    setSaved(true);
  }

  function downloadPackage() {
    if (!detail) return;
    const document = templatePackage(galleryDraft(detail, { name, description, instructions: withExamplePrompt(instructions, prompt), tools, voice: { tone, language }, guide: includeGuide ? guide : undefined }));
    const url = URL.createObjectURL(new Blob([JSON.stringify(document, null, 2)], { type: "application/json" }));
    const link = window.document.createElement("a");
    link.href = url;
    link.download = `${detail.id}.konnibot.package.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importTemplate(source: File | string) {
    const fromUrl = typeof source === "string";
    setImportStatus("");
    setError("");
    try {
      const next = await (fromUrl ? readTemplateUrl(source) : readTemplateFile(source));
      setMine(saveTemplate(next));
      setImportStatus(t("gallery.importSucceeded", { name: next.name }));
    } catch {
      setError(t(fromUrl ? "gallery.importUrlFailed" : "gallery.importFailed"));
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
      if (bot) {
        setRecentIds(rememberTemplate(item.sourceId || item.id));
        if (item.examplePrompt) prefillDraft(`bot:${bot.id}:${bot.threadId}`, item.examplePrompt);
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

  const picks = entries ? staffPicks(entries) : [];
  const recommendedIds = new Set(picks.map((entry) => entry.id));
  const packedIds = new Set(packs.flatMap((item) => item.templateIds));
  const byId = new Map((entries ?? []).map((entry) => [entry.id, entry]));
  const recent = recentIds.flatMap((id) => { const entry = byId.get(id); return entry ? [entry] : []; });
  const favorites = favoriteIds.flatMap((id) => { const entry = byId.get(id); return entry ? [entry] : []; });
  const suggested = entries ? suggestForYou(entries, recentIds) : [];
  const fallback = detail && entries ? fallbackTemplate(entries, detail.id, detail.domain) : null;
  const run = () => { if (prompt.trim()) void tryPrompt(prompt); else void useTemplate(); };
  const updated = catalogChanged(seen, pin);

  return <div className={page ? "flex h-full min-h-0 flex-1 flex-col" : "fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-3 sm:p-5"}>
    <div ref={page ? undefined : dialogRef} tabIndex={page ? undefined : -1} role={page ? "region" : "dialog"} aria-modal={page ? undefined : true} aria-label={t("gallery.title")} data-template-gallery="" className={page ? "flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-app" : "flex h-[min(820px,94dvh)] w-full max-w-[980px] flex-col overflow-hidden rounded-2xl border border-hairline/50 bg-panel shadow-2xl"}>
      <header className="flex shrink-0 items-center gap-3 border-b border-hairline/40 px-5 py-4">
        {view !== "home" && <button type="button" aria-label={t("gallery.back")} className="flex size-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-ink/[0.06] hover:text-ink" onClick={() => setView(view === "wizard" ? "plan" : "home")}><ArrowLeft size={18} /></button>}
        <h2 ref={headingRef} tabIndex={-1} className="min-w-0 flex-1 text-[17px] font-semibold tracking-[-0.01em] text-ink">{t("gallery.title")}</h2>
        {!page && <button type="button" aria-label={t("gallery.close")} className="flex size-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-ink/[0.06] hover:text-ink" onClick={close}><X size={18} /></button>}
      </header>
      {catalogFailed && <div className="flex shrink-0 flex-wrap items-center gap-2 px-5 pt-3">
        <p role="status" className="text-[13px] text-ink-secondary">{t("gallery.offlineNote")}</p>
        <button type="button" className="ui-button" onClick={() => setCatalogAttempt((attempt) => attempt + 1)}>{t("liveConnection.retry")}</button>
      </div>}
      {error && <p role="alert" className="shrink-0 px-5 pt-3 text-[13px] text-danger">{error}</p>}
      {importStatus && !error && <p role="status" className="shrink-0 px-5 pt-3 text-[13px] text-ink">{importStatus}</p>}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {entries === null && !error && <p role="status" className="flex items-center gap-2 text-[13px] text-ink-secondary"><Loader2 size={16} className="animate-spin" />{t("gallery.loading")}</p>}
        {view === "home" && entries && <GalleryHome
          entries={entries}
          query={query} setQuery={(value) => { setQuery(value); setShown(value.trim() ? 12 : 8); }}
          domain={domain} category={category} risk={risk} domains={domains} categories={categories}
          onDomain={(value) => { setDomain(value); setCategory(""); setShown(12); }}
          onCategory={(value) => { setCategory(value); setShown(12); }}
          onRisk={(value) => { setRisk(value); setShown(12); }}
          tool={toolFilter} onTool={(value) => { setToolFilter(value); setShown(12); }}
          pack={packFilter} onPackFilter={(value) => { setPackFilter(value); setShown(12); }}
          browsing={browsing} visible={visible} more={!narrowed && results.length > shown} onMore={() => setShown((count) => count + 12)}
          goal={goal} onGoal={(value) => { setGoal(value); setShown(12); }}
          noAccount={noAccount} offline={offline} freeOnly={freeOnly} noSetup={noSetup}
          onNoAccount={(value) => { setNoAccount(value); setShown(12); }} onOffline={(value) => { setOffline(value); setShown(12); }} onFree={(value) => { setFreeOnly(value); setShown(12); }} onNoSetup={(value) => { setNoSetup(value); setShown(12); }}
          onClear={() => { setQuery(""); setDomain(""); setCategory(""); setRisk(""); setGoal(""); setNoAccount(false); setOffline(false); setFreeOnly(false); setNoSetup(false); setToolFilter(""); setPackFilter(""); setShown(8); }}
          narrowed={narrowed}
          picks={picks} fresh={fresh} updated={updated}
          recommendedIds={recommendedIds} packedIds={packedIds} favoriteIds={new Set(favoriteIds)} onFavorite={(id) => setFavoriteIds(toggleFavorite(id))}
          recent={recent} favorites={favorites} suggested={suggested}
          mine={mine} onUseSaved={(item) => void useSaved(item)} onRemoveSaved={(id) => setMine(removeSavedTemplate(id))}
          packs={allPacks} cases={cases}
          onOpen={(id) => void loadGalleryDetail(id).then((next) => showDetail(next, "detail")).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : t("gallery.detailMissing")))}
          onStart={(id) => void loadGalleryDetail(id).then((next) => showDetail(next, "plan")).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : t("gallery.detailMissing")))}
          onPack={(slug) => { setPackSlug(slug); setView("pack"); }}
          ask={initialAsk}
          onImportFile={(file) => void importTemplate(file)}
          onImportUrl={(url) => void importTemplate(url)}
          onPackFavourites={() => {
            const next = saveFavouritePack(favorites.map((entry) => entry.id));
            setLocalPacks(next);
            if (next[0]) { setPackSlug(next[0].slug); setView("pack"); }
          }}
          canPack={favorites.length >= 2}
          onMcp={() => setView("mcp")} onGuides={() => setView("guides")} onSources={() => { setView("sources"); if (!sources) void loadSourceUrls().then(setSources).catch(() => setSources([])); }}
        />}
        {view === "detail" && detail && <Detail
          detail={detail} domains={domains} servers={servers} adapters={adapters} seen={seen}
          name={name} setName={setName} description={description} setDescription={setDescription}
          instructions={instructions} setInstructions={setInstructions} prompt={prompt} setPrompt={setPrompt} tools={tools} setTools={setTools}
          tone={tone} setTone={setTone} language={language} setLanguage={setLanguage}
          includeGuide={includeGuide} setIncludeGuide={setIncludeGuide} guideId={guideId} setGuideId={setGuideId}
          exportKind={exportKind} setExportKind={setExportKind}
          copied={copied} onCopy={() => { void copyText(exportPreview(exportKind, detail, tools)).then((result) => setCopied(result === "copied")); }}
          onServer={(id) => { setServerId(id); setView("mcp"); }}
          onConnect={() => { dispatch({ type: "togglePlugins", open: true, surface: "apps" }); close(); }}
          busy={busy} saved={saved} onUse={() => void useTemplate()} onTry={(prompt) => void tryPrompt(prompt)}
          onSave={remember} onDuplicate={() => { setName(t("gallery.copyName", { name })); setSaved(false); }}
          onExport={downloadPackage} onImport={(file) => void importTemplate(file)}
          onHarness={() => setExporting([detail])}
          activity={activity}
          onSignal={(worksWell) => setActivity(recordTemplateSignal(detail.id, worksWell))}
          onSchedule={(schedule) => setActivity(recordTemplateSchedule(schedule, detail.id))}
          onRerun={(text) => { setPrompt(text); void tryPrompt(text); }}
          onArm={() => { setActivity(armSchedule(detail.id)); if (prompt.trim()) void tryPrompt(prompt); else void useTemplate(); }}
        />}
        {view === "plan" && detail && <PlanCard
          id={detail.id} title={name || detail.title} purpose={description || detail.purpose} risk={detail.risk} security={detail.security} workflow={detail.workflow}
          tools={tools.map((tool) => ({ name: tool.name, why: tool.why, access: tool.versionNotes, ...(tool.catalogId ? { catalogId: tool.catalogId } : {}) }))}
          prompt={prompt} setPrompt={setPrompt} busy={busy} exportOnly={exportOnly} onRun={run} onNeedsSetup={() => setView("wizard")} onEdit={() => setView("detail")}
          onConnect={() => { if (page) { setError(t("provider.connectElsewhere")); return; } dispatch({ type: "togglePlugins", open: true, surface: "apps" }); close(); }}
          onExport={() => setExporting([detail])}
        />}
        {view === "wizard" && detail && <SetupWizard
          id={detail.id}
          tools={tools.map((tool) => ({ name: tool.name, why: tool.why, access: tool.versionNotes }))}
          fallback={fallback ? { id: fallback.id, title: fallback.title } : null}
          busy={busy} onConnect={() => { dispatch({ type: "togglePlugins", open: true, surface: "apps" }); close(); }}
          onFallback={() => { if (fallback) void loadGalleryDetail(fallback.id).then((next) => showDetail(next, "plan")).catch(() => setError(t("gallery.detailMissing"))); }}
          onRun={run}
        />}
        {view === "mcp" && <McpList servers={server ? [server] : servers} query={query} onQuery={setQuery} selected={server} onSelect={setServerId} onClear={() => setServerId("")} />}
        {view === "pack" && pack && <PackView pack={pack} entries={entries ?? []} busy={busy} exportOnly={exportOnly} onOpen={(id) => void loadGalleryDetail(id).then((next) => showDetail(next, "detail")).catch(() => setError(t("gallery.detailMissing")))} onCreate={() => void usePack()} onExport={() => { void Promise.all(pack.templateIds.map((id) => loadGalleryDetail(id))).then(setExporting).catch(() => setError(t("gallery.detailMissing"))); }} />}
        {view === "guides" && <Guides adapters={adapters} />}
        {view === "sources" && <Sources urls={sources} />}
        {exporting && <HarnessExport templates={exporting.map(harnessFromDetail)} onClose={() => setExporting(null)} />}
      </div>
    </div>
  </div>;
}

function Detail(props: {
  detail: GalleryDetail; domains: GalleryDomain[]; servers: McpServerRecord[]; adapters: GalleryAdapter[]; seen: SeenCatalog | null;
  name: string; setName: (value: string) => void; description: string; setDescription: (value: string) => void;
  instructions: string; setInstructions: (value: string) => void; prompt: string; setPrompt: (value: string) => void; tools: GalleryTool[]; setTools: (value: GalleryTool[]) => void;
  tone: GalleryTone; setTone: (value: GalleryTone) => void; language: GalleryLanguage; setLanguage: (value: GalleryLanguage) => void;
  includeGuide: boolean; setIncludeGuide: (value: boolean) => void; guideId: string; setGuideId: (value: string) => void;
  exportKind: "generic" | "claude" | "cursor"; setExportKind: (value: "generic" | "claude" | "cursor") => void;
  copied: boolean; onCopy: () => void; onServer: (id: string) => void; onConnect: () => void;
  busy: boolean; saved: boolean; onUse: () => void; onTry: (prompt: string) => void;
  onSave: () => void; onDuplicate: () => void; onExport: () => void; onImport: (file: File) => void;
  onHarness: () => void;
  activity: TemplateActivity;
  onSignal: (worksWell: boolean | null) => void;
  onSchedule: (schedule: TemplateSchedule | null) => void;
  onRerun: (prompt: string) => void;
  onArm: () => void;
}) {
  const { detail } = props;
  const domain = props.domains.find((item) => item.slug === detail.domain);
  const category = domain?.categories.find((item) => item.slug === detail.category);
  const note = versionNote(detail, props.seen);
  const original = { name: detail.title, goal: detail.purpose, instructions: instructionsFor(detail), tools: detail.tools.map((tool) => tool.name) };
  return <div data-gallery-detail={detail.id} className="space-y-5">
    <div className="flex flex-wrap items-center gap-3">
      <KonniHead id={detail.id} size={48} label={detail.title} />
      <h3 className="text-[20px] font-semibold tracking-[-0.01em] text-ink">{detail.title}</h3>
      <button type="button" className="ui-button" onClick={props.onHarness}>{t("provider.export")}</button>
      <span className={cn("rounded-full border px-2 py-0.5 text-[12px]", riskClass(detail.risk))}>{t(RISK_KEY[detail.risk])}</span>
    </div>
    <p className="text-[13px] text-ink-tertiary">{domain?.title ?? detail.domain} · {category?.title ?? detail.category}</p>
    <p className="text-[12px] text-ink-tertiary">{t("gallery.changelog", { version: note.version, date: note.updated })}{note.previous ? ` ${t("gallery.changelogWas", { version: note.previous })}` : ""}</p>
    <RunEstimate risk={detail.risk} toolCount={props.tools.length} workflow={detail.workflow} />
    <Block title={t("gallery.purpose")} text={detail.purpose} />
    <ExampleList examples={detail.examples} onTry={props.onTry} />
    <SetupList detail={detail} domain={domain} servers={props.servers} tools={props.tools} setTools={props.setTools} onConnect={props.onConnect} onServer={props.onServer} />
    <TemplateDesk detail={detail} activity={props.activity} onSignal={props.onSignal} onSchedule={props.onSchedule} onRerun={props.onRerun} onArm={props.onArm} />
    <img loading="lazy" src={detail.screenshot} alt={detail.title} className="w-full rounded-xl border border-hairline/40 bg-inset" />
    {detail.video?.file && <video controls preload="none" src={detail.video.file} className="w-full rounded-xl" />}
    {detail.video?.youtubeId && <div className="rounded-xl border border-hairline/40 bg-card px-3 py-3">
      <button type="button" className="text-[14px] font-medium text-accent-text hover:underline" onClick={() => void openExternalLink(`https://www.youtube.com/watch?v=${detail.video!.youtubeId}`)}>{t("gallery.video")}</button>
      <p className="mt-1 text-[12px] text-ink-tertiary">{t("gallery.videoNote")}</p>
    </div>}
    <Block title={t("gallery.when")} text={detail.whenToUse} />
    <Block title={t("gallery.workflow")} text={detail.workflow} />
    <Block title={t("gallery.security")} text={detail.security} />
    <TemplateEditor
      original={original}
      name={props.name} setName={props.setName} goal={props.description} setGoal={props.setDescription}
      instructions={props.instructions} setInstructions={props.setInstructions} examplePrompt={props.prompt} setExamplePrompt={props.setPrompt} tools={props.tools.map((tool) => tool.name)}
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
        <Select size="sm" className="ml-2 w-auto" value={props.exportKind} aria-label={t("gallery.copyFor")} onChange={(event) => props.setExportKind(event.target.value as "generic" | "claude" | "cursor")}>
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
    {!selected && <input className={cn(inputCls, "mt-3")} value={query} aria-label={t("gallery.toolSearch")} placeholder={t("gallery.toolSearch")} onChange={(event) => onQuery(event.target.value)} />}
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

function PackView({ pack, entries, busy, exportOnly, onOpen, onCreate, onExport }: { pack: GalleryPack; entries: GalleryIndexEntry[]; busy: boolean; exportOnly?: boolean; onOpen: (id: string) => void; onCreate: () => void; onExport: () => void }) {
  const members = pack.templateIds.flatMap((id) => { const entry = entries.find((item) => item.id === id); return entry ? [entry] : []; });
  const tools = packChecklist(members);
  return <div data-gallery-pack={pack.slug}>
    <h3 className="text-[17px] font-semibold text-ink">{pack.title}</h3>
    <p className="mt-1 text-[13px] text-ink-secondary">{t("gallery.packCount", { count: pack.templateIds.length })} · {t("gallery.toolsNote")}</p>
    <ul className="mt-3 space-y-1">
      {pack.templateIds.map((id) => {
        const entry = entries.find((item) => item.id === id);
        return <li key={id} className="flex items-center gap-2"><KonniHead id={id} shape="round" size={28} /><button type="button" className="text-[14px] text-accent-text hover:underline" onClick={() => onOpen(id)}>{entry?.title ?? id}</button></li>;
      })}
    </ul>
    <h4 className="mt-4 text-[15px] font-semibold text-ink">{t("gallery.packTools")}</h4>
    <ul data-gallery-pack-tools="" className="mt-2 space-y-1">
      {tools.map((tool) => <li key={tool.name} className="flex items-center justify-between gap-2 text-[13px] text-ink"><span>{tool.name}</span><span className="text-[12px] text-ink-tertiary">{tool.needsSetup ? t("gallery.planNeedsSetup") : t("gallery.badgeReady")}</span></li>)}
    </ul>
    <div className="mt-4 flex flex-wrap gap-2">
      <button type="button" className={exportOnly ? "ui-button ui-button-primary" : "ui-button"} onClick={onExport}>{t("provider.export")}</button>
      <button type="button" disabled={busy} className={exportOnly ? "ui-button" : "ui-button ui-button-primary"} onClick={onCreate}>{busy ? t("gallery.creating") : t("gallery.packInstall")}</button>
    </div>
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
