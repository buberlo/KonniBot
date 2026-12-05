"use client";

import { useMemo, useState } from "react";
import { fill } from "@/lib/copy";
import { useI18n } from "@/lib/i18n";
import { foldGalleryText } from "@/lib/rank";
import type { McpRecord } from "@/lib/types";

export function McpBrowser({ servers }: { servers: McpRecord[] }) {
  const { t, locale } = useI18n();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const types = useMemo(() => [...new Set(servers.map((server) => server.type).filter(Boolean))].sort(), [servers]);
  const visible = useMemo(() => {
    const words = foldGalleryText(query).split(" ").filter((word) => word.length > 1);
    return servers.filter((server) => {
      if (type && server.type !== type) return false;
      if (!words.length) return true;
      const blob = foldGalleryText([server.name, server.type, server.auth, server.riskNotes, server.categories.join(" ")].join(" "));
      return words.every((word) => blob.includes(word));
    });
  }, [query, servers, type]);

  return (
    <div>
      <p className="kicker">{t.mcp.kicker}</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">{t.mcp.title}</h1>
      <p className="mt-3 max-w-3xl text-muted">{fill(t.mcp.intro, { count: servers.length })}</p>
      <form className="mt-6 grid gap-3 sm:grid-cols-[1fr_16rem]" role="search" onSubmit={(event) => event.preventDefault()}>
        <div>
          <label htmlFor="mcp-q" className="sr-only">{t.mcp.searchLabel}</label>
          <input id="mcp-q" className="field" type="search" placeholder={t.mcp.search} value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <select className="field" aria-label={t.mcp.type} value={type} onChange={(event) => setType(event.target.value)}>
          <option value="">{t.mcp.allTypes}</option>
          {types.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </form>
      <p className="mt-4 text-sm text-muted" aria-live="polite">{fill(t.mcp.count, { count: visible.length })}</p>
      {visible.length === 0 ? <p className="mt-6">{t.mcp.empty}</p> : (
        <ul className="mt-4 grid gap-3">
          {visible.map((server) => (
            <li key={server.id} id={server.id} className="rounded-2xl border border-line bg-card p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold">{server.name}</h2>
                <a className="text-sm font-semibold text-accent hover:underline" href={server.url} rel="noreferrer">{t.mcp.open}</a>
              </div>
              <p className="mt-1 text-xs text-muted">{server.type}{server.categories.length ? ` · ${server.categories.slice(0, 3).join(", ")}` : ""}</p>
              {server.auth && <p className="mt-3 text-sm"><span className="font-semibold">{t.mcp.auth}. </span>{server.auth}</p>}
              {server.riskNotes && <p className="mt-2 text-sm leading-relaxed text-muted">{server.riskNotes}</p>}
              {typeof server.stars === "number" && <p className="mt-2 text-xs text-muted">{t.mcp.stars}: {server.stars.toLocaleString(locale === "de" ? "de" : "en")}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
