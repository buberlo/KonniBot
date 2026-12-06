import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";
import { loadGalleryIndex, loadGalleryUseCases } from "@/lib/template-gallery-client";
import { boostedTemplateIds, rankMatches } from "../../../shared/template-gallery-rank.ts";
import { KonniHead } from "../KonniHead";
import { inputCls } from "../bot-settings/field";

/** The job box: a plain sentence, then the three closest templates and why each one fits. */
export function IntentAsk({ onUse, onOpen, autoFocus = false, inputId = "gallery-ask", initialQuery = "" }: { onUse: (id: string) => void; onOpen: (id: string) => void; autoFocus?: boolean; inputId?: string; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [deferred, setDeferred] = useState(initialQuery);
  const [rows, setRows] = useState<Array<{ id: string; title: string; why: string }>>([]);
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setDeferred(query), 120);
    return () => window.clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    const text = deferred.trim();
    if (text.length < 2) return;
    let live = true;
    void Promise.all([loadGalleryIndex(), loadGalleryUseCases()]).then(([entries, cases]) => {
      if (!live) return;
      setFailed(false);
      setActive(0);
      setRows(rankMatches(entries, { text, boostedIds: boostedTemplateIds(cases, text), limit: 3 }).map((row) => ({ id: row.entry.id, title: row.entry.title, why: row.why })));
    }).catch(() => { if (live) { setFailed(true); setRows([]); } });
    return () => { live = false; };
  }, [deferred]);
  const shown = deferred.trim().length < 2 ? [] : rows;
  return <div data-gallery-ask="">
    <label className="block text-[17px] font-semibold tracking-[-0.01em] text-ink" htmlFor={inputId}>{t("gallery.ask")}
      <input id={inputId} autoFocus={autoFocus} role="combobox" aria-autocomplete="list" aria-expanded={shown.length > 0} aria-controls={`${inputId}-list`} aria-activedescendant={shown[active] ? `${inputId}-${shown[active].id}` : undefined} className={`${inputCls} mt-2`} value={query} placeholder={t("gallery.askPlaceholder")} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => {
        if (event.key === "ArrowDown" && shown.length) { event.preventDefault(); setActive((index) => Math.min(shown.length - 1, index + 1)); }
        if (event.key === "ArrowUp" && shown.length) { event.preventDefault(); setActive((index) => Math.max(0, index - 1)); }
        if (event.key === "Enter" && shown[active]) { event.preventDefault(); onUse(shown[active].id); }
      }} />
    </label>
    {failed && <p role="alert" className="mt-2 text-[13px] text-danger">{t("gallery.loadError")}</p>}
    {shown.length > 0 && <ul id={`${inputId}-list`} role="listbox" aria-label={t("gallery.ask")} className="mt-3 space-y-2">
      {shown.map((row, index) => <li key={row.id} id={`${inputId}-${row.id}`} role="option" aria-selected={index === active} data-gallery-match={row.id} className={`rounded-xl border px-3 py-3 ${index === active ? "border-ink/30 bg-card" : "border-hairline/40 bg-card"}`}>
        <div className="flex items-center gap-2"><KonniHead id={row.id} size={36} /><p className="text-[14px] font-medium text-ink">{row.title}</p></div>
        <p className="mt-1 text-[13px] text-ink-secondary"><span className="text-ink-tertiary">{t("gallery.why")}: </span>{row.why}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="ui-button ui-button-primary" data-gallery-use-now={row.id} onClick={() => onUse(row.id)}>{t("gallery.startWith")}</button>
          <button type="button" className="ui-button" onClick={() => onOpen(row.id)}>{t("gallery.browse")}</button>
        </div>
      </li>)}
    </ul>}
  </div>;
}
