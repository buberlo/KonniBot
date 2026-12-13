import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { instructionsFor, templatePackage } from "../shared/template-gallery-package.ts";
import { galleryDetailSchema } from "../shared/template-gallery.ts";

let home: string;

async function installation() {
  home = mkdtempSync(join(tmpdir(), "omb-gallery-"));
  vi.resetModules();
  vi.stubEnv("HOME", home);
  vi.stubEnv("USERPROFILE", home);
  const { Store } = await import("./store.ts");
  const { RoutineManager } = await import("./routines.ts");
  const skills = await import("./skills.ts");
  const workspace = await import("./workspace.ts");
  const sections = await import("./section-context.ts");
  const presets = await import("./presets.ts");
  const importer = await import("./package-import.ts");
  const store = new Store(() => ({ instanceId: "claude", model: "default-model" }));
  const routines = new RoutineManager({
    file: join(home, "routines.json"),
    botState: (id) => (store.bot(id) && !store.bot(id)!.hidden ? "ready" : "missing"),
    goalState: (groupId, botId) => (store.group(groupId ?? "")?.memberIds.includes(botId) ? "ready" : "missing"),
    createTask: () => null,
    startTurn: async () => {},
  });
  const presetStore = presets.createPresetStore(join(home, "presets.json"));
  const mcp = { servers: {} as Record<string, unknown> };
  const deps = {
    store, routines,
    skills: { install: skills.installSkill, setEnabled: skills.setSkillEnabled, installOrg: skills.installOrgSkill },
    memory: { writeIndex: workspace.writeMemoryFile, writeTopic: workspace.writeMemoryTopic },
    mcp: { servers: () => mcp.servers, refusal: () => undefined, persist: (next: Record<string, unknown>) => { mcp.servers = next; } },
    sections: { writeBrief: (section: string, text: string) => void sections.writeSectionContext(section, text) },
    images: { save: () => "/api/attachments/fixture.png" },
    defaultSelection: () => ({ instanceId: "claude", model: "default-model" }),
    presets: presetStore,
  };
  return { store, presets, importer, presetStore, deps, mcp, workspace };
}

afterEach(async () => {
  const { closeMessageDb } = await import("./message-db.ts");
  closeMessageDb();
  vi.unstubAllEnvs();
  if (home) rmSync(home, { recursive: true, force: true });
});

const detail = (id: string) => galleryDetailSchema.parse(JSON.parse(readFileSync(join(import.meta.dirname, "..", "public", "template-gallery", "templates", `${id}.json`), "utf8")));

describe("using a gallery template", () => {
  it.each(["coding-workflow", "newsletter-workflow", "incident-response-workflow"])("creates a bot from %s without connecting tools", async (id) => {
    const app = await installation();
    const source = detail(id);
    const document = templatePackage({
      id: source.id, version: source.version, title: source.title, name: source.title, description: source.purpose,
      instructions: instructionsFor(source), domain: source.domain, category: source.category, risk: source.risk,
      outputs: source.outputs, tools: source.tools, workflow: source.workflow,
    });
    const imported = app.importer.importPackageDocument(document, { trust: "file", mode: "add" }, app.deps);
    if (imported.alreadyAdded) throw new Error("unexpected");
    expect(imported.connections).toEqual([]);
    expect(app.mcp.servers).toEqual({});
    const resolved = app.presetStore.resolve(imported.presets![0]!.id)!;
    const bot = app.store.createBot({ name: source.title, modelSelection: { instanceId: "claude", model: "default-model" }, soul: document.package.presets![0]!.bot.soul });
    app.presets.applyPresetToBot(bot.id, resolved, { store: app.store, skills: app.deps.skills, memory: app.deps.memory });
    const record = app.store.bot(bot.id)!;
    expect(record.soul).toContain("Needed tools (not connected)");
    expect(app.workspace.readMemoryFile(bot.id).text).toContain("not connected");
    expect(record.installedPackage?.requiredApps).toEqual([]);
    for (const field of ["approvalMode", "autoApprove", "computer", "composio", "mcpServers", "browser"] as const) {
      expect(record).not.toHaveProperty(field);
    }
  });
});
