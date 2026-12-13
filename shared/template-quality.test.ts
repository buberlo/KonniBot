import { describe, expect, it } from "vitest";
import { lintTemplate, type QualityTemplate } from "./template-quality.ts";
import { sampleTemplate } from "./template-sample.ts";

const blank = (): QualityTemplate => ({
  purpose: "",
  workflow: "",
  inputs: [],
  outputs: [],
  tools: [],
  systemPrompt: "",
  security: "",
  risk: "low",
  examples: [],
});

describe("template quality", () => {
  it("names missing inputs, outputs, steps and an example", () => {
    const codes = lintTemplate(blank()).map((issue) => issue.code);
    expect(codes).toEqual(["missing-purpose", "missing-workflow", "missing-inputs", "missing-outputs", "missing-example"]);
  });

  it("flags a placeholder input and a tool the steps never mention", () => {
    const issues = lintTemplate({
      ...blank(),
      purpose: "Write a note",
      workflow: "1. Write the note.",
      inputs: ["TODO"],
      outputs: ["note"],
      tools: [{ name: "Slack", install: "", versionNotes: "", why: "posts" }],
      examples: [{ title: "One", label: "sample", kind: "synthetic", body: "Hello" }],
    });
    expect(issues.map((issue) => issue.code)).toEqual(["placeholder", "tool-unused"]);
  });

  it("flags an empty tool list when the steps name a tool, and a high-risk note that is too short", () => {
    const issues = lintTemplate({
      ...blank(),
      purpose: "Drive a browser",
      workflow: "1. Open Playwright and save the page.",
      inputs: ["url"],
      outputs: ["rows"],
      risk: "high",
      security: "Be careful",
      examples: [{ title: "One", label: "sample", kind: "synthetic", body: "https://example.test" }],
    });
    expect(issues.map((issue) => issue.code)).toEqual(["tool-missing", "high-risk-security"]);
  });

  it("accepts the built-in sample", () => {
    expect(lintTemplate(sampleTemplate())).toEqual([]);
  });
});
