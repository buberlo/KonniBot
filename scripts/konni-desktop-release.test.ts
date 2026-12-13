import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { applyPlan, classifyArtifact, configForWinArch, macBuilderArgs, stableName, stagePlan } from "./konni-desktop-release.mjs";

describe("desktop release names", () => {
  it("leaves a mac build unsigned until a certificate is set", () => {
    expect(macBuilderArgs({})).toEqual(["-c.mac.identity=null", "-c.mac.hardenedRuntime=false", "-c.dmg.sign=false"]);
    expect(macBuilderArgs({ CSC_LINK: "cert" })).toEqual([]);
  });

  it("copies installers to stable names and keeps the updater files", () => {
    const plan = stagePlan([
      "KonniBot-0.1.194-arm64.dmg",
      "KonniBot-0.1.194-x64.dmg",
      "KonniBot-0.1.194-arm64.zip",
      "latest-mac.yml",
      "KonniBot-0.1.194-x64-setup.exe",
      "KonniBot-0.1.194-arm64-setup.exe",
    ], "mac");
    expect(plan).toContainEqual({ from: "KonniBot-0.1.194-arm64.dmg", to: "KonniBot-mac-arm64.dmg" });
    expect(plan).toContainEqual({ from: "KonniBot-0.1.194-arm64.dmg", to: "KonniBot.dmg" });
    expect(plan).toContainEqual({ from: "KonniBot-0.1.194-x64.dmg", to: "KonniBot-mac-x64.dmg" });
    expect(plan).toContainEqual({ from: "KonniBot-0.1.194-x64.dmg", to: "KonniBot-intel.dmg" });
    expect(plan).toContainEqual({ from: "KonniBot-0.1.194-arm64.zip", to: "KonniBot-mac-arm64.zip" });
    expect(plan).toContainEqual({ from: "latest-mac.yml", to: "latest-mac.yml" });
    expect(stableName(classifyArtifact("KonniBot-0.1.194-x64-setup.exe", "win"))).toBe("KonniBot-win-x64.exe");
    const win = stagePlan(["KonniBot-0.1.194-x64-setup.exe", "KonniBot-0.1.194-arm64-setup.exe", "latest.yml"], "win");
    expect(win).toContainEqual({ from: "KonniBot-0.1.194-x64-setup.exe", to: "KonniBot-win-x64.exe" });
    expect(win).toContainEqual({ from: "KonniBot-0.1.194-x64-setup.exe", to: "KonniBot-setup.exe" });
    expect(win).toContainEqual({ from: "KonniBot-0.1.194-arm64-setup.exe", to: "KonniBot-win-arm64.exe" });
  });

  it("drops Windows native bundles that were not built for arm64", () => {
    const { config, dropped } = configForWinArch({
      win: { extraResources: [
        { from: "dist-native/cloudflared/win32-x64/cloudflared.exe", to: "cloudflared/cloudflared.exe" },
        { from: "dist-native/browser/win32-x64", to: "browser-engine" },
      ] },
    }, "arm64", (from) => from.endsWith("cloudflared.exe"));
    expect(config.win.extraResources).toEqual([{ from: "dist-native/cloudflared/win32-arm64/cloudflared.exe", to: "cloudflared/cloudflared.exe" }]);
    expect(dropped).toEqual(["dist-native/browser/win32-arm64"]);
    expect(config.nsis.artifactName).toBe("KonniBot-${version}-${arch}-setup.${ext}");
    expect(config.directories.output).toBe("release/win-arm64");
  });

  const dirs = [];
  afterEach(() => { for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true }); });

  it("writes each planned name", () => {
    const dir = mkdtempSync(join(tmpdir(), "konni-release-"));
    dirs.push(dir);
    const from = join(dir, "in");
    const to = join(dir, "out");
    mkdirSync(from);
    writeFileSync(join(from, "KonniBot-0.1.194-arm64.dmg"), "dmg");
    applyPlan(from, to, stagePlan(["KonniBot-0.1.194-arm64.dmg"], "mac"));
    expect(readFileSync(join(to, "KonniBot-mac-arm64.dmg"), "utf8")).toBe("dmg");
    expect(readFileSync(join(to, "KonniBot.dmg"), "utf8")).toBe("dmg");
  });
});
