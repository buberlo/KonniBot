"use client";

import type { RankEntry, UseCaseRef } from "./types";

export interface SearchBundle {
  templates: RankEntry[];
  useCases: UseCaseRef[];
  domainTitle: Record<string, string>;
  categoryTitle: Record<string, string>;
}

let pending: Promise<SearchBundle> | null = null;
let cached: SearchBundle | null = null;

export function peekSearchIndex(): SearchBundle | null {
  return cached;
}

export function loadSearchIndex(): Promise<SearchBundle> {
  if (cached) return Promise.resolve(cached);
  pending ??= fetch("/search-index.json").then((response) => {
    if (!response.ok) throw new Error("catalog");
    return response.json() as Promise<SearchBundle>;
  }).then((bundle) => {
    cached = bundle;
    return bundle;
  });
  return pending;
}
