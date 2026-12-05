import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";
import { loadGalleryIndex, loadGalleryUseCases } from "@/lib/template-gallery-client";
import { boostedTemplateIds, rankTemplates } from "../../../shared/template-gallery-rank.ts";
import { inputCls } from "../bot-settings/field";

/** A sentence about the job, and the closest templates, inside New bot. */
export function TemplateTaskSuggest({ onOpen }: { onOpen: (query: string, id?: string) => void }) {
  const [query, setQuery] = useState("");
  const [titles, setTitles] = useState<Array<{ id: string; title: string }>>([]);
  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) return;
    let live = true;
    void Promise.all([loadGalleryIndex(), loadGalleryUseCases()]).then(([entries, cases]) => {
      if (!live) return;
      setTitles(rankTemplates(entries, { text, boostedIds: boostedTemplateIds(cases, text), limit: 3 }).map((entry) => ({ id: entry.id, title: entry.title })));
    }).catch(() => { if (live) setTitles([]); });
    return () => { live = false; };
  }, [query]);
  return <div>
    <label className="block text-[13px] text-ink-secondary">{t("newBot.taskSuggest")}
      <input className={`${inputCls} mt-1.5`} value={query} placeholder={t("newBot.taskPlaceholder")} onChange={(event) => setQuery(event.target.value)} />
    </label>
    {titles.length > 0 && <ul className="mt-2 space-y-1">
      {titles.map((item) => <li key={item.id}>
        <button type="button" className="w-full rounded-lg px-2 py-1.5 text-left text-[13px] text-ink hover:bg-ink/[0.06]" onClick={() => onOpen(query, item.id)}>{item.title}</button>
      </li>)}
    </ul>}
    <button type="button" className="mt-2 text-[13px] text-accent-text hover:underline" onClick={() => onOpen(query)}>{t("newBot.browseGallery")}</button>
  </div>;
}
