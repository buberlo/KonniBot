import { describe, expect, it } from "vitest";
import { changedLines, exportConflicts, exportPack, exportTemplate, templateMcpHost, type HarnessTemplate } from "./template-harness-export.ts";

const template: HarnessTemplate = {
  id: "newsletter-workflow",
  title: "Newsletter",
  purpose: "Draft a newsletter.",
  systemPrompt: "Write the letter. Do not send it.",
  workflow: "1. Read the offer.\n2. Write the letter.",
  inputs: ["The offer"],
  outputs: ["A draft"],
  security: "Ask before sending.",
  tools: [{ name: "git", why: "local" }, { name: "GitHub Official MCP", why: "remote" }],
};

describe("harness export", () => {
  it("writes each harness's files and flags a tool the file cannot connect", () => {
    const claude = exportTemplate(template, "claude");
    expect(claude.files.map((file) => file.path)).toEqual([
      "CLAUDE.md",
      ".claude/agents/newsletter-workflow.md",
      ".claude/commands/newsletter-workflow.md",
      ".claude/skills/newsletter-workflow/SKILL.md",
    ]);
    expect(claude.files[0]?.contents).toContain("Write the letter. Do not send it.");
    expect(claude.files[0]?.contents).toContain("Read the offer.");
    expect(claude.tools).toEqual([
      { name: "git", status: "listed", reason: expect.stringContaining("already installed") },
      { name: "GitHub Official MCP", status: "unsupported", reason: expect.stringContaining("cannot connect") },
    ]);
    expect(exportTemplate(template, "codex").files.map((file) => file.path)).toEqual(["AGENTS.md", "prompts/newsletter-workflow.md"]);
    expect(exportTemplate(template, "cursor").files.map((file) => file.path)).toEqual([".cursor/rules/newsletter-workflow.mdc", ".cursor/skills/newsletter-workflow/SKILL.md"]);
    expect(exportTemplate(template, "opencode").files.map((file) => file.path)).toEqual(["AGENTS.md", ".opencode/agents/newsletter-workflow.md"]);
    expect(exportTemplate(template, "hermes").files.map((file) => file.path)).toEqual(["skills/newsletter-workflow/SKILL.md"]);
    const generic = exportTemplate(template, "generic");
    expect(generic.files.map((file) => file.path)).toEqual(["newsletter-workflow.md", "newsletter-workflow.json"]);
    expect(JSON.parse(generic.files[1]!.contents).tools[1].status).toBe("unsupported");
  });

  it("keeps a stable snapshot of the generated Claude and Cursor files", () => {
    expect(exportTemplate(template, "claude").files).toMatchSnapshot();
    expect(exportTemplate(template, "cursor").files).toMatchSnapshot();
    expect(exportTemplate(template, "generic").files).toMatchSnapshot();
  });

  it("joins a pack into one folder and names a file that would be replaced", () => {
    const pack = exportPack([template, { ...template, id: "copywriting-workflow", title: "Copy" }], "codex");
    expect(pack.files.find((file) => file.path === "AGENTS.md")?.contents).toContain("Newsletter");
    expect(pack.files.find((file) => file.path === "AGENTS.md")?.contents).toContain("Copy");
    const next = exportTemplate(template, "generic").files;
    expect(exportConflicts(new Map([["newsletter-workflow.md", "old"]]), next).map((item) => item.path)).toEqual(["newsletter-workflow.md"]);
    expect(changedLines("old", "new")).toEqual(["- old", "+ new"]);
  });

  it("listens on localhost only", () => {
    expect(templateMcpHost("localhost")).toBe("127.0.0.1");
    expect(templateMcpHost("::1")).toBe("::1");
    expect(() => templateMcpHost("0.0.0.0")).toThrow(/localhost only/);
  });
});
