import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { boostedTemplateIds, rankTemplates } from "../../shared/template-gallery-rank.ts";
import { composeSoul, templatePackage } from "../../shared/template-gallery-package.ts";
import { galleryDetailSchema, galleryIndexSchema, galleryManifestSchema } from "../../shared/template-gallery.ts";
import pin from "../../template-gallery/pin.json";

const root = join(import.meta.dirname, "../..");
const read = (path: string) => JSON.parse(readFileSync(join(root, path), "utf8"));

describe("template gallery data", () => {
  const manifest = galleryManifestSchema.parse(read("public/template-gallery/manifest.json"));
  const index = galleryIndexSchema.parse(read("public/template-gallery/index.json"));

  it("matches the pinned AgentStencil checkouts", () => {
    expect(manifest.pin.templates).toBe(pin.templates.sha);
    expect(manifest.pin.web).toBe(pin.web.sha);
    expect(manifest.counts.templates).toBe(pin.templates.templates);
    expect(manifest.counts.mcp).toBe(pin.templates.mcp);
    expect(manifest.counts.packs).toBe(pin.web.packs);
    expect(index.templates).toHaveLength(manifest.counts.templates);
  });

  it("gives every template a detail file and an image", () => {
    for (const entry of index.templates) {
      expect(existsSync(join(root, "public/template-gallery/templates", `${entry.id}.json`)), entry.id).toBe(true);
      const file = entry.screenshot.replace("/template-gallery/", "public/template-gallery/");
      expect(existsSync(join(root, file)), entry.id).toBe(true);
    }
  });

  it("keeps example labels and source links", () => {
    const detail = galleryDetailSchema.parse(read("public/template-gallery/templates/coding-workflow.json"));
    expect(detail.examples[0]?.label).toContain("Example data");
    const sourced = galleryDetailSchema.parse(read("public/template-gallery/templates/course-creation-workflow.json"));
    expect(sourced.examples.some((example) => example.sourceUrl?.startsWith("https://"))).toBe(true);
  });
});

describe("template ranking", () => {
  const entries = [
    { id: "newsletter", version: "1.0.0", title: "Newsletter", domain: "content-marketing", category: "newsletter", tags: ["newsletter"], risk: "low" as const, updated: "2026-11-23", purpose: "Draft a newsletter", whenToUse: "When a send is due", workflow: "Outline, draft, review", toolNames: ["email"], targets: ["grokbot"], quality: 0.9, exampleLead: "Example 1", screenshot: "/a.svg" },
    { id: "review", version: "1.0.0", title: "Code review", domain: "software-development", category: "code-review", tags: ["review"], risk: "high" as const, updated: "2026-11-23", purpose: "Review a pull request", whenToUse: "Before merge", workflow: "Read the diff", toolNames: ["github"], targets: ["cursor"], quality: 0.4, exampleLead: "", screenshot: "/b.svg" },
  ];

  it("starts with the stronger suggestion", () => {
    expect(rankTemplates(entries)[0]?.id).toBe("newsletter");
    expect(rankTemplates(entries, { limit: 1 })).toHaveLength(1);
  });

  it("ranks a plain-language job and can filter by risk", () => {
    expect(rankTemplates(entries, { text: "pull request review", limit: 5 })[0]?.id).toBe("review");
    expect(rankTemplates(entries, { risk: "low", limit: 5 }).every((entry) => entry.risk === "low")).toBe(true);
  });

  it("boosts templates a matching job already names", () => {
    const boosted = boostedTemplateIds([{ title: "Newsletter for content", domain: "content-marketing", templateIds: ["review"] }], "newsletter");
    expect(rankTemplates(entries, { text: "newsletter", boostedIds: boosted, limit: 5 })[0]?.id).toBe("newsletter");
  });
});

describe("template packages", () => {
  const draft = {
    id: "coding-workflow", version: "1.0.0", title: "Coding", name: "Coding", description: "Implement features.",
    instructions: "Read the repo first.", domain: "software-development", category: "coding", risk: "low" as const,
    outputs: ["A diff"], tools: [{ name: "git", install: "version control", versionNotes: "branches" }],
    workflow: "1. Read\n2. Change\n3. Test\n4. Review\n5. Stop",
  };

  it("imports one preset and does not connect tools, set a model, or change approval", () => {
    const document = templatePackage(draft);
    expect(document.package.agents).toEqual([]);
    expect(document.package.connections).toBeUndefined();
    expect(document.package.presets).toHaveLength(1);
    expect(document.package.requirements.apps).toEqual([]);
    const encoded = JSON.stringify(document);
    expect(encoded).not.toContain("approvalMode");
    expect(encoded).not.toContain("modelSelection");
    expect(encoded).not.toContain("mcpServers");
    expect(document.package.presets?.[0]?.bot.soul).toContain("Needed tools (not connected)");
    expect(document.package.presets?.[0]?.bot.soul).toContain("git");
  });

  it("keeps the soul inside the standing-instruction budget", () => {
    const soul = composeSoul("x".repeat(30_000), draft.tools);
    expect(Buffer.byteLength(soul)).toBeLessThanOrEqual(24_000);
  });
});
