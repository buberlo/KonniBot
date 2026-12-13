import type { GalleryDetail, GalleryRisk } from "./template-gallery.ts";

export interface QualityIssue {
  code: "missing-purpose" | "missing-workflow" | "missing-inputs" | "missing-outputs" | "placeholder" | "tool-unused" | "tool-missing" | "high-risk-security" | "missing-example";
  path: string;
  message: string;
}

const PLACEHOLDER = /^(?:todo|tbd|fixme|xxx|\.{3,}|n\/a)$/i;
const TOOLISH = /\b(mcp|cli|api|playwright|github|slack|browser)\b/i;

export type QualityTemplate = Pick<GalleryDetail, "purpose" | "workflow" | "inputs" | "outputs" | "tools" | "systemPrompt" | "security" | "risk" | "examples">;

/** What is missing before a person should trust a template: inputs, tools, and the notes a risky one needs. */
export function lintTemplate(detail: QualityTemplate): QualityIssue[] {
  const issues: QualityIssue[] = [];
  if (!detail.purpose.trim()) issues.push({ code: "missing-purpose", path: "purpose", message: "Add what this template is for." });
  if (!detail.workflow.trim()) issues.push({ code: "missing-workflow", path: "workflow", message: "Add the steps." });
  if (detail.inputs.length === 0) issues.push({ code: "missing-inputs", path: "inputs", message: "List the inputs a person fills in." });
  detail.inputs.forEach((input, index) => {
    if (!input.trim() || PLACEHOLDER.test(input.trim())) issues.push({ code: "placeholder", path: `inputs.${index}`, message: "Replace an empty or placeholder input." });
  });
  if (detail.outputs.length === 0) issues.push({ code: "missing-outputs", path: "outputs", message: "List what the run produces." });
  const mentioned = `${detail.workflow}\n${detail.systemPrompt}`.toLowerCase();
  for (const tool of detail.tools) {
    const name = tool.name.trim();
    if (!name || PLACEHOLDER.test(name)) issues.push({ code: "placeholder", path: "tools", message: "Give every tool a real name." });
    else if (!mentioned.includes(name.toLowerCase())) issues.push({ code: "tool-unused", path: `tools.${name}`, message: `${name} is listed, but the steps never mention it.` });
  }
  if (detail.tools.length === 0 && TOOLISH.test(detail.workflow)) {
    issues.push({ code: "tool-missing", path: "tools", message: "The steps name a tool, but the tool list is empty." });
  }
  if (detail.risk === "high" && detail.security.trim().length < 40) {
    issues.push({ code: "high-risk-security", path: "security", message: "A careful template needs a short note on what it must not do." });
  }
  if (detail.examples.length === 0 || detail.examples.every((example) => !example.body.trim())) {
    issues.push({ code: "missing-example", path: "examples", message: "Add an example of a finished run." });
  }
  return issues;
}

export function qualityCounts(issues: readonly QualityIssue[]): { blocking: number } {
  return { blocking: issues.length };
}

export function riskNeedsNote(risk: GalleryRisk, security: string): boolean {
  return risk === "high" && security.trim().length < 40;
}
