import { Comparison, Faq, Features, Hero, HowItWorks, PackGrid, Picks, Pricing, ProductPillars, ProviderMode, Trailer, WhyTemplates } from "@/components/home";
import { getCatalog } from "@/lib/catalog";
import { boostedTemplateIds, DEMO_QUERY, rankMatches, taskMatch } from "@/lib/rank";

export default function HomePage() {
  const catalog = getCatalog();
  const boosted = boostedTemplateIds(catalog.useCases, DEMO_QUERY);
  const demo = rankMatches(catalog.entries, { text: DEMO_QUERY, boostedIds: boosted, limit: 3 });
  const picks = catalog.staffIds.flatMap((id) => catalog.entries.filter((entry) => entry.id === id));
  return (
    <>
      <Hero counts={catalog.counts} />
      <ProductPillars />
      <WhyTemplates />
      <ProviderMode />
      <Trailer />
      <HowItWorks
        initialQuery={DEMO_QUERY}
        initialChip={taskMatch(catalog.entries, DEMO_QUERY, boosted) !== null}
        domainTitle={catalog.domainTitle}
        categoryTitle={catalog.categoryTitle}
        initialHits={demo.map((row) => ({
          id: row.entry.id,
          title: row.entry.title,
          domain: catalog.domainTitle[row.entry.domain] ?? row.entry.domain,
          category: catalog.categoryTitle[`${row.entry.domain}/${row.entry.category}`] ?? row.entry.category,
          why: row.why,
        }))}
      />
      <Features />
      <Picks
        entries={picks}
        domainTitle={catalog.domainTitle}
        categoryTitle={catalog.categoryTitle}
        staffIds={catalog.staffIds}
        latestIds={catalog.latestIds}
      />
      <PackGrid packs={catalog.packs.map((pack) => ({ slug: pack.slug, templateIds: pack.templateIds }))} />
      <Pricing />
      <Comparison />
      <Faq />
    </>
  );
}
