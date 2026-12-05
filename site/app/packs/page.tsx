import type { Metadata } from "next";
import { PackGrid } from "@/components/home";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Starter packs",
  description: "Eight KonniBot starter packs. Each one is a small team of templates from the pinned library.",
  alternates: { canonical: "/packs" },
};

export default function PacksPage() {
  const catalog = getCatalog();
  return (
    <div className="py-8">
      <PackGrid packs={catalog.packs.map((pack) => ({ slug: pack.slug, templateIds: pack.templateIds }))} />
    </div>
  );
}
