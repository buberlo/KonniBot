// @vitest-environment happy-dom
import { beforeEach, expect, it } from "vitest";
import { crashLogText, installCrashLog, readCrashes, rememberCrash } from "./local-log";

beforeEach(() => localStorage.clear());

it("keeps a short local note when the window reports an error", () => {
  rememberCrash("  gallery failed to paint  ", "2026-12-06T12:00:00.000Z");
  expect(readCrashes()).toEqual([{ at: "2026-12-06T12:00:00.000Z", message: "gallery failed to paint" }]);
  expect(crashLogText(readCrashes())).toBe("2026-12-06T12:00:00.000Z gallery failed to paint");
});

it("captures rejected promises without recording their payload", () => {
  const stop = installCrashLog();
  try {
    window.dispatchEvent(Object.assign(new Event("unhandledrejection"), { reason: new Error("private payload") }));
    expect(readCrashes()).toMatchObject([{ message: "Unhandled promise rejection" }]);
  } finally {
    stop();
  }
});
