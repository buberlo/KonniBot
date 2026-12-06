import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { boostedTemplateIds, looksLikeTask, rankMatches, rankTemplates, templateNeedsSetup, templateTraits } from "../../shared/template-gallery-rank.ts";
import { fallbackTemplate, packChecklist, planSteps, splitExamplePrompt, suggestForYou, templateBadges, withExamplePrompt } from "../../shared/template-gallery-plan.ts";
import { galleryDiff, galleryPreview, withVoice } from "../../shared/template-gallery-edit.ts";
import { catalogChanged, exampleCards, freshTemplateIds, matchesSetupTool, setupItems } from "../../shared/template-gallery-show.ts";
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

describe("catalog ranking", () => {
  const index = galleryIndexSchema.parse(read("public/template-gallery/index.json")).templates;
  const useCases = read("public/template-gallery/use-cases.json");
  const top = (text: string) => rankTemplates(index, { text, boostedIds: boostedTemplateIds(useCases, text), limit: 1 })[0]?.id;

  it("puts the closest template first for a fixed set of jobs", () => {
    expect(top("write a newsletter")).toBe("newsletter-workflow");
    expect(top("draft an invoice")).toBe("invoicing-workflow");
    expect(top("restore a backup")).toBe("proxmox-vzdump-backup-restore-test-v1");
    expect(top("csat support quality")).toBe("qos-csat-workflow");
    expect(top("property listing")).toBe("property-listings-workflow");
  });

  it("ranks general jobs ahead of narrow workflows that mention the same task", () => {
    expect(top("Rechnung schreiben")).toBe("invoicing-workflow");
    expect(top("Schreib mir eine Rechnung")).toBe("invoicing-workflow");
    expect(top("review a pull request")).toBe("code-review-workflow");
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

  it("matches a German job to the English catalog and says why", () => {
    const ranked = rankMatches(entries, { text: "Newsletter schreiben", limit: 3 });
    expect(ranked[0]?.entry.id).toBe("newsletter");
    expect(ranked[0]?.why.toLowerCase()).toContain("newsletter");
    expect(looksLikeTask("Schreib mir einen Newsletter")).toBe(true);
    expect(looksLikeTask("hi")).toBe(false);
  });

  it("filters by goal and by tools that need no account", () => {
    expect(rankTemplates(entries, { goal: "coding", limit: 5 }).map((entry) => entry.id)).toEqual(["review"]);
    expect(rankTemplates(entries, { goal: "creating", limit: 5 })[0]?.id).toBe("newsletter");
    expect(templateTraits({ toolNames: ["git"] }).noAccount).toBe(true);
    expect(templateTraits({ toolNames: ["github"] }).noAccount).toBe(false);
    expect(templateTraits({ toolNames: ["git"] }).offline).toBe(true);
  });

  it("ranks an example prompt and a near miss in the title", () => {
    const withLead = entries.map((entry) => entry.id === "review" ? { ...entry, exampleLead: "Fix the retry loop" } : entry);
    expect(rankTemplates(withLead, { text: "retry loop", limit: 5 })[0]?.id).toBe("review");
    expect(rankTemplates(entries, { text: "newslettr", limit: 5 })[0]?.id).toBe("newsletter");
  });

  it("filters to templates that need no setup, one tool, or one pack", () => {
    expect(templateNeedsSetup({ toolNames: ["git"] })).toBe(false);
    expect(templateNeedsSetup({ toolNames: ["GitHub Official MCP"] })).toBe(true);
    expect(rankTemplates(entries, { noSetup: true }).map((entry) => entry.id)).toEqual(["newsletter"]);
    expect(rankTemplates(entries, { tool: "github" }).map((entry) => entry.id)).toEqual(["review"]);
    expect(rankTemplates(entries, { packIds: new Set(["newsletter"]) }).map((entry) => entry.id)).toEqual(["newsletter"]);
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

  it("previews a plain-language bot and shows an instruction diff", () => {
    const preview = galleryPreview({ name: "Ada", goal: "Draft the newsletter", tools: ["email"], tone: "friendly", language: "de" });
    expect(preview).toMatchObject({ name: "Ada", tone: "friendly", language: "de" });
    const voiced = withVoice("Read the brief.", { tone: "direct", language: "en" });
    expect(voiced).toContain("Be direct and brief.");
    expect(voiced).toContain("Answer in English.");
    expect(galleryDiff("Read the brief.", "Read the brief.")).toEqual([]);
    expect(galleryDiff("Read the brief.", "Read the brief.\nAsk first.").some((line) => line.kind === "add" && line.text.includes("Ask first"))).toBe(true);
  });
});

describe("template examples and setup", () => {
  it("keeps the example label and splits the prompt from the answer", () => {
    const detail = galleryDetailSchema.parse(read("public/template-gallery/templates/coding-workflow.json"));
    const [card] = exampleCards(detail.examples);
    expect(card?.generated).toBe(true);
    expect(card?.label).toContain("Example data");
    expect(card?.prompt).toContain("Fix retry logic");
    expect(card?.output).toContain("PASS");
  });

  it("lists a recommended tool and an alternative without connecting either", () => {
    const items = setupItems(
      [{ name: "git", install: "version control", versionNotes: "branches", why: "traceability" }],
      ["github"],
      [{ id: "github", name: "GitHub", url: "https://github.com", auth: "OAuth", riskNotes: "Reads repositories you allow." }],
      [{ name: "GitLab", url: "https://gitlab.com", use: "Another place for the same reviews." }],
    );
    expect(items.map((item) => [item.name, item.recommended])).toEqual([["git", true], ["GitHub", true], ["GitLab", false]]);
    expect(JSON.stringify(items)).not.toContain("connected");
  });

  it("keeps selected tools distinct when they lack catalog IDs", () => {
    expect(matchesSetupTool({ name: "git" }, { name: "Python" })).toBe(false);
    expect(matchesSetupTool({ name: "git" }, { name: "git" })).toBe(true);
    expect(matchesSetupTool({ name: "GitHub MCP", catalogId: "github" }, { name: "GitHub", catalogId: "github" })).toBe(true);
  });

  it("marks a template new only after a catalog has been seen", () => {
    expect(freshTemplateIds([{ id: "a", version: "1.1.0" }], null).size).toBe(0);
    expect([...freshTemplateIds([{ id: "a", version: "1.1.0" }, { id: "b", version: "1.0.0" }], { pin: "old", versions: { a: "1.0.0" } })]).toEqual(["a", "b"]);
    expect(catalogChanged({ pin: "old", versions: {} }, "new")).toBe(true);
  });
});

describe("a plan before a template starts", () => {
  const newsletter = { id: "newsletter", domain: "content-marketing", quality: 0.4, title: "Newsletter", toolNames: ["email"], risk: "low" as const };
  const local = { id: "notes", domain: "content-marketing", quality: 0.9, title: "Notes", toolNames: ["filesystem MCP server"], risk: "low" as const };
  const remote = { id: "review", domain: "software-development", quality: 1, title: "Code review", toolNames: ["GitHub Official MCP", "git"], risk: "high" as const };

  it("lists the steps, the shared tools, and a fallback that needs nothing", () => {
    expect(planSteps("1. Read the issue.\n2. Make the change.\n7. Stop when asked.")).toEqual(["Read the issue.", "Make the change.", "Stop when asked."]);
    expect(packChecklist([newsletter, remote]).map((tool) => tool.name)).toEqual(["GitHub Official MCP", "email", "git"]);
    expect(packChecklist([remote]).find((tool) => tool.name === "git")?.needsSetup).toBe(false);
    expect(fallbackTemplate([newsletter, local, remote], "review", "software-development")?.id).toBe("notes");
    expect(templateBadges(remote, { popular: true }).difficulty).toBe("careful");
    expect(templateBadges(local).setup).toBe("ready");
    expect(templateBadges(newsletter, { recommended: true, popular: true }).popular).toBe(false);
  });

  it("suggests unused templates from a domain the person already ran", () => {
    expect(suggestForYou([newsletter, local, remote], [])).toEqual([]);
    expect(suggestForYou([newsletter, local, remote], ["newsletter"]).map((entry) => entry.id)).toEqual(["notes"]);
  });

  it("keeps an edited example prompt in the shared file", () => {
    const packed = withExamplePrompt("Read the brief.", "Draft the May letter");
    expect(splitExamplePrompt(packed)).toEqual({ instructions: "Read the brief.", examplePrompt: "Draft the May letter" });
    expect(withExamplePrompt(packed, "")).toBe("Read the brief.");
  });
});
