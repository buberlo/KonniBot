import { describe, expect, it } from "vitest";
import {
  EMPTY_ACTIVITY, latestPrompt, parseShareDocument, rememberRun, rememberSchedule, rememberSignal, scheduleDue, scheduleProblem, shareDocument, shareFileName, shareLink,
} from "./template-activity.ts";
import { runSample, SAMPLE_TEMPLATE_ID, sampleTemplate } from "./template-sample.ts";

const run = {
  id: "run-1",
  templateId: "brief",
  title: "Brief",
  prompt: "Write the weekly note",
  at: "2026-12-06T09:00:00.000Z",
  status: "ok" as const,
  summary: "Started",
};

describe("template activity", () => {
  it("keeps the newest run first and offers that prompt again", () => {
    const activity = rememberRun(rememberRun(EMPTY_ACTIVITY, run), { ...run, id: "run-2", prompt: "Write it shorter", at: "2026-12-06T10:00:00.000Z" });
    expect(latestPrompt(activity, "brief")).toBe("Write it shorter");
    expect(activity.runs).toHaveLength(2);
  });

  it("keeps one works-well vote per template", () => {
    const up = rememberSignal(EMPTY_ACTIVITY, { templateId: "brief", worksWell: true, at: "2026-12-06T09:00:00.000Z" });
    const down = rememberSignal(up, { templateId: "brief", worksWell: false, at: "2026-12-06T10:00:00.000Z" });
    expect(down.signals).toEqual([{ templateId: "brief", worksWell: false, at: "2026-12-06T10:00:00.000Z" }]);
  });

  it("rejects a schedule that is not five cron fields and notices when one is due", () => {
    expect(scheduleProblem("every day")).toMatch(/five fields/i);
    expect(scheduleProblem("0 9 * * 1")).toBeNull();
    const schedule = { templateId: "brief", expression: "0 9 * * *", timeZone: "UTC", enabled: true, armedAt: "2026-01-01T00:00:00.000Z" };
    const saved = rememberSchedule(EMPTY_ACTIVITY, schedule);
    expect(scheduleDue(saved.schedules[0]!, Date.parse("2026-01-02T10:00:00.000Z"))).toBe(true);
    expect(scheduleDue({ ...schedule, armedAt: "2026-01-02T10:00:00.000Z" }, Date.parse("2026-01-02T10:00:00.000Z"))).toBe(false);
    expect(scheduleDue({ ...schedule, enabled: false }, Date.parse("2026-01-02T10:00:00.000Z"))).toBe(false);
  });

  it("shares a template as a file document and a link", () => {
    const file = shareDocument(sampleTemplate());
    expect(file.format).toBe("konnibot-template");
    expect(parseShareDocument(file)?.id).toBe(SAMPLE_TEMPLATE_ID);
    expect(parseShareDocument({ format: "konnibot-template", version: 2 })).toBeNull();
    expect(shareFileName(SAMPLE_TEMPLATE_ID)).toBe("konni-welcome-brief.konnibot-template.json");
    expect(shareLink(SAMPLE_TEMPLATE_ID)).toBe("https://github.com/buberlo/KonniBot#template=konni-welcome-brief");
  });
});

describe("sample template", () => {
  it("writes a brief from the sentence and needs no tools", () => {
    expect(sampleTemplate().tools).toEqual([]);
    expect(runSample("  a quieter inbox  ").summary).toContain("Brief: a quieter inbox");
    expect(runSample("   ").summary).toContain("a first week with KonniBot");
  });
});
