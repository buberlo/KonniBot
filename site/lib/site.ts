export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (explicit) return explicit;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export const REPOS = {
  app: "https://github.com/buberlo/KonniBot",
  license: "https://github.com/buberlo/KonniBot/blob/main/LICENSE",
  templates: "https://github.com/buberlo/agent-templates",
  web: "https://github.com/buberlo/agent-templates-web",
} as const;

export function templateSourceUrl(sha: string, sourcePath: string): string {
  return `${REPOS.templates}/blob/${sha}/${sourcePath}`;
}

export function agentLabel(id: string): string {
  const labels: Record<string, string> = {
    hermes: "Hermes",
    grokbot: "Grok Bot",
    openclaw: "OpenClaw",
    "claude-code": "Claude Code",
    codex: "Codex",
    cursor: "Cursor",
    "generic-mcp-agents": "Generic MCP agents",
    generic: "Generic",
  };
  return labels[id] ?? id;
}

export function clipText(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

export function formatDay(iso: string, locale: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === "de" ? "de" : "en", { dateStyle: "medium", timeZone: "UTC" }).format(date);
}
