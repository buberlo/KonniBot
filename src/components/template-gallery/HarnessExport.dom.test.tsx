// @vitest-environment happy-dom
import { useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vitest";
import { HarnessExport } from "./HarnessExport";

function Fixture() {
  const [open, setOpen] = useState(false);
  return <>
    <button onClick={() => setOpen(true)}>Open export</button>
    {open && <HarnessExport onClose={() => setOpen(false)} templates={[{
      id: "notes", title: "Notes", purpose: "Summarize notes", systemPrompt: "",
      workflow: "", security: "", inputs: [], outputs: [], tools: [],
    }]} />}
  </>;
}

const host = document.createElement("div");
const root = createRoot(host);
afterEach(() => {
  flushSync(() => root.unmount());
  host.remove();
});

it("traps keyboard focus in the export dialog and restores it on Escape", () => {
  document.body.append(host);
  flushSync(() => root.render(<Fixture />));
  const trigger = host.querySelector("button")!;
  trigger.focus();
  flushSync(() => trigger.click());
  const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
  expect(document.activeElement).toBe(dialog);

  const controls = dialog.querySelectorAll("button");
  controls[0]!.focus();
  const key = (name: string, shiftKey = false) =>
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", {
      key: name, shiftKey, bubbles: true, cancelable: true,
    }));
  expect(key("Tab", true)).toBe(false);
  expect(document.activeElement).toBe(controls[controls.length - 1]);
  expect(key("Tab")).toBe(false);
  expect(document.activeElement).toBe(controls[0]);

  flushSync(() => key("Escape"));
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  expect(document.activeElement).toBe(trigger);
});
