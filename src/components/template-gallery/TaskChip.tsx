import { useEffect, useState, type ComponentType } from "react";
import { X } from "lucide-react";
import { t } from "@/lib/i18n";
import { chipDismissed, dismissChip } from "@/lib/gallery-library";
import { loadGalleryIndex, loadGalleryUseCases } from "@/lib/template-gallery-client";
import { boostedTemplateIds, taskMatch } from "../../../shared/template-gallery-rank.ts";
import type { Bot } from "@/state/store";

/** A quiet line when the latest message is a job a template already covers. */
export function GalleryTaskChip({ bot, text, busy }: { bot: Bot; text: string; busy: boolean }) {
  const [match, setMatch] = useState<{ id: string; title: string; why: string } | null>(null);
  const [hidden, setHidden] = useState(false);
  const [Plan, setPlan] = useState<ComponentType<{ onClose: () => void; initialId?: string; planFirst?: boolean }> | null>(null);
  const key = `${bot.id}:${text.trim()}`;
  useEffect(() => {
    if (busy || text.trim().length < 12 || chipDismissed(key)) return;
    let live = true;
    void Promise.all([loadGalleryIndex(), loadGalleryUseCases()]).then(([entries, cases]) => {
      if (!live) return;
      const found = taskMatch(entries, text, boostedTemplateIds(cases, text));
      setMatch(found ? { id: found.entry.id, title: found.entry.title, why: found.why } : null);
    }).catch(() => { if (live) setMatch(null); });
    return () => { live = false; };
  }, [busy, text, key]);
  if (busy || hidden || !match || chipDismissed(key)) return null;
  return <div role="status" data-gallery-chip={match.id} className="pointer-events-auto mx-auto mb-2 flex w-full max-w-[640px] items-start gap-2 rounded-xl border border-hairline/40 bg-panel px-3 py-2 text-left">
    <div className="min-w-0 flex-1">
      <p className="text-[13px] text-ink">{t("gallery.chip")}: {match.title}</p>
      <p className="mt-0.5 text-[12px] text-ink-tertiary">{match.why}</p>
      <button type="button" className="mt-1 text-[13px] text-accent-text hover:underline" onClick={() => { void import("./TemplateGallery").then((mod) => setPlan(() => mod.TemplateGallery)); }}>{t("gallery.startWith")}</button>
    </div>
    <button type="button" aria-label={t("gallery.chipDismiss")} className="rounded p-1 text-ink-tertiary hover:bg-ink/[0.06] hover:text-ink" onClick={() => { dismissChip(key); setHidden(true); }}><X size={14} /></button>
    {Plan && <Plan initialId={match.id} planFirst onClose={() => setPlan(null)} />}
  </div>;
}
