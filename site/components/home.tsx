"use client";

import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { boostedTemplateIds, rankMatches, taskMatch } from "@/lib/rank";
import { loadSearchIndex } from "@/lib/search-client";
import type { CatalogCounts, RankEntry } from "@/lib/types";
import { TRAILER } from "@/lib/trailer";
import { REPOS } from "@/lib/site";
import { Avatar, TeamFaces } from "./avatar";
import { Mascot } from "./mascot";
import { HeroSearch } from "./hero-search";
import { NotifyButton } from "./notify";
import { TemplateCard } from "./template-card";

export interface DemoHit {
  id: string;
  title: string;
  domain: string;
  category: string;
  why: string;
}

export function Hero({ counts }: { counts: CatalogCounts }) {
  const { t } = useI18n();
  const stats = [
    [counts.templates, t.hero.templates],
    [counts.domains, t.hero.domains],
    [counts.categories, t.hero.categories],
    [counts.mcp, t.hero.mcp],
  ] as const;
  return (
    <section className="shell grid items-center gap-10 py-14 lg:grid-cols-[1.15fr_0.85fr] lg:py-20">
      <div>
        <p className="kicker">{t.hero.kicker}</p>
        <h1 className="mt-4 text-[clamp(2.7rem,6.4vw,4.8rem)] font-semibold leading-[0.98] tracking-[-0.045em]">
          <span className="block">{t.hero.title}</span>
          <span className="mt-1 block text-accent">{t.hero.accent}</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{t.hero.sub}</p>
        <HeroSearch />
        <div className="mt-8 flex flex-wrap gap-3">
          <a className="btn btn-primary" href={`${REPOS.app}/releases`}>{t.product.download}</a>
          <Link className="btn" href="/gallery">{t.product.gallery}</Link>
          <NotifyButton />
        </div>
        <dl className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
          {stats.map(([value, label]) => (
            <div key={label}>
              <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
              <dd className="text-2xl font-semibold tracking-tight">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Mascot line={t.hero.accent} />
    </section>
  );
}

export function WhyTemplates() {
  const { t } = useI18n();
  return (
    <section id="templates" className="shell pb-8">
      <p className="kicker">{t.whyTemplates.kicker}</p>
      <h2 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight">{t.whyTemplates.title}</h2>
      <p className="mt-4 max-w-3xl text-lg text-muted">{t.whyTemplates.intro}</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {t.whyTemplates.items.map((item) => (
          <li key={item.title} className="rounded-2xl border border-line bg-card p-5">
            <h3 className="text-lg font-semibold">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ProviderMode() {
  const { t } = useI18n();
  return (
    <section id="provider" className="shell py-16">
      <p className="kicker">{t.provider.kicker}</p>
      <h2 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight">{t.provider.title}</h2>
      <p className="mt-4 max-w-3xl text-lg text-muted">{t.provider.intro}</p>
      <h3 className="mt-8 text-sm font-semibold uppercase tracking-wide text-muted">{t.provider.harnessLabel}</h3>
      <ul className="mt-3 flex flex-wrap gap-2">
        {t.provider.harnesses.map((name) => (
          <li key={name} className="rounded-full border border-line bg-card px-3 py-1.5 text-sm">{name}</li>
        ))}
      </ul>
      <p className="mt-8 text-sm font-semibold">{t.provider.cliLead}</p>
      <pre className="mt-2 overflow-x-auto rounded-2xl border border-line bg-[#10192c] px-4 py-3 text-sm text-[#e8eefc]"><code>{t.provider.cli}</code></pre>
      <p className="mt-3 max-w-3xl text-sm text-muted">{t.provider.note}</p>
    </section>
  );
}

export function Trailer() {
  const { t } = useI18n();
  return (
    <section id="trailer" className="shell py-8">
      <h2 className="text-3xl font-semibold tracking-tight">{t.trailer.title}</h2>
      <p className="mt-2 max-w-2xl text-muted">{t.trailer.body}</p>
      <video
        className="mt-6 w-full rounded-3xl border border-line bg-black"
        controls
        playsInline
        preload="metadata"
        poster={TRAILER.poster}
        aria-label={t.trailer.label}
      >
        <source src={TRAILER.src} type="video/mp4" />
      </video>
    </section>
  );
}

export function HowItWorks({
  initialQuery,
  initialHits,
  initialChip,
  domainTitle,
  categoryTitle,
}: {
  initialQuery: string;
  initialHits: DemoHit[];
  initialChip: boolean;
  domainTitle: Record<string, string>;
  categoryTitle: Record<string, string>;
}) {
  const { t } = useI18n();
  const [text, setText] = useState(initialQuery);
  const [hits, setHits] = useState(initialHits);
  const [chip, setChip] = useState(initialChip);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  async function show(next: string) {
    if (next.trim() === initialQuery.trim()) {
      setHits(initialHits);
      setChip(initialChip);
      setStatus("idle");
      return;
    }
    setStatus("loading");
    try {
      const bundle = await loadSearchIndex();
      const boosted = boostedTemplateIds(bundle.useCases, next);
      const ranked = rankMatches(bundle.templates, { text: next, boostedIds: boosted, limit: 3 });
      setHits(ranked.map((row) => ({
        id: row.entry.id,
        title: row.entry.title,
        domain: domainTitle[row.entry.domain] ?? row.entry.domain,
        category: categoryTitle[`${row.entry.domain}/${row.entry.category}`] ?? row.entry.category,
        why: row.why,
      })));
      setChip(taskMatch(bundle.templates, next, boosted) !== null);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section id="how" className="shell py-16">
      <p className="kicker">{t.how.kicker}</p>
      <h2 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight">{t.how.title}</h2>
      <p className="mt-4 max-w-3xl text-lg text-muted">{t.how.intro}</p>
      <ol className="mt-8 grid gap-4 md:grid-cols-5">
        {t.how.steps.map((step, index) => (
          <li key={step.title} className="rounded-2xl border border-line bg-card p-4">
            <span className="text-sm font-semibold text-accent">{index + 1}</span>
            <h3 className="mt-2 font-semibold leading-snug">{step.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
          </li>
        ))}
      </ol>
      <form
        className="mt-8 rounded-3xl border border-line bg-card p-5 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          void show(text);
        }}
      >
        <label htmlFor="task" className="font-semibold">{t.how.demoLabel}</label>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input id="task" className="field" value={text} onChange={(event) => setText(event.target.value)} />
          <button className="btn btn-primary shrink-0" type="submit">{t.how.demoButton}</button>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted">{t.how.demoNote}</p>
        <div aria-live="polite" className="mt-5">
          {status === "loading" && <p>{t.how.loading}</p>}
          {status === "error" && <p>{t.how.error}</p>}
          {chip && hits.length > 0 && <p className="mb-3 inline-flex rounded-full bg-chip px-3 py-1 text-sm font-semibold">{t.how.chip}</p>}
          {hits.length === 0 && status !== "loading" ? <p>{t.how.empty}</p> : (
            <ol className="grid gap-3 lg:grid-cols-3">
              {hits.map((hit, index) => (
                <li key={hit.id} className="rounded-2xl border border-line p-4">
                  <div className="flex items-start gap-3">
                    <Avatar id={hit.id} size={64} />
                    <div className="min-w-0">
                  <p className="text-xs font-semibold text-accent">{index + 1}</p>
                  <h3 className="mt-1 font-semibold">
                    <Link href={`/templates/${hit.id}`} className="hover:text-accent">{hit.title}</Link>
                  </h3>
                  <p className="mt-1 text-xs text-muted">{hit.domain} / {hit.category}</p>
                  <p className="mt-2 text-sm leading-relaxed"><span className="font-semibold">{t.how.why}. </span>{hit.why}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </form>
    </section>
  );
}

export function Features() {
  const { t } = useI18n();
  return (
    <section id="features" className="shell py-16">
      <p className="kicker">{t.features.kicker}</p>
      <h2 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight">{t.features.title}</h2>
      <p className="mt-4 max-w-3xl text-muted">{t.features.intro}</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {t.features.items.map((item) => (
          <li key={item.title} className="rounded-2xl border border-line bg-card p-5">
            <h3 className="text-lg font-semibold tracking-tight">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Picks({
  entries,
  domainTitle,
  categoryTitle,
  staffIds,
  latestIds,
}: {
  entries: RankEntry[];
  domainTitle: Record<string, string>;
  categoryTitle: Record<string, string>;
  staffIds: string[];
  latestIds: string[];
}) {
  const { t } = useI18n();
  const staff = new Set(staffIds);
  const latest = new Set(latestIds);
  return (
    <section className="shell py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker">{t.picks.kicker}</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight">{t.picks.title}</h2>
          <p className="mt-2 max-w-2xl text-muted">{t.picks.body}</p>
        </div>
        <Link href="/gallery" className="btn">{t.picks.browse}</Link>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {entries.map((entry) => (
          <TemplateCard
            key={entry.id}
            entry={entry}
            domainTitle={domainTitle[entry.domain] ?? entry.domain}
            categoryTitle={categoryTitle[`${entry.domain}/${entry.category}`] ?? entry.category}
            staff={staff.has(entry.id)}
            latest={latest.has(entry.id)}
          />
        ))}
      </div>
    </section>
  );
}

export function Comparison() {
  const { t } = useI18n();
  return (
    <section id="why" className="shell py-16">
      <p className="kicker">{t.why.kicker}</p>
      <h2 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight">{t.why.title}</h2>
      <p className="mt-4 max-w-3xl text-muted">{t.why.intro}</p>
      <div className="mt-8 overflow-x-auto rounded-3xl border border-line">
        <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
          <caption className="sr-only">{t.why.caption}</caption>
          <thead className="bg-chip">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">{t.why.columns.topic}</th>
              <th scope="col" className="px-4 py-3 font-semibold">{t.why.columns.konni}</th>
              <th scope="col" className="px-4 py-3 font-semibold">{t.why.columns.chat}</th>
              <th scope="col" className="px-4 py-3 font-semibold">{t.why.columns.diy}</th>
            </tr>
          </thead>
          <tbody>
            {t.why.rows.map((row) => (
              <tr key={row.topic} className="border-t border-line align-top">
                <th scope="row" className="px-4 py-4 font-semibold">{row.topic}</th>
                <td className="px-4 py-4 leading-relaxed">{row.konni}</td>
                <td className="px-4 py-4 leading-relaxed text-muted">{row.chat}</td>
                <td className="px-4 py-4 leading-relaxed text-muted">{row.diy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function Faq() {
  const { t } = useI18n();
  return (
    <section id="faq" className="shell py-16">
      <div className="flex items-end gap-4">
        <div>
          <p className="kicker">{t.faq.kicker}</p>
          <h2 className="mt-3 text-4xl font-semibold tracking-tight">{t.faq.title}</h2>
        </div>
        <img src="/brand/thinking__eyes_open__mouth_closed.webp" alt="" width={72} height={72} className="hidden size-16 sm:block" />
      </div>
      <div className="mt-8 divide-y divide-line rounded-3xl border border-line bg-card">
        {t.faq.items.map((item) => (
          <details key={item.q} className="group px-5 py-1">
            <summary className="cursor-pointer list-none py-4 font-semibold [&::-webkit-details-marker]:hidden">
              <span className="flex items-center justify-between gap-4">
                {item.q}
                <span aria-hidden="true" className="text-accent group-open:rotate-45">+</span>
              </span>
            </summary>
            <p className="pb-4 leading-relaxed text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function PackGrid({ packs }: { packs: { slug: string; templateIds: string[] }[] }) {
  const { t } = useI18n();
  return (
    <section className="shell py-8">
      <p className="kicker">{t.packs.kicker}</p>
      <h2 className="mt-3 text-3xl font-semibold tracking-tight">{t.packs.title}</h2>
      <p className="mt-2 max-w-2xl text-muted">{t.packs.intro}</p>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {packs.map((pack) => {
          const item = t.packs.items[pack.slug];
          return (
            <li key={pack.slug}>
              <Link href={`/packs/${pack.slug}`} className="block h-full rounded-2xl border border-line bg-card p-5 hover:border-accent">
                <TeamFaces ids={pack.templateIds} />
                <h3 className="mt-4 text-lg font-semibold">{item?.title ?? pack.slug}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item?.body}</p>
                <p className="mt-3 text-sm font-semibold text-accent">{t.packs.open}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ProductPillars() {
  const { t } = useI18n();
  const features = [
    { ...t.product.agent, href: `${REPOS.app}/releases`, label: t.product.download },
    { title: t.product.gallery, body: t.provider.intro, href: "#provider", label: t.provider.title },
    { ...t.product.gate, href: `${REPOS.app}/blob/feat/konnibot-unified-product/docs/aaf-gate.md`, label: t.product.gate.title },
  ];
  return (
    <div className="shell grid gap-4 py-8 md:grid-cols-3">
      {features.map(({ title, body, href, label }) => (
        <section key={title} className="rounded-2xl border border-line bg-card p-6">
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">{body}</p>
          <a className="mt-4 inline-block text-sm font-semibold text-accent hover:underline" href={href}>{label}</a>
        </section>
      ))}
    </div>
  );
}

export function Pricing() {
  const { t } = useI18n();
  return (
    <section id="pricing" className="shell scroll-mt-20 py-16">
      <h2 className="text-4xl font-semibold tracking-tight">{t.product.pricing}</h2>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {t.product.editions.map(({ name, features }, index) => (
          <section key={name} className="rounded-2xl border border-line bg-card p-6">
            <h3 className="text-xl font-semibold">{name}</h3>
            <ul className="mt-4 list-disc space-y-2 ps-5 text-sm text-muted">
              {features.map((feature) => <li key={feature}>{feature}</li>)}
            </ul>
            {index === 0
              ? <a className="btn btn-primary mt-6" href={`${REPOS.app}/releases`}>{t.product.download}</a>
              : <p className="mt-6 text-sm font-semibold text-muted">{t.product.soon}</p>}
          </section>
        ))}
      </div>
    </section>
  );
}
