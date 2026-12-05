// Checks the desktop gallery against template-gallery/pin.json and writes the
// browser search index. The gallery JSON is already the pinned checkout; this
// step does not call GitHub.
import { readFileSync, writeFileSync } from "node:fs";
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
const bundle = {
  pin: pin.templates.sha,
  templates: index.templates.map(({ screenshot, exampleLead, ...entry }) => entry),
  useCases: useCases.map(({ title, domain, templateIds }) => ({ title, domain, templateIds })),
};
writeFileSync(join(site, "public/search-index.json"), JSON.stringify(bundle));
console.log(`KonniBot catalog: ${expected.templates} templates, pin ${pin.templates.sha.slice(0, 12)}`);
