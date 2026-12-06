import { afterEach, expect, it, vi } from "vitest";
import { templatePackage } from "../../shared/template-gallery-package.ts";
import { readTemplateFile, readTemplateUrl } from "./template-import";

const packageText = JSON.stringify(templatePackage({
  id: "notes", version: "1.0.0", title: "Notes", name: "Notes", description: "Summarize notes.",
  instructions: "Read the notes.", domain: "office-documents", category: "notes",
  risk: "low", outputs: [], tools: [], workflow: "",
}));

afterEach(() => vi.unstubAllGlobals());

it("loads the same preset from a file or an HTTPS response", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(packageText));
  vi.stubGlobal("fetch", fetch);
  expect(await readTemplateFile(new Blob([packageText]))).toMatchObject({ name: "Notes" });
  expect(await readTemplateUrl("https://example.com/notes.json")).toMatchObject({ name: "Notes" });
  expect(fetch).toHaveBeenCalledWith("https://example.com/notes.json", expect.objectContaining({ credentials: "omit" }));
});

it("stops oversized downloads even when no length is declared", async () => {
  const cancel = vi.fn();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(new ReadableStream({
    start(controller) { controller.enqueue(new Uint8Array(1_000_001)); },
    cancel,
  }))));
  await expect(readTemplateUrl("https://example.com/large.json")).rejects.toThrow("too large");
  expect(cancel).toHaveBeenCalled();
  await expect(readTemplateFile(new Blob([new Uint8Array(1_000_001)]))).rejects.toThrow("too large");
});
