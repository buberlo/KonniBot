// Checks the desktop gallery against template-gallery/pin.json and writes the
// browser search index. The gallery JSON is already the pinned checkout; this
// step does not call GitHub.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = join(dirname(fileURLToPath(import.meta.url)), "..");
const repo = join(site, "..");
const gallery = join(repo, "public/template-gallery");

function read(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

const pin = read(join(repo, "template-gallery/pin.json"));
const manifest = read(join(gallery, "manifest.json"));
const expected = {
  templates: pin.templates.templates,
  domains: pin.templates.domains,
  categories: pin.templates.categories,
  mcp: pin.templates.mcp,
  adapters: pin.templates.adapters,
  packs: pin.web.packs,
};

const mismatches = Object.keys(expected).filter((key) => manifest.counts[key] !== expected[key]);
if (mismatches.length) {
  console.error(`Gallery counts do not match pin.json: ${mismatches.map((key) => `${key} pin=${expected[key]} gallery=${manifest.counts[key]}`).join(", ")}`);
  process.exit(1);
}
if (manifest.pin.templates !== pin.templates.sha || manifest.pin.web !== pin.web.sha) {
  console.error("public/template-gallery/manifest.json pin does not match template-gallery/pin.json");
  process.exit(1);
}

const index = read(join(gallery, "index.json"));
const useCases = read(join(gallery, "use-cases.json"));
const domains = read(join(gallery, "domains.json"));
const mediaRoot = join(site, "public/template-gallery/media");
rmSync(mediaRoot, { recursive: true, force: true });
mkdirSync(mediaRoot, { recursive: true });
const missingMedia = [];
for (const entry of index.templates) {
  const rel = String(entry.screenshot ?? "").replace(/^\//, "");
  const src = join(repo, "public", rel);
  if (!rel.startsWith("template-gallery/media/") || !existsSync(src)) {
    missingMedia.push(entry.id);
    continue;
  }
  const dest = join(site, "public", rel);
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest);
}
if (missingMedia.length) {
  console.error(`Missing template preview images: ${missingMedia.slice(0, 8).join(", ")}`);
  process.exit(1);
}
const domainTitle = Object.fromEntries(domains.map((domain) => [domain.slug, domain.title]));
const categoryTitle = {};
for (const domain of domains) {
  for (const category of domain.categories) categoryTitle[`${domain.slug}/${category.slug}`] = category.title;
}
const bundle = {
  pin: pin.templates.sha,
  templates: index.templates.map(({ exampleLead, ...entry }) => entry),
  useCases: useCases.map(({ title, domain, templateIds }) => ({ title, domain, templateIds })),
  domainTitle,
  categoryTitle,
};
writeFileSync(join(site, "public/search-index.json"), JSON.stringify(bundle));
console.log(`KonniBot catalog: ${expected.templates} templates, ${index.templates.length} previews, pin ${pin.templates.sha.slice(0, 12)}`);
