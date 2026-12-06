"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fill } from "@/lib/copy";
import { useI18n } from "@/lib/i18n";
import { foldGalleryText, GALLERY_GOALS, goalForDomain, rankMatches, templateTraits, type GalleryGoal } from "@/lib/rank";
import type { RankEntry } from "@/lib/types";
import { TemplateCard } from "./template-card";

const GOAL_LABEL: Record<"en" | "de", Record<GalleryGoal, string>> = {
  en: { work: "Work", money: "Money", studying: "Studying", creating: "Creating", coding: "Coding", personal: "Personal life" },
  de: { work: "Arbeit", money: "Geld", studying: "Lernen", creating: "Gestalten", coding: "Programmieren", personal: "Persönliches" },
};

export interface DomainLink {
  slug: string;
  title: string;
  count: number;
}

export function CatalogBrowser({
  entries,
  domains,
  domainTitle,
  categoryTitle,
  staffIds,
  latestIds,
  counts,
  mcpOptions,
  packs,
}: {
  entries: RankEntry[];
  domains: DomainLink[];
  domainTitle: Record<string, string>;
  categoryTitle: Record<string, string>;
  staffIds: string[];
  latestIds: string[];
  counts: { templates: number; domains: number; categories: number };
  mcpOptions: { id: string; name: string }[];
  packs: { slug: string; title: string }[];
}) {
  const { t, locale } = useI18n();
  const staff = useMemo(() => new Set(staffIds), [staffIds]);
  const latest = useMemo(() => new Set(latestIds), [latestIds]);
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState("");
  const [category, setCategory] = useState("");
  const [risk, setRisk] = useState("");
  const [goal, setGoal] = useState<GalleryGoal | "">("");
  const [noAccount, setNoAccount] = useState(false);
  const [offline, setOffline] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);
  const [staffOnly, setStaffOnly] = useState(false);
  const [latestOnly, setLatestOnly] = useState(false);
  const [noSetup, setNoSetup] = useState(false);
  const [mcp, setMcp] = useState("");
  const [pack, setPack] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQuery(params.get("q") ?? "");
    setDomain(params.get("domain") ?? "");
    setCategory(params.get("category") ?? "");
    setRisk(params.get("risk") ?? "");
    const nextGoal = params.get("goal");
    setGoal(GALLERY_GOALS.includes(nextGoal as GalleryGoal) ? nextGoal as GalleryGoal : "");
    setNoAccount(params.get("account") === "0");
    setOffline(params.get("offline") === "1");
    setFreeOnly(params.get("free") === "1");
    setStaffOnly(params.get("staff") === "1");
    setLatestOnly(params.get("latest") === "1");
    setNoSetup(params.get("setup") === "0");
    setMcp(params.get("mcp") ?? "");
    setPack(params.get("pack") ?? "");
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (domain) params.set("domain", domain);
    if (category) params.set("category", category);
    if (risk) params.set("risk", risk);
    if (goal) params.set("goal", goal);
    if (noAccount) params.set("account", "0");
    if (offline) params.set("offline", "1");
    if (freeOnly) params.set("free", "1");
    if (staffOnly) params.set("staff", "1");
    if (latestOnly) params.set("latest", "1");
    if (noSetup) params.set("setup", "0");
    if (mcp) params.set("mcp", mcp);
    if (pack) params.set("pack", pack);
    const next = params.toString();
    const current = window.location.search.replace(/^\?/, "");
    if (next !== current) {
      const url = `${window.location.pathname}${next ? `?${next}` : ""}`;
      window.history.replaceState(null, "", url);
    }
  }, [ready, query, domain, category, risk, goal, noAccount, offline, freeOnly, staffOnly, latestOnly, noSetup, mcp, pack]);

  const categories = useMemo(() => {
    const slugs = [...new Set(entries.filter((entry) => !domain || entry.domain === domain).map((entry) => entry.category))].sort();
    return slugs.map((slug) => ({ slug, title: categoryTitle[`${domain}/${slug}`] ?? slug }));
  }, [categoryTitle, domain, entries]);

  const visible = useMemo(() => {
    const words = foldGalleryText(query).split(" ").filter((word) => word.length > 1);
    const rankedIds = words.length
      ? new Set(rankMatches(entries, { text: query, limit: entries.length }).map((row) => row.entry.id))
      : null;
    return entries.filter((entry) => {
      if (rankedIds && !rankedIds.has(entry.id)) return false;
      if (domain && entry.domain !== domain) return false;
      if (category && entry.category !== category) return false;
      if (risk && entry.risk !== risk) return false;
      if (goal && goalForDomain(entry.domain) !== goal) return false;
      if (staffOnly && !staff.has(entry.id)) return false;
      if (latestOnly && !latest.has(entry.id)) return false;
      const traits = templateTraits(entry);
      if (noAccount && !traits.noAccount) return false;
      if (offline && !traits.offline) return false;
      if (freeOnly && !traits.free) return false;
      if (noSetup && entry.setupNeeded) return false;
      if (mcp && !(entry.mcpIds ?? []).includes(mcp)) return false;
      if (pack && !(entry.packSlugs ?? []).includes(pack)) return false;
      return true;
    });
  }, [category, domain, entries, freeOnly, goal, latest, latestOnly, mcp, noAccount, noSetup, offline, pack, query, risk, staff, staffOnly]);

  const ordered = useMemo(() => {
    if (!query.trim()) return visible;
    const order = new Map(rankMatches(entries, { text: query, limit: entries.length }).map((row, index) => [row.entry.id, index]));
    return [...visible].sort((a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999));
  }, [entries, query, visible]);

  function reset() {
    setQuery("");
    setDomain("");
    setCategory("");
    setRisk("");
    setGoal("");
    setNoAccount(false);
    setOffline(false);
    setFreeOnly(false);
    setStaffOnly(false);
    setLatestOnly(false);
    setNoSetup(false);
    setMcp("");
    setPack("");
  }

  return (
    <div className="shell py-12">
      <p className="kicker">{t.gallery.kicker}</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">{t.gallery.title}</h1>
      <p className="mt-3 max-w-3xl text-muted">{fill(t.gallery.intro, counts)}</p>
      <ul className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {domains.map((item) => (
          <li key={item.slug}>
            <Link href={`/domains/${item.slug}`} className="inline-flex whitespace-nowrap rounded-full border border-line bg-card px-3 py-2 text-sm hover:border-accent">
              {item.title} <span className="ml-2 text-muted">{item.count}</span>
            </Link>
          </li>
        ))}
      </ul>
      <form className="mt-6 rounded-3xl border border-line bg-card p-4 sm:p-5" role="search" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor="gallery-q" className="sr-only">{t.gallery.searchLabel}</label>
        <input id="gallery-q" className="field" type="search" placeholder={t.gallery.search} value={query} onChange={(event) => setQuery(event.target.value)} />
        <fieldset className="mt-4">
          <legend className="text-sm font-semibold">{t.gallery.filters}</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <select className="field" aria-label={t.gallery.domain} value={domain} onChange={(event) => { setDomain(event.target.value); setCategory(""); }}>
              <option value="">{t.gallery.domain}</option>
              {domains.map((item) => <option key={item.slug} value={item.slug}>{item.title}</option>)}
            </select>
            <select className="field" aria-label={t.gallery.category} value={category} disabled={!domain} onChange={(event) => setCategory(event.target.value)}>
              <option value="">{t.gallery.category}</option>
              {categories.map((item) => <option key={item.slug} value={item.slug}>{item.title}</option>)}
            </select>
            <select className="field" aria-label={t.gallery.risk} value={risk} onChange={(event) => setRisk(event.target.value)}>
              <option value="">{t.gallery.allRisks}</option>
              <option value="low">{t.gallery.riskLow}</option>
              <option value="medium">{t.gallery.riskMedium}</option>
              <option value="high">{t.gallery.riskHigh}</option>
            </select>
            <select className="field" aria-label={t.gallery.goals} value={goal} onChange={(event) => setGoal(event.target.value as GalleryGoal | "")}>
              <option value="">{t.gallery.goal}</option>
              {GALLERY_GOALS.map((item) => <option key={item} value={item}>{GOAL_LABEL[locale][item]}</option>)}
            </select>
            <select className="field" aria-label={t.gallery.mcpServer} value={mcp} onChange={(event) => setMcp(event.target.value)}>
              <option value="">{t.gallery.anyMcp}</option>
              {mcpOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <select className="field" aria-label={t.gallery.pack} value={pack} onChange={(event) => setPack(event.target.value)}>
              <option value="">{t.gallery.anyPack}</option>
              {packs.map((item) => <option key={item.slug} value={item.slug}>{t.packs.items[item.slug]?.title ?? item.title}</option>)}
            </select>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={noSetup} onChange={(event) => setNoSetup(event.target.checked)} />{t.gallery.noSetup}</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={noAccount} onChange={(event) => setNoAccount(event.target.checked)} />{t.gallery.noAccount}</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={offline} onChange={(event) => setOffline(event.target.checked)} />{t.gallery.offline}</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={freeOnly} onChange={(event) => setFreeOnly(event.target.checked)} />{t.gallery.free}</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={staffOnly} onChange={(event) => setStaffOnly(event.target.checked)} />{t.gallery.staff}</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={latestOnly} onChange={(event) => setLatestOnly(event.target.checked)} />{t.gallery.latest}</label>
            <button type="button" className="font-semibold text-accent" onClick={reset}>{t.gallery.reset}</button>
          </div>
        </fieldset>
      </form>
      <p className="mt-4 text-sm text-muted" aria-live="polite">{fill(t.gallery.count, { count: ordered.length })}</p>
      {ordered.length === 0 ? <p className="mt-6">{t.gallery.empty}</p> : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {ordered.map((entry) => (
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
      )}
    </div>
  );
}
