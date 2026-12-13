// One template becomes one preset package. The package format has no field for a
// model, an approval level, or a connected app, and this builder does not add one.
import { utf8Bytes, parsePackageDocument, type PackageDocument } from "./package-format.ts";
import type { GalleryRisk } from "./template-gallery.ts";

export interface GalleryToolInput {
  name: string;
  install: string;
  versionNotes: string;
}

export interface GalleryGuideInput {
  key: string;
  name: string;
  summary: string;
  instructions: string;
}

export interface GalleryBotDraft {
  id: string;
  version: string;
  title: string;
  name: string;
  description: string;
  /** Standing instructions, before the needed-tools block this module appends. */
  instructions: string;
  domain: string;
  category: string;
  risk: GalleryRisk;
  outputs: string[];
  tools: GalleryToolInput[];
  workflow: string;
  guide?: GalleryGuideInput;
  sourceNote?: string;
}

const TOOLS_MARK = "Needed tools (not connected)";
const SOUL_BYTES = 24_000;

export function oneLine(value: string, max: number): string {
  const line = value.replace(/\s+/g, " ").trim();
  return line.length <= max ? line : line.slice(0, max).trimEnd();
}

function clipBytes(text: string, max: number): string {
  if (utf8Bytes(text) <= max) return text;
  let low = 0;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (utf8Bytes(text.slice(0, mid)) <= max) low = mid;
    else high = mid - 1;
  }
  return text.slice(0, low).trimEnd();
}

export function instructionsFor(detail: {
  title: string;
  purpose: string;
  whenToUse: string;
  systemPrompt: string;
  workflow: string;
  definitionOfDone: string;
  security: string;
}): string {
  return [
    `Your role is ${detail.title}.`,
    "",
    "Job",
    detail.purpose,
    "",
    "When to use",
    detail.whenToUse,
    "",
    "Instructions",
    detail.systemPrompt,
    "",
    "Workflow",
    detail.workflow,
    "",
    "Done when",
    detail.definitionOfDone,
    "",
    "Safety",
    detail.security,
    "Ask before any action that needs approval.",
  ].filter((part) => part !== undefined).join("\n").trim();
}

export function composeSoul(instructions: string, tools: readonly GalleryToolInput[]): string {
  const cut = instructions.indexOf(TOOLS_MARK);
  const head = (cut === -1 ? instructions : instructions.slice(0, cut)).trimEnd();
  const lines = tools.map((tool) => `- ${[tool.name, tool.install, tool.versionNotes].filter(Boolean).join(": ")}`);
  const block = lines.length
    ? `${TOOLS_MARK}\nThese are not connected. Ask before you use one.\n${lines.join("\n")}`
    : `${TOOLS_MARK}\nNone selected. Ask before you use an app or an MCP server.`;
  return clipBytes(`${head}\n\n${block}`.trim(), SOUL_BYTES);
}

function playbook(key: string, name: string, summary: string, instructions: string) {
  const text = instructions.trim();
  if (!text) return undefined;
  return {
    key,
    name: oneLine(name, 100) || key,
    summary: oneLine(summary, 300) || name,
    triggers: ["When this job starts"],
    instructions: text.slice(0, 24_000),
  };
}

/** A library package: one preset, no bots, no connections, no approval, no model. */
export function templatePackage(draft: GalleryBotDraft): PackageDocument {
  const soul = composeSoul(draft.instructions, draft.tools);
  const name = oneLine(draft.name, 100);
  const title = oneLine(draft.title, 200);
  const description = oneLine(draft.description, 4_000);
  const workflow = playbook("workflow", `${title} workflow`, draft.description || draft.title, draft.workflow);
  const guide = draft.guide ? playbook("guide", draft.guide.name, draft.guide.summary, draft.guide.instructions) : undefined;
  const playbooks = [workflow, guide].filter((item): item is NonNullable<typeof workflow> => Boolean(item));
  const outputs = draft.outputs.map((item) => oneLine(item, 240)).filter(Boolean).slice(0, 12);
  const toolNote = draft.tools.map((tool) => `- ${tool.name}: ${tool.install}`).join("\n");
  const memory = [
    "These tools are not connected. Ask before you use one.",
    toolNote || "No tool was selected.",
    draft.sourceNote ?? "",
  ].filter(Boolean).join("\n");
  const document = {
    format: "openmaus.package",
    version: 2,
    package: {
      id: `kb-${draft.id}`.slice(0, 80),
      release: /^\d+\.\d+\.\d+$/.test(draft.version) ? draft.version : "1.0.0",
      name: oneLine(title || name, 100) || "Template",
      tagline: oneLine(title || name, 160) || "Template",
      summary: oneLine(draft.description || title || name, 2_000) || "Template",
      notes: oneLine([`AgentStencil ${draft.id}@${draft.version}.`, draft.sourceNote ?? "", "Tools are listed, not connected."].filter(Boolean).join(" "), 4_000),
      category: oneLine(draft.domain, 80) || "general",
      author: { name: "Konrad Kern", url: "https://github.com/buberlo/agent-templates" },
      license: "See NOTICE",
      tags: [draft.domain, draft.category, draft.risk].map((tag) => oneLine(tag, 80)).filter(Boolean).slice(0, 30),
      outcomes: outputs.length ? outputs : ["A finished result for this job"],
      setupMinutes: 10,
      requirements: {
        apps: [],
        capabilities: draft.tools.map((tool) => oneLine(tool.name, 80)).filter(Boolean).slice(0, 20),
      },
      agents: [],
      playbooks: playbooks.length ? playbooks : undefined,
      presets: [{
        key: draft.id,
        name: name || title || "Template",
        description: oneLine(draft.description, 300) || undefined,
        bot: {
          name: name || undefined,
          title: title || undefined,
          description: description || undefined,
          soul,
        },
        playbooks: playbooks.map((item) => item.key),
        seed: { memory: { "MEMORY.md": memory.slice(0, 200_000) } },
      }],
    },
  };
  return parsePackageDocument(document);
}

export function exportPreview(kind: "generic" | "claude" | "cursor", detail: {
  title: string; purpose: string; systemPrompt: string; workflow: string; security: string; pitfalls: string; id: string;
}, tools: readonly GalleryToolInput[]): string {
  if (kind === "generic") {
    return [`ROLE: ${detail.title}`, "", "PURPOSE:", detail.purpose, "", "TOOLS:", ...tools.map((tool) => `- ${tool.name}: ${tool.install}`), "", "INSTRUCTIONS:", detail.systemPrompt, "", "WORKFLOW:", detail.workflow, "", "SAFETY:", detail.security].join("\n").trim();
  }
  if (kind === "cursor") {
    return [`---`, `description: ${detail.title}`, `alwaysApply: false`, `---`, "", `# ${detail.title}`, "", detail.systemPrompt, "", "## Workflow", "", detail.workflow, "", "## Pitfalls", "", detail.pitfalls].join("\n").trim();
  }
  return [`# ${detail.title}`, "", "## Agent instructions", "", detail.systemPrompt, "", "## Workflow", "", detail.workflow, "", "## Security", "", detail.security].join("\n").trim();
}
