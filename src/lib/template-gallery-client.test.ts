import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { loadGalleryDetail, loadGalleryUseCases, loadSourceUrls } from "./template-gallery-client";

afterEach(() => vi.unstubAllGlobals());

it("retries a failed catalog request and shares the recovered result", async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json([]));
  vi.stubGlobal("fetch", fetch);

  await expect(loadGalleryUseCases()).rejects.toThrow("503");
  const retry = loadGalleryUseCases();
  expect(loadGalleryUseCases()).toBe(retry);
  await expect(retry).resolves.toEqual([]);
  expect(loadGalleryUseCases()).toBe(retry);
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("reopens a fetched template during an outage and prefers a fresh version when service returns", async () => {
  const template = JSON.parse(readFileSync("public/template-gallery/templates/academic-workflow.json", "utf8"));
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json(template))
    .mockRejectedValueOnce(new TypeError("offline"))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ ...template, title: "Updated template" }));
  const files = new Map<string, Response>();
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("caches", {
    open: async () => ({
      put: async (path: string, response: Response) => { files.set(path, response); },
      match: async (path: string) => files.get(path)?.clone(),
    }),
  });

  await expect(loadGalleryDetail(template.id)).resolves.toMatchObject({ title: template.title });
  await expect(loadGalleryDetail(template.id)).resolves.toMatchObject({ title: template.title });
  await expect(loadGalleryDetail(template.id)).resolves.toMatchObject({ title: template.title });
  await expect(loadGalleryDetail(template.id)).resolves.toMatchObject({ title: "Updated template" });
  expect(fetch).toHaveBeenCalledTimes(4);
});

it("keeps the online catalog usable when cache storage is unavailable", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ urls: [] })));
  vi.stubGlobal("caches", { open: vi.fn().mockRejectedValue(new Error("storage blocked")) });
  await expect(loadSourceUrls()).resolves.toEqual([]);
});
