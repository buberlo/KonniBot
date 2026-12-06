// Photographs the running gallery renderer for the marketing site.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { openHeadlessChrome } from "./testing/headless-chrome.ts";

const SHOTS = [
  ["gallery.png", "/gallery-shots.html?shot=gallery", "[data-template-gallery] [data-gallery-ask]"],
  ["job-box.png", "/gallery-shots.html?shot=job&ask=write%20a%20newsletter", "[data-gallery-match]"],
  ["provider-mode.png", "/gallery-shots.html?shot=provider", "[data-template-provider]"],
  ["export-dialog.png", "/gallery-shots.html?shot=export&id=tech-docs-workflow", "[data-harness-export]"],
  ["plan-card.png", "/gallery-shots.html?shot=plan&id=tech-docs-workflow", "[data-gallery-plan]"],
];

export async function captureGalleryShots(origin = "http://127.0.0.1:5199", out = "site/public/screenshots") {
  mkdirSync(resolve(out), { recursive: true });
  const profile = mkdtempSync(join(tmpdir(), "konni-gallery-shots-"));
  const page = await openHeadlessChrome(profile);
  const files = [];
  try {
    await page.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    for (const [name, path, wait] of SHOTS) {
      const url = new URL(path, origin).href;
      const went = await page.send("Page.navigate", { url });
      if (went.errorText) throw new Error(`${url} did not load: ${went.errorText}`);
      await page.until(`document.readyState === "complete" && document.querySelector(${JSON.stringify(wait)})`, 30_000);
      await page.evaluate("document.fonts.ready.then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))");
      await delay(400);
      const png = await page.capture();
      const file = join(out, name);
      writeFileSync(resolve(file), png);
      files.push(file);
    }
  } finally {
    await Promise.race([page.send("Browser.close").catch(() => undefined), delay(5_000)]);
    page.close();
  }
  return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = await captureGalleryShots();
  for (const file of files) console.log(file);
}
