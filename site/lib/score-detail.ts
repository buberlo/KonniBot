import { computeQualityScore, type QualityScore } from "./quality-score";
import type { TemplateDetail } from "./types";

function promptSection(prompt: string): string {
  const body = prompt.trim();
  if (!body) return "## System prompt";
  if (body.startsWith("```")) return `## System prompt\n${body}`;
  return `## System prompt\n\`\`\`text\n${body}\n\`\`\``;
}

export function detailToMarkdown(detail: TemplateDetail): string {
  return [
    `## Purpose\n${detail.purpose}`,
    `## When to use\n${detail.whenToUse}`,
    `## Tool stack\n${detail.toolStack}`,
    promptSection(detail.systemPrompt),
    `## Workflow\n${detail.workflow}`,
    `## Definition of done\n${detail.definitionOfDone}`,
    `## Security\n${detail.security}`,
    `## Pitfalls\n${detail.pitfalls}`,
    `## Basic examples\n${detail.examples.map((example) => example.body).join("\n\n")}`,
  ].join("\n\n");
}

export function scoreDetail(detail: TemplateDetail): QualityScore {
  return computeQualityScore(detailToMarkdown(detail), detail.sourcePath);
}

const GATE_LABEL: Record<string, string> = {
  placeholders: "No leftover placeholder tokens",
  standardTask: "No unfinished standard-task text",
  demoPath: "No demo output path left in the body",
  statusOutput: "No status-template leftover",
  genericOpener: "The prompt is specific to this template",
  exampleHeading: "Examples use the library heading",
  promptFence: "System prompt is fenced",
  workflowSteps: "Workflow has at least five steps",
  pitfallBullets: "Pitfalls list at least three points",
  exampleCount: "At least two examples",
  requiredSection: "Required section",
  promptLines: "System prompt has at least ten lines",
  promptLength: "System prompt is long enough to brief an agent",
  sentenceLines: "System prompt is written in sentences",
  keywordFragments: "System prompt is more than keyword lines",
  expectedOutput: "Example expected result",
};

export function gateLabel(gate: QualityScore["gates"][number]): string {
  if (gate.id === "requiredSection") return `Section “${gate.section}” is present`;
  if (gate.id === "expectedOutput") return `Example ${gate.index} has an expected result`;
  return GATE_LABEL[gate.id] ?? gate.id;
}
