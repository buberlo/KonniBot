import { describe, expect, it } from "vitest";
import { runTemplatesCli } from "./konnibot-templates.ts";
import { callTemplateTool, templateMcpResponse } from "./template-mcp.ts";

describe("konnibot templates", () => {
  it("lists a known template and renders it for Claude", () => {
    const lines: string[] = [];
    expect(runTemplatesCli(["list", "--query", "newsletter-workflow"], undefined, (line) => lines.push(line))).toBe(0);
    expect(lines.some((line) => line.startsWith("newsletter-workflow\t"))).toBe(true);
    const exported: string[] = [];
    expect(runTemplatesCli(["export", "--target", "claude", "newsletter-workflow"], undefined, (line) => exported.push(line))).toBe(0);
    const rendered = JSON.parse(exported.join("\n")) as { files: { path: string }[]; tools: { status: string }[] };
    expect(rendered.files.some((file) => file.path === "CLAUDE.md")).toBe(true);
    expect(rendered.tools.some((tool) => tool.status === "unsupported")).toBe(true);
  });

  it("refuses an unknown harness", () => {
    const errors: string[] = [];
    expect(runTemplatesCli(["export", "--target", "grok", "newsletter-workflow"], undefined, () => {}, (line) => errors.push(line))).toBe(1);
    expect(errors.join(" ")).toContain("Unknown target");
  });
});

describe("template MCP", () => {
  it("lists tools and renders one template", () => {
    const listed = templateMcpResponse({ id: 1, method: "tools/list" });
    expect(JSON.stringify(listed)).toContain("render_template");
    const found = callTemplateTool("list_templates", { query: "newsletter-workflow" }) as { id: string }[];
    expect(found.some((item) => item.id === "newsletter-workflow")).toBe(true);
    const rendered = callTemplateTool("render_template", { id: "newsletter-workflow", target: "generic" }) as { files: { path: string }[] };
    expect(rendered.files[0]?.path).toBe("newsletter-workflow.md");
    const refused = templateMcpResponse({ id: 2, method: "tools/call", params: { name: "render_template", arguments: { id: "newsletter-workflow", target: "grok" } } });
    expect(refused.error?.message).toContain("Unknown target");
  });
});
