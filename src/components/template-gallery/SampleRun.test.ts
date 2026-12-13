// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { setLocale, t } from "@/lib/i18n";
import { SampleRun } from "./SampleRun";
import { TemplateDesk } from "./TemplateDesk";
import { EMPTY_ACTIVITY } from "../../../shared/template-activity.ts";
import { sampleTemplate } from "../../../shared/template-sample.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement;
let root: Root | null = null;

beforeEach(() => {
  setLocale("en");
  localStorage.clear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root?.unmount());
  host.remove();
});

it("runs the welcome brief on this computer without a sign-in", async () => {
  await act(async () => { root!.render(createElement(SampleRun)); });
  const input = host.querySelector("input") as HTMLInputElement;
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    setValue.call(input, "a quieter inbox");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => { host.querySelector("button")!.click(); });
  expect(host.querySelector("[data-sample-result]")?.textContent).toContain("Brief: a quieter inbox");
  expect(localStorage.getItem("konnibot.gallery.activity")).toContain("konni-welcome-brief");
});

it("shows a quality miss and saves a repeat", async () => {
  const detail = { ...sampleTemplate(), inputs: [] };
  const saved: unknown[] = [];
  await act(async () => {
    root!.render(createElement(TemplateDesk, {
      detail,
      activity: EMPTY_ACTIVITY,
      onSignal: () => {},
      onSchedule: (schedule) => { saved.push(schedule); },
      onRerun: () => {},
      onArm: () => {},
    }));
  });
  expect(host.querySelector("[data-quality-issue='missing-inputs']")?.textContent).toContain("inputs");
  const field = host.querySelector("input") as HTMLInputElement;
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    setValue.call(field, "not a cron");
    field.dispatchEvent(new Event("input", { bubbles: true }));
    [...host.querySelectorAll("button")].find((button) => button.textContent === "Save schedule")!.click();
  });
  expect(host.querySelector("[role=alert]")?.textContent).toContain("five cron fields");
  await act(async () => {
    setValue.call(field, "0 9 * * 1");
    field.dispatchEvent(new Event("input", { bubbles: true }));
    [...host.querySelectorAll("button")].find((button) => button.textContent === "Save schedule")!.click();
  });
  expect(saved[0]).toMatchObject({ templateId: detail.id, expression: "0 9 * * 1", enabled: true });
});

it("labels failed template preparation and lets the user reuse the prompt", async () => {
  const detail = sampleTemplate();
  const rerun = vi.fn();
  await act(async () => {
    root!.render(createElement(TemplateDesk, {
      detail,
      activity: {
        ...EMPTY_ACTIVITY,
        runs: [{ id: "failed", templateId: detail.id, title: detail.title, at: "2026-12-06T12:00:00Z",
          prompt: "Try the brief again", status: "failed", summary: "" }],
      },
      onSignal: () => {},
      onSchedule: () => {},
      onRerun: rerun,
      onArm: () => {},
    }));
  });
  expect(host.textContent).toContain("Setup failed");
  await act(async () => {
    [...host.querySelectorAll("button")].find((button) => button.textContent === t("gallery.rerun"))!.click();
  });
  expect(rerun).toHaveBeenCalledWith("Try the brief again");
});
