import { needsConnection } from "./template-gallery-rank.ts";

/** Harnesses a template can be handed to. The file is instructions only: none of them connect a tool. */
export const HARNESS_TARGETS = ["claude", "codex", "cursor", "opencode", "hermes", "generic"] as const;
export type HarnessTarget = (typeof HARNESS_TARGETS)[number];

export interface HarnessTemplate {
  id: string;
  title: string;
  purpose: string;
  systemPrompt: string;
  workflow: string;
  inputs: readonly string[];
  outputs: readonly string[];
  security: string;
  tools: readonly { name: string; why?: string }[];
}

export interface ExportFile {
  path: string;
  contents: string;
}

export interface ToolNote {
  name: string;
  status: "listed" | "unsupported";
  reason: string;
}

export interface HarnessExport {
  target: HarnessTarget;
  files: ExportFile[];
  tools: ToolNote[];
}

export function harnessSlug(id: string): string {
  const slug = id.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return (slug || "template").slice(0, 80);
}

export function isHarnessTarget(value: string): value is HarnessTarget {
  return (HARNESS_TARGETS as readonly string[]).includes(value);
}

function lines(items: readonly string[], empty: string): string {
  const kept = items.map((item) => item.trim()).filter(Boolean);
  return kept.length ? kept.map((item) => `- ${item}`).join("\n") : empty;
}

function steps(workflow: string): string {
  const text = workflow.trim();
  return text || "Follow the instructions above, then stop.";
}

export function toolNotes(template: HarnessTemplate): ToolNote[] {
  return template.tools.map((tool) => needsConnection(tool.name)
    ? { name: tool.name, status: "unsupported" as const, reason: "This file cannot connect it. Connect it in the harness yourself, or skip it." }
    : { name: tool.name, status: "listed" as const, reason: "The harness can run this only when it is already installed. This file does not install it." });
}

function toolSection(notes: readonly ToolNote[]): string {
  if (!notes.length) return "No tool is named. Do not connect one unless the person asks.";
  return notes.map((note) => `- ${note.name} (${note.status === "unsupported" ? "not provided" : "not installed by this file"}): ${note.reason}`).join("\n");
}

function body(template: HarnessTemplate, notes: readonly ToolNote[]): string {
  return [
    `# ${template.title}`,
    "",
    template.purpose.trim(),
    "",
    "## Instructions",
    "",
    template.systemPrompt.trim() || template.purpose.trim(),
    "",
    "## Steps",
    "",
    steps(template.workflow),
    "",
    "## Inputs",
    "",
    lines(template.inputs, "- The person names the job."),
    "",
    "## Outputs",
    "",
    lines(template.outputs, "- A finished result for this job."),
    "",
    "## Safety",
    "",
    template.security.trim() || "Ask before any action that needs approval.",
    "",
    "## Tools",
    "",
    toolSection(notes),
  ].join("\n").trim() + "\n";
}

function frontmatter(fields: Record<string, string>): string {
  const lines = Object.entries(fields).map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
  return `---\n${lines.join("\n")}\n---\n`;
}

function filesFor(template: HarnessTemplate, target: HarnessTarget, notes: readonly ToolNote[]): ExportFile[] {
  const slug = harnessSlug(template.id);
  const text = body(template, notes);
  const skill = `${frontmatter({ name: slug, description: template.purpose.trim() || template.title })}\n${text}`;
  if (target === "claude") {
    return [
      { path: "CLAUDE.md", contents: text },
      { path: `.claude/agents/${slug}.md`, contents: `${frontmatter({ name: slug, description: template.purpose.trim() || template.title })}\n${template.systemPrompt.trim() || template.purpose.trim()}\n` },
      { path: `.claude/commands/${slug}.md`, contents: `# ${template.title}\n\nFollow the ${slug} agent. Do not connect a tool this command does not name.\n\n${steps(template.workflow)}\n` },
      { path: `.claude/skills/${slug}/SKILL.md`, contents: skill },
    ];
  }
  if (target === "codex") {
    return [
      { path: "AGENTS.md", contents: text },
      { path: `prompts/${slug}.md`, contents: text },
    ];
  }
  if (target === "cursor") {
    return [
      { path: `.cursor/rules/${slug}.mdc`, contents: `${frontmatter({ description: template.purpose.trim() || template.title, alwaysApply: "false" })}\n${text}` },
      { path: `.cursor/skills/${slug}/SKILL.md`, contents: skill },
    ];
  }
  if (target === "opencode") {
    return [
      { path: "AGENTS.md", contents: text },
      { path: `.opencode/agents/${slug}.md`, contents: text },
    ];
  }
  if (target === "hermes") return [{ path: `skills/${slug}/SKILL.md`, contents: skill }];
  return [
    { path: `${slug}.md`, contents: text },
    { path: `${slug}.json`, contents: `${JSON.stringify({
      id: template.id,
      title: template.title,
      purpose: template.purpose,
      systemPrompt: template.systemPrompt,
      steps: template.workflow,
      inputs: template.inputs,
      outputs: template.outputs,
      security: template.security,
      tools: notes,
    }, null, 2)}\n` },
  ];
}

export function exportTemplate(template: HarnessTemplate, target: HarnessTarget): HarnessExport {
  const tools = toolNotes(template);
  return { target, tools, files: filesFor(template, target, tools) };
}

export function exportPack(templates: readonly HarnessTemplate[], target: HarnessTarget): HarnessExport {
  const parts = templates.map((template) => exportTemplate(template, target));
  const files = new Map<string, string[]>();
  for (const part of parts) {
    for (const file of part.files) {
      const list = files.get(file.path) ?? [];
      list.push(file.contents.trimEnd());
      files.set(file.path, list);
    }
  }
  const tools = new Map<string, ToolNote>();
  for (const part of parts) {
    for (const tool of part.tools) {
      const previous = tools.get(tool.name);
      if (!previous || tool.status === "unsupported") tools.set(tool.name, tool);
    }
  }
  return {
    target,
    tools: [...tools.values()],
    files: [...files.entries()].map(([path, chunks]) => ({ path, contents: `${chunks.join("\n\n")}\n` })),
  };
}

export function exportConflicts(existing: ReadonlyMap<string, string>, files: readonly ExportFile[]): { path: string; before: string; after: string }[] {
  return files.flatMap((file) => {
    const before = existing.get(file.path);
    if (before === undefined || before === file.contents) return [];
    return [{ path: file.path, before, after: file.contents }];
  });
}

/** A short line diff for the overwrite confirm. It is not a patch format. */
export function changedLines(before: string, after: string, cap = 12): string[] {
  const left = before.split("\n");
  const right = after.split("\n");
  const out: string[] = [];
  const count = Math.max(left.length, right.length);
  for (let index = 0; index < count && out.length < cap; index += 1) {
    if (left[index] === right[index]) continue;
    if (left[index] !== undefined) out.push(`- ${left[index]}`);
    if (right[index] !== undefined && out.length < cap) out.push(`+ ${right[index]}`);
  }
  return out;
}

/** The template MCP server refuses every host that is not this machine. */
export function templateMcpHost(host: string): string {
  if (host === "localhost") return "127.0.0.1";
  if (host === "127.0.0.1" || host === "::1") return host;
  throw new Error("The template server listens on localhost only.");
}
