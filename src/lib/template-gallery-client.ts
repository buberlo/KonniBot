import { serverFetch } from "@/lib/relay-server";
import {
  galleryAdapterSchema, galleryDetailSchema, galleryDomainSchema, galleryIndexSchema, galleryManifestSchema, galleryPackSchema, galleryUseCaseSchema, mcpServerSchema,
  type GalleryAdapter, type GalleryDetail, type GalleryDomain, type GalleryIndexEntry, type GalleryManifest, type GalleryPack, type GalleryUseCase, type McpServerRecord,
} from "../../shared/template-gallery.ts";

async function loadJson(path: string): Promise<unknown> {
  const response = await serverFetch(path);
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

function cachedGalleryLoad<T>(load: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | undefined;
  return () => pending ??= load().catch((error: unknown) => {
    pending = undefined;
    throw error;
  });
}

export const loadGalleryIndex = cachedGalleryLoad(async (): Promise<GalleryIndexEntry[]> =>
  galleryIndexSchema.parse(await loadJson("/template-gallery/index.json")).templates);
export const loadGalleryDomains = cachedGalleryLoad(async (): Promise<GalleryDomain[]> =>
  galleryDomainSchema.array().parse(await loadJson("/template-gallery/domains.json")));
export const loadGalleryPacks = cachedGalleryLoad(async (): Promise<GalleryPack[]> =>
  galleryPackSchema.array().parse(await loadJson("/template-gallery/packs.json")));
export const loadGalleryUseCases = cachedGalleryLoad(async (): Promise<GalleryUseCase[]> =>
  galleryUseCaseSchema.array().parse(await loadJson("/template-gallery/use-cases.json")));
export const loadGalleryAdapters = cachedGalleryLoad(async (): Promise<GalleryAdapter[]> =>
  galleryAdapterSchema.array().parse(await loadJson("/template-gallery/adapters.json")));
export const loadMcpCatalog = cachedGalleryLoad(async (): Promise<McpServerRecord[]> => {
  const body = await loadJson("/template-gallery/mcp.json") as { servers: unknown };
  return mcpServerSchema.array().parse(body.servers);
});

export function loadGalleryDetail(id: string): Promise<GalleryDetail> {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) return Promise.reject(new Error("Unknown template"));
  return loadJson(`/template-gallery/templates/${id}.json`).then((body) => galleryDetailSchema.parse(body));
}

export function loadGalleryManifest(): Promise<GalleryManifest> {
  return loadJson("/template-gallery/manifest.json").then((body) => galleryManifestSchema.parse(body));
}

export function loadSourceUrls(): Promise<string[]> {
  return loadJson("/template-gallery/sources.json").then((body) => (body as { urls: string[] }).urls);
}
