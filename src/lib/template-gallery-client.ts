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

let indexPromise: Promise<GalleryIndexEntry[]> | undefined;
let domainsPromise: Promise<GalleryDomain[]> | undefined;
let packsPromise: Promise<GalleryPack[]> | undefined;
let casesPromise: Promise<GalleryUseCase[]> | undefined;
let adaptersPromise: Promise<GalleryAdapter[]> | undefined;
let mcpPromise: Promise<McpServerRecord[]> | undefined;

export function loadGalleryIndex(): Promise<GalleryIndexEntry[]> {
  indexPromise ??= loadJson("/template-gallery/index.json").then((body) => galleryIndexSchema.parse(body).templates);
  return indexPromise;
}

export function loadGalleryDomains(): Promise<GalleryDomain[]> {
  domainsPromise ??= loadJson("/template-gallery/domains.json").then((body) => galleryDomainSchema.array().parse(body));
  return domainsPromise;
}

export function loadGalleryPacks(): Promise<GalleryPack[]> {
  packsPromise ??= loadJson("/template-gallery/packs.json").then((body) => galleryPackSchema.array().parse(body));
  return packsPromise;
}

export function loadGalleryUseCases(): Promise<GalleryUseCase[]> {
  casesPromise ??= loadJson("/template-gallery/use-cases.json").then((body) => galleryUseCaseSchema.array().parse(body));
  return casesPromise;
}

export function loadGalleryAdapters(): Promise<GalleryAdapter[]> {
  adaptersPromise ??= loadJson("/template-gallery/adapters.json").then((body) => galleryAdapterSchema.array().parse(body));
  return adaptersPromise;
}

export function loadMcpCatalog(): Promise<McpServerRecord[]> {
  mcpPromise ??= loadJson("/template-gallery/mcp.json").then((body) => mcpServerSchema.array().parse((body as { servers: unknown }).servers));
  return mcpPromise;
}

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
