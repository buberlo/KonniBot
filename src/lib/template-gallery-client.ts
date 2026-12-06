import { serverFetch } from "@/lib/relay-server";
import {
  galleryAdapterSchema, galleryDetailSchema, galleryDomainSchema, galleryIndexSchema, galleryManifestSchema, galleryPackSchema, galleryUseCaseSchema, mcpServerSchema,
  type GalleryAdapter, type GalleryDetail, type GalleryDomain, type GalleryIndexEntry, type GalleryManifest, type GalleryPack, type GalleryUseCase, type McpServerRecord,
} from "../../shared/template-gallery.ts";

const OFFLINE_CATALOG = "konnibot-template-gallery-v1";

async function catalogCache(): Promise<Cache | undefined> {
  try {
    return await globalThis.caches?.open(OFFLINE_CATALOG);
  } catch {
    return undefined;
  }
}

async function loadJson<T>(path: string, parse: (body: unknown) => T): Promise<T> {
  const cache = catalogCache();
  const response = await serverFetch(path).catch(() => null);
  if (!response || response.status >= 500) {
    const stored = await (await cache)?.match(path).catch(() => undefined);
    if (stored) return parse(await stored.json());
  }
  if (!response) throw new Error("Template catalog unavailable");
  if (!response.ok) throw new Error(String(response.status));
  const storage = await cache;
  const entry = storage && response.clone();
  const result = parse(await response.json());
  if (storage && entry) void storage.put(path, entry).catch(() => {});
  return result;
}

function cachedGalleryLoad<T>(load: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | undefined;
  return () => pending ??= load().catch((error: unknown) => {
    pending = undefined;
    throw error;
  });
}

export const loadGalleryIndex = cachedGalleryLoad(async (): Promise<GalleryIndexEntry[]> =>
  loadJson("/template-gallery/index.json", (body) => galleryIndexSchema.parse(body).templates));
export const loadGalleryDomains = cachedGalleryLoad(async (): Promise<GalleryDomain[]> =>
  loadJson("/template-gallery/domains.json", (body) => galleryDomainSchema.array().parse(body)));
export const loadGalleryPacks = cachedGalleryLoad(async (): Promise<GalleryPack[]> =>
  loadJson("/template-gallery/packs.json", (body) => galleryPackSchema.array().parse(body)));
export const loadGalleryUseCases = cachedGalleryLoad(async (): Promise<GalleryUseCase[]> =>
  loadJson("/template-gallery/use-cases.json", (body) => galleryUseCaseSchema.array().parse(body)));
export const loadGalleryAdapters = cachedGalleryLoad(async (): Promise<GalleryAdapter[]> =>
  loadJson("/template-gallery/adapters.json", (body) => galleryAdapterSchema.array().parse(body)));
export const loadMcpCatalog = cachedGalleryLoad(async (): Promise<McpServerRecord[]> =>
  loadJson("/template-gallery/mcp.json", (body) => mcpServerSchema.array().parse((body as { servers: unknown }).servers)));

export function loadGalleryDetail(id: string): Promise<GalleryDetail> {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) return Promise.reject(new Error("Unknown template"));
  return loadJson(`/template-gallery/templates/${id}.json`, (body) => galleryDetailSchema.parse(body));
}

export function loadGalleryManifest(): Promise<GalleryManifest> {
  return loadJson("/template-gallery/manifest.json", (body) => galleryManifestSchema.parse(body));
}

export function loadSourceUrls(): Promise<string[]> {
  return loadJson("/template-gallery/sources.json", (body) => {
    const urls = (body as { urls?: unknown })?.urls;
    if (!Array.isArray(urls) || !urls.every((url) => typeof url === "string")) {
      throw new Error("Invalid template source list");
    }
    return urls;
  });
}
