// Stable download names for a tag release, and the unsigned macOS overrides
// used when no signing certificate is configured.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse, stringify } from "yaml";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function macBuilderArgs(env) {
  if (env.CSC_LINK || env.CSC_NAME) return [];
  return ["-c.mac.identity=null", "-c.mac.hardenedRuntime=false", "-c.dmg.sign=false"];
}

export function classifyArtifact(name, platform) {
  if (/^latest(-mac)?\.yml$/.test(name) || name.endsWith(".blockmap")) return { meta: true, name };
  const dmg = /^KonniBot-[\d.]+-(arm64|x64)\.dmg$/.exec(name);
  if (dmg) return { platform: "mac", arch: dmg[1], ext: "dmg" };
  const setup = /^KonniBot-[\d.]+-(arm64|x64)-setup\.exe$/.exec(name);
  if (setup) return { platform: "win", arch: setup[1], ext: "exe" };
  const legacy = /^KonniBot-[\d.]+-setup\.exe$/.exec(name);
  if (legacy) return { platform: "win", arch: "x64", ext: "exe" };
  const zip = /^KonniBot-[\d.]+-(arm64|x64)\.zip$/.exec(name);
  if (zip) return { platform, arch: zip[1], ext: "zip" };
  return null;
}

export function stableName(kind) {
  return `KonniBot-${kind.platform}-${kind.arch}.${kind.ext}`;
}

export function aliases(kind) {
  if (kind.platform === "mac" && kind.arch === "arm64" && kind.ext === "dmg") return ["KonniBot.dmg"];
  if (kind.platform === "mac" && kind.arch === "x64" && kind.ext === "dmg") return ["KonniBot-intel.dmg"];
  if (kind.platform === "win" && kind.arch === "x64" && kind.ext === "exe") return ["KonniBot-setup.exe"];
  return [];
}

/** Versioned updater files stay, and each installer is also copied to a stable name. */
export function stagePlan(names, platform) {
  const plan = [];
  for (const name of names) {
    const kind = classifyArtifact(name, platform);
    if (!kind) continue;
    plan.push({ from: name, to: name });
    if (kind.meta) continue;
    plan.push({ from: name, to: stableName(kind) });
    for (const alias of aliases(kind)) plan.push({ from: name, to: alias });
  }
  return plan;
}

function archPath(from, arch) {
  return from.replaceAll("win32-x64", `win32-${arch}`).replaceAll("${arch}", arch);
}

export function configForWinArch(config, arch, exists) {
  const next = structuredClone(config);
  const resources = Array.isArray(next.win?.extraResources) ? next.win.extraResources : [];
  const dropped = [];
  next.win ??= {};
  next.win.target = [{ target: "nsis", arch: [arch] }, { target: "zip", arch: [arch] }];
  next.win.extraResources = resources.flatMap((item) => {
    if (!item || typeof item.from !== "string") return [item];
    const from = archPath(item.from, arch);
    if (!exists(from)) { dropped.push(from); return []; }
    return [{ ...item, from }];
  });
  next.nsis ??= {};
  next.nsis.artifactName = "KonniBot-${version}-${arch}-setup.${ext}";
  next.directories ??= {};
  next.directories.output = arch === "x64" ? "release" : `release/win-${arch}`;
  return { config: next, dropped };
}

export function applyPlan(fromDir, toDir, plan, copy = copyFileSync) {
  mkdirSync(toDir, { recursive: true });
  for (const item of plan) copy(join(fromDir, item.from), join(toDir, item.to));
}

function run(command, args, env) {
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit", env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function stageDir(directory, platform, dest) {
  if (!existsSync(directory)) return;
  const names = readdirSync(directory).filter((name) => !name.startsWith("."));
  applyPlan(directory, dest, stagePlan(names, platform));
}

function buildMac(env) {
  run("pnpm", ["package:mac", "--", ...macBuilderArgs(env)], env);
  stageDir(join(root, "release"), "mac", join(root, "release", "konni-assets"));
}

function buildWin(env) {
  const dest = join(root, "release", "konni-assets");
  run("pnpm", ["package:win", "--", "-c.nsis.artifactName=KonniBot-${version}-${arch}-setup.${ext}"], { ...env, CSC_IDENTITY_AUTO_DISCOVERY: env.CSC_LINK ? "true" : "false" });
  stageDir(join(root, "release"), "win", dest);
  const base = parse(readFileSync(join(root, "electron-builder.yml"), "utf8"));
  const arm = configForWinArch(base, "arm64", (from) => existsSync(join(root, from)));
  const configPath = join(root, "release", "konni-win-arm64.yml");
  mkdirSync(dirname(configPath), { recursive: true });
  writeFileSync(configPath, stringify(arm.config));
  if (arm.dropped.length) console.log(`Windows arm64 omits missing native bundles:\n${arm.dropped.join("\n")}`);
  run("pnpm", ["exec", "electron-builder", "--win", "--arm64", "--publish", "never", "--config", configPath], env);
  stageDir(join(root, "release", "win-arm64"), "win", dest);
}

const entry = process.argv[1] ? resolve(process.argv[1]) : "";
if (entry === fileURLToPath(import.meta.url)) {
  const [command, platform] = process.argv.slice(2);
  const env = { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: process.env.CSC_LINK || process.env.CSC_NAME ? "true" : "false" };
  if (command === "build" && platform === "mac") buildMac(env);
  else if (command === "build" && platform === "win") buildWin(env);
  else {
    console.error("usage: node scripts/konni-desktop-release.mjs build mac|win");
    process.exit(1);
  }
}
