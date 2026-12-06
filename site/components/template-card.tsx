"use client";

import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { useI18n } from "@/lib/i18n";
import { clipText, formatDay } from "@/lib/site";
import type { RankEntry } from "@/lib/types";

export function TemplateCard({
  entry,
  domainTitle,
  categoryTitle,
  latest = false,
  staff = false,
}: {
  entry: RankEntry;
  domainTitle: string;
  categoryTitle: string;
  latest?: boolean;
  staff?: boolean;
}) {
  const { t, locale } = useI18n();
  const risk = entry.risk === "high" ? t.gallery.riskHigh : entry.risk === "medium" ? t.gallery.riskMedium : t.gallery.riskLow;
  const tone = entry.risk === "high" ? "bg-bad-bg text-bad" : entry.risk === "medium" ? "bg-warn-bg text-warn" : "bg-good-bg text-good";

  return (
    <article className="card-cv group relative flex h-full flex-col rounded-2xl border border-line bg-card p-5 transition-colors hover:border-accent">
      {entry.screenshot && (
        <img src={entry.screenshot} alt="" width={960} height={540} className="mb-4 aspect-video w-full rounded-xl bg-[#241c18] object-cover" />
      )}
      <div className="mb-3 flex items-start justify-between gap-3">
        <Avatar id={entry.id} size={72} />
        <div className="flex flex-wrap justify-end gap-2">
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{risk}</span>
        {staff && <span className="rounded-full bg-chip px-2.5 py-1 text-xs font-semibold">{t.picks.staff}</span>}
        {latest && <span className="rounded-full bg-chip px-2.5 py-1 text-xs font-semibold">{t.picks.latest}</span>}
        </div>
      </div>
      <p className="text-xs font-medium text-muted">{domainTitle} / {categoryTitle}</p>
      <h3 className="mt-1 text-lg font-semibold leading-snug tracking-tight">
        <Link href={`/templates/${entry.id}`} className="rounded after:absolute after:inset-0 group-hover:text-accent">
          {entry.title}
        </Link>
      </h3>
      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{clipText(entry.purpose, 180)}</p>
      <p className="mt-auto pt-4 text-xs text-muted">{formatDay(entry.updated, locale)}</p>
    </article>
  );
}
