import type { Metadata } from "next";
import { McpBrowser } from "@/components/mcp-browser";
import { Markdown } from "@/components/markdown";
import { getCatalog } from "@/lib/catalog";
import { copy } from "@/lib/copy";

export const metadata: Metadata = {
  title: "MCP servers",
  description: "Directory of the 173 MCP servers in the KonniBot template catalog. Nothing is connected from this page.",
  alternates: { canonical: "/mcp" },
};

export default function McpPage() {
  const catalog = getCatalog();
  const t = copy.en;
  return (
    <div className="shell py-12">
      <McpBrowser servers={catalog.servers} />
      <section className="mt-16">
        <h2 className="text-3xl font-semibold tracking-tight">{t.mcp.adapters}</h2>
        <p className="mt-3 max-w-3xl text-muted">{t.mcp.adaptersIntro}</p>
        <div className="mt-6 grid gap-4">
          {catalog.adapters.map((adapter) => (
            <article key={adapter.id} className="rounded-2xl border border-line bg-card p-5">
              <h3 className="text-xl font-semibold">{adapter.title}</h3>
              <Markdown>{adapter.body}</Markdown>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
