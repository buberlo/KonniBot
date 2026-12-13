import { useState } from "react";
import { t } from "@/lib/i18n";
import type { LocaleKey } from "@/locales";
import { cn } from "@/lib/cn";
import { dismissGalleryStart, galleryStartDismissed } from "@/lib/gallery-library";
import { loadGalleryDetail, loadGalleryIndex } from "@/lib/template-gallery-client";
import { GALLERY_GOALS, rankTemplates, type GalleryGoal } from "../../../shared/template-gallery-rank.ts";
import { instructionsFor } from "../../../shared/template-gallery-package.ts";
import { createGalleryBot, galleryDraft } from "@/lib/template-gallery-create";
import { announceNewBot } from "@/lib/new-bot";
import { useShowThreads } from "@/lib/thread-preferences";
import type { Bot } from "@/state/store";
import { sameItems, useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { KonniHead } from "../KonniHead";

const GOAL_KEY: Record<GalleryGoal, LocaleKey> = {
  work: "gallery.goal.work", money: "gallery.goal.money", studying: "gallery.goal.studying",
  creating: "gallery.goal.creating", coding: "gallery.goal.coding", personal: "gallery.goal.personal",
};

/** First empty chat: pick up to three kinds of help and make one bot for each. */
export function GalleryStart() {
  const dispatch = useStoreDispatch();
  const bots = useStoreSelector((state) => state.bots, sameItems);
  const showThreads = useShowThreads();
  const [picked, setPicked] = useState<GalleryGoal[]>([]);
  const [gone, setGone] = useState(() => galleryStartDismissed());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (gone || bots.filter((bot) => !bot.hidden).length > 1) return null;
  const toggle = (goal: GalleryGoal) => {
    setPicked((current) => current.includes(goal) ? current.filter((item) => item !== goal) : current.length >= 3 ? current : [...current, goal]);
  };
  const start = async () => {
    if (!picked.length || busy) return;
    setBusy(true);
    setError("");
    try {
      const entries = await loadGalleryIndex();
      const names: Bot[] = [...bots];
      let last: Bot | null = null;
      for (const goal of picked) {
        const entry = rankTemplates(entries, { goal, limit: 1 })[0];
        if (!entry) continue;
        const detail = await loadGalleryDetail(entry.id);
        const created = await createGalleryBot(galleryDraft(detail, { name: detail.title, description: detail.purpose, instructions: instructionsFor(detail), tools: detail.tools }), names);
        announceNewBot(dispatch, created.bot, created.warnings, { showThreads, source: "preset", paused: created.paused });
        names.push(created.bot);
        last = created.bot;
      }
      dismissGalleryStart();
      setGone(true);
      if (last) dispatch({ type: "select", id: last.id });
    } catch (cause) {
      setError(t("gallery.error", { error: cause instanceof Error ? cause.message : String(cause) }));
    } finally {
      setBusy(false);
    }
  };
  return <section data-gallery-start="" className="mt-6">
    <h2 className="text-[15px] font-semibold text-ink">{t("gallery.startTitle")}</h2>
    <p className="mt-1 text-[13px] text-ink-secondary">{t("gallery.startBody")}</p>
    <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={t("gallery.goals")}>
      {GALLERY_GOALS.map((goal) => <button key={goal} type="button" aria-pressed={picked.includes(goal)} data-gallery-goal={goal} className={cn("inline-flex items-center gap-2 rounded-full px-2 py-1 text-[13px]", picked.includes(goal) ? "bg-ink/[0.08] text-ink" : "bg-ink/[0.05] text-ink-secondary hover:bg-ink/[0.08]")} onClick={() => toggle(goal)}><KonniHead id={goal} shape="round" size={28} />{t(GOAL_KEY[goal])}</button>)}
    </div>
    <p className="mt-2 text-[12px] text-ink-tertiary">{t("gallery.startLimit")}</p>
    {error && <p role="alert" className="mt-2 text-[13px] text-danger">{error}</p>}
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" className="ui-button ui-button-primary" disabled={busy || picked.length === 0} onClick={() => void start()}>{busy ? t("gallery.creating") : t("gallery.startGo")}</button>
      <button type="button" className="ui-button" onClick={() => { dismissGalleryStart(); setGone(true); }}>{t("gallery.startSkip")}</button>
    </div>
  </section>;
}
