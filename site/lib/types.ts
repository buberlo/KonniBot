export interface RankEntry {
  id: string;
  version: string;
  title: string;
  domain: string;
  category: string;
  tags: string[];
  risk: string;
  updated: string;
  purpose: string;
  whenToUse: string;
  workflow: string;
  toolNames: string[];
  targets: string[];
  quality: number;
  screenshot?: string;
  mcpIds?: string[];
  packSlugs?: string[];
  setupNeeded?: boolean;
}

export interface RankedTemplate {
  entry: RankEntry;
  why: string;
  score: number;
}

export interface UseCaseRef {
  title: string;
  domain: string;
  templateIds: readonly string[];
}

export interface DomainCategory {
  slug: string;
  title: string;
  summary: string;
}

export interface DomainRecord {
  slug: string;
  title: string;
  overview: string;
  categories: DomainCategory[];
}

export interface PackRecord {
  slug: string;
  title: string;
  templateIds: string[];
}

export interface McpRecord {
  id: string;
  name: string;
  url: string;
  type: string;
  stars: number | null;
  categories: string[];
  auth: string;
  riskNotes: string;
}

export interface AdapterRecord {
  id: string;
  title: string;
  body: string;
}

export interface ExampleRecord {
  title: string;
  label: string;
  kind: string;
  body: string;
  sourceUrl?: string;
}

export interface ToolRecord {
  name: string;
  install: string;
  versionNotes: string;
  why: string;
  catalogId?: string;
}

export interface TemplateDetail extends RankEntry {
  inputs: string[];
  outputs: string[];
  toolStack: string;
  systemPrompt: string;
  definitionOfDone: string;
  security: string;
  pitfalls: string;
  examples: ExampleRecord[];
  tools: ToolRecord[];
  recommendedMcpIds: string[];
  sourcePath: string;
}

export interface CatalogCounts {
  templates: number;
  domains: number;
  categories: number;
  mcp: number;
  adapters: number;
  packs: number;
  useCases: number;
}
