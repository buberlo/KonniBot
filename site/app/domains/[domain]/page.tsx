import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TemplateCard } from "@/components/template-card";
import { getCatalog } from "@/lib/catalog";
import { copy, fill } from "@/lib/copy";
import { Markdown } from "@/components/markdown";

export function generateStaticParams() {
  return getCatalog().domains.map((domain) => ({ domain: domain.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ domain: string }> }): Promise<Metadata> {
  const { domain: slug } = await params;
  const domain = getCatalog().domains.find((item) => item.slug === slug);
  if (!domain) return {};
  return {
    title: domain.title,
    description: domain.overview.slice(0, 180),
    alternates: { canonical: `/domains/${slug}` },
  };
}

export default async function DomainPage({ params }: { params: Promise<{ domain: string }> }) {
  const { domain: slug } = await params;
  const catalog = getCatalog();
  const domain = catalog.domains.find((item) => item.slug === slug);
  if (!domain) notFound();
  const entries = catalog.entries.filter((entry) => entry.domain === slug);
  const t = copy.en;
  return (
    <div className="shell py-12">
      <p><Link href="/gallery" className="text-sm font-semibold text-accent hover:underline">{t.domainPage.back}</Link></p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight">{domain.title}</h1>
      <p className="mt-2 text-sm text-muted">{fill(t.domainPage.templates, { count: entries.length })}</p>
      <div className="mt-4 max-w-3xl"><Markdown>{domain.overview}</Markdown></div>
      <ul className="mt-6 flex flex-wrap gap-2">
        {domain.categories.map((category) => (
          <li key={category.slug}>
            <Link className="inline-flex rounded-full border border-line bg-card px-3 py-2 text-sm hover:border-accent" href={`/gallery?domain=${domain.slug}&category=${category.slug}`}>
              {category.title}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {entries.map((entry) => (
          <TemplateCard
            key={entry.id}
            entry={entry}
            domainTitle={domain.title}
            categoryTitle={catalog.categoryTitle[`${entry.domain}/${entry.category}`] ?? entry.category}
            latest={catalog.latestIds.includes(entry.id)}
            staff={catalog.staffIds.includes(entry.id)}
          />
        ))}
      </div>
    </div>
  );
}
