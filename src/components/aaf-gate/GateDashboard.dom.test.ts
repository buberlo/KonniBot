// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { setLocale } from "@/lib/i18n";
import { GateDashboard } from "./GateDashboard";
import { presetPolicy } from "../../../shared/aaf-gate/policy";
import type { GateCommand, GateStatus } from "../../../shared/aaf-gate/wire";

it("operates the stop switch and displays verified audit integrity", async () => {
  setLocale("en");
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const state: GateStatus = {
    policy: presetPolicy("balanced"), bots: [{ id: "scout", name: "Scout" }],
    stopped: false, globallyStopped: false, meters: [], events: [],
  };
  const fetchFixture = vi.fn(async (_path: string, init?: RequestInit) => {
    const command: GateCommand | undefined = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (command?.operation === "stop") {
      state.stopped = command.stopped;
      state.globallyStopped = command.stopped;
      return Response.json({ ok: true });
    }
    if (command?.operation === "verify") return Response.json({ ok: true, count: 4, firstBreak: null });
    return Response.json(state);
  });
  vi.stubGlobal("fetch", fetchFixture);
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(GateDashboard, { onClose: vi.fn() })));
    const toggle = () => document.querySelector<HTMLButtonElement>('[role="switch"]')!;
    expect(toggle().getAttribute("aria-checked")).toBe("false");
    await act(async () => toggle().click());
    expect(toggle().getAttribute("aria-checked")).toBe("true");
    const verify = Array.from(document.querySelectorAll("button")).find((button) => button.textContent === "Verify chain");
    expect(verify).toBeDefined();
    await act(async () => verify?.click());
    expect(document.body.textContent).toContain("Chain verified for 4 events.");
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
