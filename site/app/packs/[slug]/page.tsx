import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PackDetail } from "@/components/pack-detail";
import { getCatalog, templatesIn } from "@/lib/catalog";

export function generateStaticParams() {
  return getCatalog().packs.map((pack) => ({ slug: pack.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const pack = getCatalog().packs.find((item) => item.slug === slug);
  if (!pack) return {};
  return {
    title: pack.title,
    description: `Starter pack ${pack.title}: ${pack.templateIds.length} templates from the KonniBot library.`,
    alternates: { canonical: `/packs/${slug}` },
  };
}

export default async function PackPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const catalog = getCatalog();
  const pack = catalog.packs.find((item) => item.slug === slug);
  if (!pack) notFound();
  return (
    <div className="shell py-12">
      <PackDetail
        slug={pack.slug}
        entries={templatesIn(pack.templateIds)}
        domainTitle={catalog.domainTitle}
        categoryTitle={catalog.categoryTitle}
        latestIds={catalog.latestIds}
      />
    </div>
  );
}
