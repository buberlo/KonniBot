// Adapted from aaf-gate by Konrad Kern. Licensed under Apache-2.0.
export const maximumLevels = {
  read: 4, draft: 4, internal_write: 4, unrestricted: 4, status_transition: 3,
  send: 3, publish: 3, review_solicitation: 3, listing_write: 3,
  price_change: 3, ad_spend: 3, purchase: 1, delete_internal: 3, delete_external: 1,
} as const;

export type ToolClass = keyof typeof maximumLevels;
export type Level = 0 | 1 | 2 | 3 | 4;
export type Preset = "balanced" | "read-only" | "pilot-1" | "off";
export type Limit = { windowSeconds: number; maxCalls: number };
export type Policy = {
  preset: Preset;
  allowUnattendedInternalWrites?: boolean;
  levels: Partial<Record<ToolClass, Level>>;
  limits: Partial<Record<ToolClass, Limit>>;
};

export type Decision = {
  outcome: "allow" | "deny" | "needs_approval";
  reason: string;
  toolClass: ToolClass | null;
  level: Level | null;
};

export function presetPolicy(preset: Preset): Policy {
  const levels: Policy["levels"] = { read: 4 };
  const limits: Policy["limits"] = { read: { windowSeconds: 3600, maxCalls: 160 } };
  if (preset === "pilot-1" || preset === "balanced") {
    Object.assign(levels, { draft: 4, internal_write: 4 });
    Object.assign(limits, {
      draft: { windowSeconds: 3600, maxCalls: 40 },
      internal_write: { windowSeconds: 3600, maxCalls: 80 },
    });
  }
  if (preset === "balanced") {
    for (const [name, level] of Object.entries(maximumLevels)) {
      const toolClass = name as ToolClass;
      levels[toolClass] = level;
      limits[toolClass] = { windowSeconds: 3600, maxCalls: 1000 };
    }
  }
  return { preset, levels, limits, ...(preset === "balanced" ? { allowUnattendedInternalWrites: true } : {}) };
}

export function validPolicy(value: unknown): value is Policy {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const { preset, levels, limits, allowUnattendedInternalWrites } = value as Policy;
  if (!["balanced", "read-only", "pilot-1", "off"].includes(preset)) return false;
  if (allowUnattendedInternalWrites !== undefined && typeof allowUnattendedInternalWrites !== "boolean") return false;
  if (!levels || typeof levels !== "object" || Array.isArray(levels)) return false;
  if (!limits || typeof limits !== "object" || Array.isArray(limits)) return false;
  return Object.entries(levels).every(([name, level]) =>
    Object.hasOwn(maximumLevels, name) && Number.isInteger(level) &&
    level >= 0 && level <= maximumLevels[name as ToolClass],
  ) && Object.entries(limits).every(([name, limit]) =>
    Object.hasOwn(maximumLevels, name) && limit &&
    Number.isInteger(limit.windowSeconds) && limit.windowSeconds >= 60 && limit.windowSeconds <= 86400 &&
    Number.isInteger(limit.maxCalls) && limit.maxCalls >= 0 && limit.maxCalls <= 100000,
  );
}

export function decide(
  policy: Policy,
  toolClass: ToolClass | null,
  context: { unattended: boolean; stopped: boolean; used: number },
): Decision {
  const deny = (reason: string, level: Level | null = null): Decision =>
    ({ outcome: "deny", reason, toolClass, level });
  if (context.stopped) return deny("gate_stopped");
  if (!validPolicy(policy)) return deny("invalid_policy");
  if (policy.preset === "off") return { outcome: "allow", reason: "gate_off", toolClass, level: null };
  if (!toolClass || !Object.hasOwn(maximumLevels, toolClass)) return deny("action_class_unknown");
  const unattendedAllowed = toolClass === "read" || toolClass === "draft" ||
    ((toolClass === "internal_write" || toolClass === "unrestricted") &&
      policy.preset === "balanced" && policy.allowUnattendedInternalWrites === true);
  const cap = context.unattended && !unattendedAllowed ? 2 : 4;
  const level = Math.min(cap, maximumLevels[toolClass], policy.levels[toolClass] ?? 0) as Level;
  if (level < 3) return deny(`level_L${level}`, level);
  const limit = policy.limits[toolClass];
  if (!limit) return deny("budget_unconfigured", level);
  if (context.used >= limit.maxCalls) return deny("budget_exceeded", level);
  if (level === 3) return { outcome: "needs_approval", reason: "approval_required", toolClass, level };
  return { outcome: "allow", reason: "ok", toolClass, level };
}

export function classify(mapping: Readonly<Record<string, ToolClass>>, tool: string, action: string): ToolClass | null {
  const exact = `${tool}:${action}`;
  const wildcard = `${tool}:*`;
  if (Object.hasOwn(mapping, exact)) return mapping[exact];
  return Object.hasOwn(mapping, wildcard) ? mapping[wildcard] : null;
}
