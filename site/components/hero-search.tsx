"use client";

import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { boostedTemplateIds, rankMatches, taskMatch } from "@/lib/rank";
import { loadSearchIndex, peekSearchIndex } from "@/lib/search-client";

interface Hit {
  id: string;
  title: string;
  where: string;
  why: string;
  screenshot?: string;
}

export function HeroSearch() {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [showChip, setShowChip] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "ready">("idle");

  async function rank(next: string) {
    setText(next);
    const query = next.trim();
    if (!query) {
      setHits([]);
      setStatus("idle");
      return;
    }
    if (!peekSearchIndex()) setStatus("loading");
    try {
      const bundle = await loadSearchIndex();
      const boosted = boostedTemplateIds(bundle.useCases, query);
      const ranked = rankMatches(bundle.templates, { text: query, boostedIds: boosted, limit: 4 });
      setShowChip(taskMatch(bundle.templates, query, boosted) !== null);
      setHits(ranked.map((row) => ({
        id: row.entry.id,
        title: row.entry.title,
        where: `${bundle.domainTitle[row.entry.domain] ?? row.entry.domain} / ${bundle.categoryTitle[`${row.entry.domain}/${row.entry.category}`] ?? row.entry.category}`,
        why: row.why,
        screenshot: row.entry.screenshot,
      })));
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }

  return (
    <form className="mt-8 max-w-xl" role="search" onSubmit={(event) => { event.preventDefault(); void rank(text); }}>
      <label htmlFor="hero-task" className="font-semibold">{t.hero.ask}</label>
      <input
        id="hero-task"
        className="field mt-2"
        type="search"
        placeholder={t.hero.askPlaceholder}
        value={text}
        onChange={(event) => { setText(event.target.value); void rank(event.target.value); }}
      />
      <ul className="mt-3 flex flex-wrap gap-2">
        {t.hero.chips.map((chip) => (
          <li key={chip}>
            <button type="button" className="rounded-full border border-line bg-card px-3 py-1.5 text-sm hover:border-accent" onClick={() => void rank(chip)}>
              {chip}
            </button>
          </li>
        ))}
      </ul>
      <div aria-live="polite" className="mt-4">
        {status === "loading" && <p className="text-sm text-muted">{t.hero.loading}</p>}
        {status === "error" && <p className="text-sm text-muted">{t.hero.error}</p>}
        {status === "ready" && hits.length === 0 && text.trim().length > 8 && <p className="text-sm text-muted">{t.hero.empty}</p>}
        {hits.length > 0 && (
          <>
            {showChip && <p className="mb-2 inline-flex rounded-full bg-chip px-3 py-1 text-sm font-semibold">{t.how.chip}</p>}
            <p className="text-sm font-semibold">{t.hero.match}</p>
            <ol className="mt-2 space-y-2">
              {hits.map((hit) => (
                <li key={hit.id}>
                  <Link href={`/templates/${hit.id}`} className="flex gap-3 rounded-2xl border border-line bg-card p-3 hover:border-accent">
                    {hit.screenshot && (
                      <img src={hit.screenshot} alt="" width={160} height={90} className="hidden h-16 w-28 shrink-0 rounded-lg bg-[#241c18] object-cover sm:block" />
                    )}
                    <span className="min-w-0">
                      <span className="block font-semibold">{hit.title}</span>
                      <span className="mt-0.5 block text-xs text-muted">{hit.where}</span>
                      <span className="mt-1 block text-sm leading-snug text-muted">{hit.why}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </form>
  );
}
