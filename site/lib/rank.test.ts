import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { boostedTemplateIds, DEMO_QUERY, looksLikeTask, needsSetup, rankMatches, taskMatch } from "./rank";
import { workflowSteps } from "./steps";
import type { RankEntry, UseCaseRef } from "./types";

const review: RankEntry = {
  id: "review", version: "1.0.0", title: "Code review", domain: "software-development", category: "review",
  tags: ["review", "pull-request"], risk: "low", updated: "2026-11-23",
  purpose: "Review a pull request and explain the risk.", whenToUse: "When a diff needs a reviewer.",
  workflow: "1. Read the diff.", toolNames: ["git"], targets: ["cursor"], quality: 1,
};

const invoice: RankEntry = {
  id: "invoice", version: "1.0.0", title: "Invoice draft", domain: "finance", category: "invoices",
  tags: ["invoice"], risk: "low", updated: "2026-11-23",
  purpose: "Draft an invoice from line items.", whenToUse: "When a bill needs writing.",
  workflow: "1. Read the items.", toolNames: ["spreadsheet"], targets: ["generic"], quality: 1,
};

test("a review task outranks an invoice", () => {
  const ranked = rankMatches([invoice, review], { text: DEMO_QUERY, limit: 2 });
  assert.equal(ranked[0]?.entry.id, "review");
  assert.match(ranked[0]?.why ?? "", /risk/i);
});

test("setup is required only when a tool asks for an account", () => {
  assert.equal(needsSetup(review), false);
  assert.equal(needsSetup({ toolNames: ["GitHub Official MCP"] }), true);
});

test("a workflow becomes a short step plan", () => {
  assert.deepEqual(workflowSteps("1. Read the diff.\n2. Comment."), ["Read the diff.", "Comment."]);
});

test("greetings are not tasks", () => {
  assert.equal(looksLikeTask("hi there"), false);
  assert.equal(looksLikeTask("please review this pull request"), true);
  assert.equal(taskMatch([review], "hi there"), null);
});

test("German wording can reach the English catalog", () => {
  const ranked = rankMatches([invoice, review], { text: "Bitte pruefe diesen Pull Request", limit: 1 });
  assert.equal(ranked[0]?.entry.id, "review");
});

test("the pinned catalog returns three reasons for the sample task", () => {
  const index = JSON.parse(readFileSync(new URL("../../public/template-gallery/index.json", import.meta.url), "utf8")) as { templates: RankEntry[] };
  const cases = JSON.parse(readFileSync(new URL("../../public/template-gallery/use-cases.json", import.meta.url), "utf8")) as UseCaseRef[];
  const ranked = rankMatches(index.templates, {
    text: DEMO_QUERY,
    boostedIds: boostedTemplateIds(cases, DEMO_QUERY),
    limit: 3,
  });
  assert.equal(ranked.length, 3);
  for (const row of ranked) assert.ok(row.why.length > 10);
});
