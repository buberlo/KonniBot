// Gallery records produced by scripts/template-gallery/update.ts from the pinned
// AgentStencil checkouts. The app loads them lazily; it never bundles the corpus.
import { z } from "zod";

export const GALLERY_RISKS = ["low", "medium", "high"] as const;
export type GalleryRisk = (typeof GALLERY_RISKS)[number];

export const galleryToolSchema = z.object({
  name: z.string().min(1),
  install: z.string(),
  versionNotes: z.string(),
  why: z.string(),
  catalogId: z.string().min(1).optional(),
});
export type GalleryTool = z.infer<typeof galleryToolSchema>;

export const galleryExampleSchema = z.object({
  title: z.string(),
  label: z.string(),
  kind: z.enum(["synthetic", "real-world", "unknown"]),
  body: z.string(),
  sourceUrl: z.string().optional(),
});
export type GalleryExample = z.infer<typeof galleryExampleSchema>;

export const galleryIndexEntrySchema = z.object({
  id: z.string().min(1),
  version: z.string().min(1),
  title: z.string().min(1),
  domain: z.string().min(1),
  category: z.string().min(1),
  tags: z.array(z.string()),
  risk: z.enum(GALLERY_RISKS),
  updated: z.string(),
  purpose: z.string(),
  whenToUse: z.string(),
  workflow: z.string(),
  toolNames: z.array(z.string()),
  targets: z.array(z.string()),
  quality: z.number().min(0).max(1),
  exampleLead: z.string(),
  screenshot: z.string().min(1),
});
export type GalleryIndexEntry = z.infer<typeof galleryIndexEntrySchema>;

export const galleryDetailSchema = galleryIndexEntrySchema.extend({
  inputs: z.array(z.string()),
  outputs: z.array(z.string()),
  toolStack: z.string(),
  systemPrompt: z.string(),
  definitionOfDone: z.string(),
  security: z.string(),
  pitfalls: z.string(),
  examples: z.array(galleryExampleSchema),
  tools: z.array(galleryToolSchema),
  recommendedMcpIds: z.array(z.string()),
  video: z.object({
    youtubeId: z.string().optional(),
    file: z.string().optional(),
    title: z.string(),
  }).optional(),
  sourcePath: z.string(),
});
export type GalleryDetail = z.infer<typeof galleryDetailSchema>;

export const galleryIndexSchema = z.object({ templates: z.array(galleryIndexEntrySchema) });

export const mcpServerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  url: z.string().min(1),
  type: z.string(),
  stars: z.number().nullable(),
  categories: z.array(z.string()),
  auth: z.string(),
  riskNotes: z.string(),
});
export type McpServerRecord = z.infer<typeof mcpServerSchema>;

export const galleryDomainSchema = z.object({
  slug: z.string(),
  title: z.string(),
  overview: z.string(),
  categories: z.array(z.object({
    slug: z.string(),
    title: z.string(),
    summary: z.string(),
    recommended: z.array(z.object({
      name: z.string(),
      type: z.string(),
      url: z.string(),
      use: z.string(),
    })),
  })),
});
export type GalleryDomain = z.infer<typeof galleryDomainSchema>;

export const galleryPackSchema = z.object({
  slug: z.string(),
  title: z.string(),
  templateIds: z.array(z.string()),
});
export type GalleryPack = z.infer<typeof galleryPackSchema>;

export const galleryAdapterSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
});
export type GalleryAdapter = z.infer<typeof galleryAdapterSchema>;

export const galleryUseCaseSchema = z.object({
  id: z.string(),
  agent: z.string(),
  agentLabel: z.string(),
  domain: z.string(),
  title: z.string(),
  templateIds: z.array(z.string()),
});
export type GalleryUseCase = z.infer<typeof galleryUseCaseSchema>;

export const galleryManifestSchema = z.object({
  pin: z.object({
    templates: z.string().min(7),
    web: z.string().min(7),
  }),
  counts: z.object({
    templates: z.number().int().positive(),
    domains: z.number().int().positive(),
    categories: z.number().int().positive(),
    mcp: z.number().int().positive(),
    adapters: z.number().int().positive(),
    packs: z.number().int().positive(),
    useCases: z.number().int().nonnegative(),
  }),
});
export type GalleryManifest = z.infer<typeof galleryManifestSchema>;
