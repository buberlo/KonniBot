import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { galleryDetailSchema, galleryIndexSchema } from "../shared/template-gallery.ts";
import { exportPack, exportTemplate, isHarnessTarget, type HarnessTarget, type HarnessTemplate } from "../shared/template-harness-export.ts";

export function galleryRoot(): string {
  return join(dirname(fileURLToPath(import.meta.url)), "../public/template-gallery");
}

export function templateFromDetail(value: unknown): HarnessTemplate {
  const detail = galleryDetailSchema.parse(value);
  return {
    id: detail.id,
    title: detail.title,
    purpose: detail.purpose,
    systemPrompt: detail.systemPrompt,
    workflow: detail.workflow,
    inputs: detail.inputs,
    outputs: detail.outputs,
    security: detail.security,
    tools: detail.tools.map((tool) => ({ name: tool.name, why: tool.why })),
  };
}

function readJson(root: string, path: string): unknown {
  return JSON.parse(readFileSync(join(root, path), "utf8"));
}

function loadOne(root: string, id: string): HarnessTemplate {
  return templateFromDetail(readJson(root, `templates/${id}.json`));
}

export function runTemplatesCli(argv: string[], root = galleryRoot(), write: (line: string) => void = (line) => process.stdout.write(`${line}\n`), fail: (line: string) => void = (line) => process.stderr.write(`${line}\n`)): number {
  const [command, ...rest] = argv;
  if (!command || command === "help" || command === "--help") {
    write("konnibot templates list [--query text]");
    write("konnibot templates show <id>");
    write("konnibot templates export --target claude|codex|cursor|opencode|hermes|generic <id> [--pack] [--out dir] [--force]");
    return command ? 0 : 1;
  }
  if (command === "list") {
    const query = rest[0] === "--query" ? (rest[1] ?? "") : "";
    const index = galleryIndexSchema.parse(readJson(root, "index.json"));
    const needle = query.trim().toLowerCase();
    for (const entry of index.templates) {
      if (needle && !`${entry.id} ${entry.title} ${entry.purpose}`.toLowerCase().includes(needle)) continue;
      write(`${entry.id}\t${entry.title}`);
    }
    return 0;
  }
  if (command === "show") {
    const id = rest[0];
    if (!id) { fail("Missing template id."); return 1; }
    write(JSON.stringify(loadOne(root, id), null, 2));
    return 0;
  }
  if (command === "export") {
    let target: HarnessTarget | "" = "";
    let id = "";
    let out = "";
    let pack = false;
    let force = false;
    for (let index = 0; index < rest.length; index += 1) {
      const arg = rest[index] ?? "";
      if (arg === "--target") { const value = rest[++index] ?? ""; if (!isHarnessTarget(value)) { fail(`Unknown target ${value}`); return 1; } target = value; }
      else if (arg === "--out") out = rest[++index] ?? "";
      else if (arg === "--pack") pack = true;
      else if (arg === "--force") force = true;
      else if (!arg.startsWith("--")) id = arg;
    }
    if (!target || !id) { fail("export needs --target and an id."); return 1; }
    const index = galleryIndexSchema.parse(readJson(root, "index.json"));
    const ids = pack ? (index.templates.find((entry) => entry.id === id) ? [id] : []) : [id];
    const packIds = pack
      ? JSON.parse(readFileSync(join(root, "packs.json"), "utf8")) as { slug: string; templateIds: string[] }[]
      : [];
    const chosen = pack ? (packIds.find((item) => item.slug === id)?.templateIds ?? ids) : ids;
    if (!chosen.length) { fail(`No template ${id}`); return 1; }
    const templates = chosen.map((item) => loadOne(root, item));
    const rendered = templates.length > 1 || pack ? exportPack(templates, target) : exportTemplate(templates[0]!, target);
    if (!out) {
      write(JSON.stringify(rendered, null, 2));
      return 0;
    }
    const conflicts: string[] = [];
    for (const file of rendered.files) {
      const path = join(out, file.path);
      if (existsSync(path) && readFileSync(path, "utf8") !== file.contents) conflicts.push(file.path);
    }
    if (conflicts.length && !force) {
      fail(`These files differ. Pass --force to overwrite:\n${conflicts.join("\n")}`);
      return 2;
    }
    for (const file of rendered.files) {
      const path = join(out, file.path);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, file.contents);
    }
    for (const tool of rendered.tools.filter((item) => item.status === "unsupported")) fail(`not provided: ${tool.name}`);
    write(`Wrote ${rendered.files.length} files to ${out}`);
    return 0;
  }
  fail(`Unknown command ${command}`);
  return 1;
}

const invoked = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (invoked) process.exit(runTemplatesCli(process.argv.slice(2)));
