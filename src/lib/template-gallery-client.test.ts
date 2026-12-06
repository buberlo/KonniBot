import { afterEach, expect, it, vi } from "vitest";
import { loadGalleryUseCases } from "./template-gallery-client";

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
