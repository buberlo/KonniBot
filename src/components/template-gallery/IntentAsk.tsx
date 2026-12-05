import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";
import { loadGalleryIndex, loadGalleryUseCases } from "@/lib/template-gallery-client";
import { boostedTemplateIds, rankMatches } from "../../../shared/template-gallery-rank.ts";
import { inputCls } from "../bot-settings/field";

/** The job box: a plain sentence, then the three closest templates and why each one fits. */
export function IntentAsk({ onUse, onOpen, autoFocus = false }: { onUse: (id: string) => void; onOpen: (id: string) => void; autoFocus?: boolean }) {
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<Array<{ id: string; title: string; why: string }>>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) return;
    let live = true;
    void Promise.all([loadGalleryIndex(), loadGalleryUseCases()]).then(([entries, cases]) => {
      if (!live) return;
      setFailed(false);
      setRows(rankMatches(entries, { text, boostedIds: boostedTemplateIds(cases, text), limit: 3 }).map((row) => ({ id: row.entry.id, title: row.entry.title, why: row.why })));
    }).catch(() => { if (live) { setFailed(true); setRows([]); } });
    return () => { live = false; };
  }, [query]);
  const shown = query.trim().length < 2 ? [] : rows;
  return <div data-gallery-ask="">
    <label className="block text-[17px] font-semibold tracking-[-0.01em] text-ink" htmlFor="gallery-ask">{t("gallery.ask")}
      <input id="gallery-ask" autoFocus={autoFocus} className={`${inputCls} mt-2`} value={query} placeholder={t("gallery.askPlaceholder")} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && shown[0]) { event.preventDefault(); onUse(shown[0].id); } }} />
    </label>
    {failed && <p role="alert" className="mt-2 text-[13px] text-danger">{t("gallery.loadError")}</p>}
    {shown.length > 0 && <ul className="mt-3 space-y-2">
      {shown.map((row) => <li key={row.id} data-gallery-match={row.id} className="rounded-xl border border-hairline/40 bg-card px-3 py-3">
        <p className="text-[14px] font-medium text-ink">{row.title}</p>
        <p className="mt-1 text-[13px] text-ink-secondary"><span className="text-ink-tertiary">{t("gallery.why")}: </span>{row.why}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="ui-button ui-button-primary" data-gallery-use-now={row.id} onClick={() => onUse(row.id)}>{t("gallery.useNow")}</button>
          <button type="button" className="ui-button" onClick={() => onOpen(row.id)}>{t("gallery.browse")}</button>
        </div>
      </li>)}
    </ul>}
  </div>;
}
