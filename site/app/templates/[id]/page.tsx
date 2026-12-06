import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { NotifyButton } from "@/components/notify";
import { Markdown } from "@/components/markdown";
import { TemplateCard } from "@/components/template-card";
import { getCatalog, getTemplate, relatedTemplates } from "@/lib/catalog";
import { copy, fill } from "@/lib/copy";
import { exampleCards } from "@/lib/examples";
import { needsSetup } from "@/lib/rank";
import { gateLabel, scoreDetail } from "@/lib/score-detail";
import { workflowSteps } from "@/lib/steps";
import { agentLabel, clipText, formatDay, templateSourceUrl } from "@/lib/site";

export function generateStaticParams() {
  return getCatalog().entries.map((entry) => ({ id: entry.id }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const detail = getTemplate(id);
  if (!detail) return {};
  const description = clipText(detail.purpose, 180);
  return {
    title: detail.title,
    description,
    alternates: { canonical: `/templates/${id}` },
    openGraph: { title: detail.title, description },
  };
}

export default async function TemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = getTemplate(id);
  if (!detail) notFound();
  const catalog = getCatalog();
  const t = copy.en;
  const domain = catalog.domainTitle[detail.domain] ?? detail.domain;
  const category = catalog.categoryTitle[`${detail.domain}/${detail.category}`] ?? detail.category;
  const score = scoreDetail(detail);
  const failed = score.gates.filter((gate) => !gate.passed);
  const examples = exampleCards(detail.examples);
  const servers = detail.recommendedMcpIds.flatMap((serverId) => {
    const server = catalog.servers.find((item) => item.id === serverId);
    return server ? [server] : [];
  });
  const packs = catalog.packs.filter((pack) => pack.templateIds.includes(detail.id));
  const related = relatedTemplates(detail);
  const preview = catalog.entries.find((entry) => entry.id === detail.id)?.screenshot;
  const steps = workflowSteps(detail.workflow);
  const setup = needsSetup(detail);
  const latest = catalog.latestIds.includes(detail.id);

  return (
    <article className="shell py-12">
      <p><Link href="/gallery" className="text-sm font-semibold text-accent hover:underline">{t.detail.back}</Link></p>
      <p className="mt-6 text-sm text-muted">
        <Link href={`/domains/${detail.domain}`} className="hover:text-accent">{domain}</Link>
        {" / "}
        <Link href={`/gallery?domain=${detail.domain}&category=${detail.category}`} className="hover:text-accent">{category}</Link>
      </p>
      <div className="mt-3 flex items-end gap-4">
        <Avatar id={detail.id} size={96} />
        <h1 className="text-4xl font-semibold tracking-tight">{detail.title}</h1>
      </div>
      <p className="mt-3 text-sm text-muted">{fill(t.detail.version, { version: detail.version, date: formatDay(detail.updated, "en") })}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${detail.risk === "high" ? "bg-bad-bg text-bad" : detail.risk === "medium" ? "bg-warn-bg text-warn" : "bg-good-bg text-good"}`}>
          {detail.risk === "high" ? t.gallery.riskHigh : detail.risk === "medium" ? t.gallery.riskMedium : t.gallery.riskLow}
        </span>
        {latest && <span className="rounded-full bg-chip px-2.5 py-1 text-xs font-semibold">{t.picks.latest}</span>}
        {detail.targets.slice(0, 4).map((target) => (
          <span key={target} className="rounded-full bg-chip px-2.5 py-1 text-xs">{agentLabel(target)}</span>
        ))}
      </div>
      {detail.risk === "high" && <p className="mt-4 max-w-3xl rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad" role="note">{t.detail.high}</p>}
      <p className="mt-6 max-w-3xl text-sm text-muted">{t.detail.create}</p>
      <div className="mt-3"><NotifyButton /></div>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">{t.detail.runs}</h2>
        <div className="mt-4 grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          {preview && (
            <figure>
              <img src={preview} alt={`${detail.title} ${t.detail.preview}`} width={960} height={540} className="aspect-video w-full rounded-2xl border border-line bg-[#241c18] object-cover" />
            </figure>
          )}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">{t.detail.stepPlan}</h3>
            <ol className="mt-3 space-y-2">
              {steps.map((step, index) => (
                <li key={`${index}-${step.slice(0, 24)}`} className="flex gap-3 text-sm leading-snug">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-chip text-xs font-semibold text-accent">{index + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <h3 className="mt-6 text-sm font-semibold uppercase tracking-wide text-muted">{t.detail.tools}</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {detail.tools.map((tool) => <li key={tool.name} className="rounded-full bg-chip px-3 py-1 text-sm">{tool.name}</li>)}
            </ul>
            {servers.length > 0 && (
              <>
                <h3 className="mt-5 text-sm font-semibold uppercase tracking-wide text-muted">{t.detail.mcp}</h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {servers.map((server) => (
                    <li key={server.id}><a className="inline-flex rounded-full border border-line px-3 py-1 text-sm hover:border-accent" href={`/mcp#${server.id}`}>{server.name}</a></li>
                  ))}
                </ul>
              </>
            )}
            <p className="mt-5 rounded-2xl border border-line bg-card px-4 py-3 text-sm">
              <span className="font-semibold">{t.detail.setup}: </span>
              <span className={setup ? "text-warn" : "text-good"}>{setup ? t.detail.setupYes : t.detail.setupNo}</span>
              <span className="mt-1 block text-muted">{setup ? t.detail.setupYesNote : t.detail.setupNoNote}</span>
            </p>
            {packs.length > 0 && (
              <p className="mt-4 text-sm">
                <span className="font-semibold">{t.detail.packs}: </span>
                {packs.map((pack, index) => (
                  <span key={pack.slug}>{index > 0 && ", "}<Link className="font-semibold text-accent hover:underline" href={`/packs/${pack.slug}`}>{pack.title}</Link></span>
                ))}
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-2xl font-semibold">{t.detail.purpose}</h2>
        <Markdown>{detail.purpose}</Markdown>
      </section>
      <section className="mt-8 max-w-3xl">
        <h2 className="text-2xl font-semibold">{t.detail.when}</h2>
        <Markdown>{detail.whenToUse}</Markdown>
      </section>

      {examples.length > 0 && (
        <section className="mt-8">
          <h2 className="text-2xl font-semibold">{t.detail.examples}</h2>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {examples.map((example) => (
              <div key={example.title} className="rounded-2xl border border-line bg-card p-5">
                <h3 className="font-semibold">{example.title}</h3>
                <p className="mt-1 text-xs text-muted">{example.kind === "real-world" ? t.detail.kindReal : t.detail.kindSynthetic}</p>
                {example.prompt && (
                  <>
                    <h4 className="mt-4 text-sm font-semibold">{t.detail.prompt}</h4>
                    <pre className="mt-2 overflow-x-auto rounded-xl bg-[#10192c] p-4 text-sm leading-relaxed text-[#e8eefc]">{example.prompt}</pre>
                  </>
                )}
                {example.output && (
                  <>
                    <h4 className="mt-4 text-sm font-semibold">{t.detail.output}</h4>
                    <pre className="mt-2 overflow-x-auto rounded-xl bg-chip p-4 text-sm leading-relaxed">{example.output}</pre>
                  </>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">{t.detail.tools}</h2>
        <ul className="mt-4 grid gap-3">
          {detail.tools.map((tool) => (
            <li key={tool.name} className="rounded-2xl border border-line bg-card p-4">
              <h3 className="font-semibold">{tool.name}</h3>
              {tool.why && <p className="mt-2 text-sm leading-relaxed text-muted">{tool.why}</p>}
              {(tool.install || tool.versionNotes) && (
                <p className="mt-2 text-sm"><span className="font-semibold">{t.detail.access}. </span>{[tool.install, tool.versionNotes].filter(Boolean).join(" ")}</p>
              )}
            </li>
          ))}
        </ul>
        {servers.length > 0 && (
          <>
            <h3 className="mt-8 text-xl font-semibold">{t.detail.mcp}</h3>
            <p className="mt-2 text-sm text-muted">{t.detail.mcpNote}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {servers.map((server) => (
                <li key={server.id}>
                  <a className="inline-flex rounded-full border border-line bg-card px-3 py-2 text-sm hover:border-accent" href={server.url} rel="noreferrer">{server.name}</a>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-2xl font-semibold">{t.detail.workflow}</h2>
        <Markdown>{detail.workflow}</Markdown>
        <h2 className="mt-8 text-2xl font-semibold">{t.detail.done}</h2>
        <Markdown>{detail.definitionOfDone}</Markdown>
        <h2 className="mt-8 text-2xl font-semibold">{t.detail.security}</h2>
        <Markdown>{detail.security}</Markdown>
        <h2 className="mt-8 text-2xl font-semibold">{t.detail.pitfalls}</h2>
        <Markdown>{detail.pitfalls}</Markdown>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-2xl font-semibold">{t.detail.quality}</h2>
        <p className="mt-3">
          {score.level === "passes"
            ? fill(t.detail.qualityPass, { passed: score.passedGates, total: score.totalGates })
            : fill(t.detail.qualityPartial, { passed: score.passedGates, total: score.totalGates })}
        </p>
        {failed.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
            {failed.map((gate) => <li key={gateLabel(gate)}>{t.detail.failed}: {gateLabel(gate)}</li>)}
          </ul>
        )}
        <p className="mt-4 text-sm">
          <a className="font-semibold text-accent hover:underline" href={templateSourceUrl(catalog.pin.templates, detail.sourcePath)} rel="noreferrer">{t.detail.source}</a>
        </p>
      </section>

      {detail.systemPrompt && (
        <details className="mt-8 max-w-3xl rounded-2xl border border-line bg-card px-5 py-2">
          <summary className="cursor-pointer py-3 font-semibold">{t.detail.promptTitle}</summary>
          <pre className="mb-4 overflow-x-auto whitespace-pre-wrap text-sm leading-relaxed">{detail.systemPrompt}</pre>
        </details>
      )}

      {packs.length > 0 && (
        <section className="mt-10">
          <h2 className="text-2xl font-semibold">{t.detail.packs}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {packs.map((pack) => (
              <li key={pack.slug}><Link className="inline-flex rounded-full border border-line px-3 py-2 text-sm hover:border-accent" href={`/packs/${pack.slug}`}>{pack.title}</Link></li>
            ))}
          </ul>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-2xl font-semibold">{t.detail.related}</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {related.map((entry) => (
              <TemplateCard
                key={entry.id}
                entry={entry}
                domainTitle={domain}
                categoryTitle={catalog.categoryTitle[`${entry.domain}/${entry.category}`] ?? entry.category}
                latest={catalog.latestIds.includes(entry.id)}
              />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
