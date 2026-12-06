"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import type { RankEntry } from "@/lib/types";
import { TeamFaces } from "./avatar";
import { TemplateCard } from "./template-card";

export function PackDetail({
  slug,
  entries,
  domainTitle,
  categoryTitle,
  latestIds,
}: {
  slug: string;
  entries: RankEntry[];
  domainTitle: Record<string, string>;
  categoryTitle: Record<string, string>;
  latestIds: string[];
}) {
  const { t } = useI18n();
  const item = t.packs.items[slug];
  const latest = new Set(latestIds);
  return (
    <>
      <p className="mt-4"><Link href="/packs" className="text-sm font-semibold text-accent hover:underline">{t.packs.back}</Link></p>
      <p className="kicker mt-6">{t.packs.kicker}</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">{item?.title ?? slug}</h1>
      <div className="mt-5"><TeamFaces ids={entries.map((entry) => entry.id)} size={72} /></div>
      <p className="mt-4 max-w-2xl text-lg text-muted">{item?.body}</p>
      <p className="mt-3 max-w-2xl text-sm text-muted">{t.packs.intro}</p>
      <h2 className="mt-10 text-2xl font-semibold">{t.packs.team}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {entries.map((entry) => (
          <TemplateCard
            key={entry.id}
            entry={entry}
            domainTitle={domainTitle[entry.domain] ?? entry.domain}
            categoryTitle={categoryTitle[`${entry.domain}/${entry.category}`] ?? entry.category}
            latest={latest.has(entry.id)}
          />
        ))}
      </div>
    </>
  );
}
