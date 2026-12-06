import { nextCronRuns, normalizeCronSchedule } from "./routine-schedule.ts";
import type { GalleryDetail } from "./template-gallery.ts";

export interface TemplateRun {
  id: string;
  templateId: string;
  title: string;
  prompt: string;
  at: string;
  status: "ok" | "failed";
  summary: string;
}

export interface TemplateSignal {
  templateId: string;
  worksWell: boolean;
  at: string;
}

export interface TemplateSchedule {
  templateId: string;
  expression: string;
  timeZone: string;
  enabled: boolean;
  armedAt: string | null;
}

export interface TemplateActivity {
  runs: TemplateRun[];
  signals: TemplateSignal[];
  schedules: TemplateSchedule[];
}

export const EMPTY_ACTIVITY: TemplateActivity = { runs: [], signals: [], schedules: [] };

export interface SharedTemplateFile {
  format: "konnibot-template";
  version: 1;
  id: string;
  title: string;
  purpose: string;
  workflow: string;
  inputs: string[];
  outputs: string[];
  tools: { name: string; why: string }[];
}

const SHARE_ORIGIN = "https://github.com/buberlo/KonniBot";

export function rememberRun(activity: TemplateActivity, run: TemplateRun, limit = 40): TemplateActivity {
  return { ...activity, runs: [run, ...activity.runs.filter((item) => item.id !== run.id)].slice(0, limit) };
}

export function runsFor(activity: TemplateActivity, templateId: string): TemplateRun[] {
  return activity.runs.filter((run) => run.templateId === templateId);
}

export function latestPrompt(activity: TemplateActivity, templateId: string): string | null {
  return runsFor(activity, templateId)[0]?.prompt ?? null;
}

export function rememberSignal(activity: TemplateActivity, signal: TemplateSignal): TemplateActivity {
  return { ...activity, signals: [signal, ...activity.signals.filter((item) => item.templateId !== signal.templateId)].slice(0, 80) };
}

export function forgetSignal(activity: TemplateActivity, templateId: string): TemplateActivity {
  return { ...activity, signals: activity.signals.filter((item) => item.templateId !== templateId) };
}

export function signalFor(activity: TemplateActivity, templateId: string): TemplateSignal | null {
  return activity.signals.find((item) => item.templateId === templateId) ?? null;
}

export function scheduleProblem(expression: string, timeZone = "UTC"): string | null {
  try {
    normalizeCronSchedule({ type: "cron", expression, timeZone });
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : "Choose a valid schedule";
  }
}

export function rememberSchedule(activity: TemplateActivity, schedule: TemplateSchedule): TemplateActivity {
  return { ...activity, schedules: [schedule, ...activity.schedules.filter((item) => item.templateId !== schedule.templateId)].slice(0, 40) };
}

export function nextRunAt(schedule: Pick<TemplateSchedule, "expression" | "timeZone">, after: number): number | null {
  try {
    const normalized = normalizeCronSchedule({ type: "cron", expression: schedule.expression, timeZone: schedule.timeZone }, after);
    return nextCronRuns(normalized, after, 1)[0] ?? null;
  } catch {
    return null;
  }
}

/** True when a saved schedule has a fire that is already due and has not been armed past it. */
export function scheduleDue(schedule: TemplateSchedule, now: number): boolean {
  if (!schedule.enabled) return false;
  const cursor = schedule.armedAt ? Date.parse(schedule.armedAt) : now - 1;
  if (!Number.isFinite(cursor)) return false;
  const next = nextRunAt(schedule, cursor);
  return next !== null && next <= now;
}

export function shareDocument(detail: Pick<GalleryDetail, "id" | "title" | "purpose" | "workflow" | "inputs" | "outputs" | "tools">): SharedTemplateFile {
  return {
    format: "konnibot-template",
    version: 1,
    id: detail.id,
    title: detail.title,
    purpose: detail.purpose,
    workflow: detail.workflow,
    inputs: [...detail.inputs],
    outputs: [...detail.outputs],
    tools: detail.tools.map((tool) => ({ name: tool.name, why: tool.why })),
  };
}

export function shareFileName(id: string): string {
  const safe = id.replace(/[^a-z0-9-]+/gi, "-").replace(/^-|-$/g, "") || "template";
  return `${safe}.konnibot-template.json`;
}

export function shareLink(id: string, origin = SHARE_ORIGIN): string {
  const url = new URL(origin);
  url.hash = `template=${encodeURIComponent(id)}`;
  return url.href;
}

export function parseShareDocument(value: unknown): SharedTemplateFile | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Partial<SharedTemplateFile>;
  if (record.format !== "konnibot-template" || record.version !== 1) return null;
  if (typeof record.id !== "string" || !record.id.trim() || typeof record.title !== "string" || !record.title.trim()) return null;
  if (typeof record.purpose !== "string" || typeof record.workflow !== "string") return null;
  if (!Array.isArray(record.inputs) || !record.inputs.every((item) => typeof item === "string")) return null;
  if (!Array.isArray(record.outputs) || !record.outputs.every((item) => typeof item === "string")) return null;
  if (!Array.isArray(record.tools) || !record.tools.every((tool) => tool && typeof tool.name === "string" && typeof tool.why === "string")) return null;
  return {
    format: "konnibot-template",
    version: 1,
    id: record.id,
    title: record.title,
    purpose: record.purpose,
    workflow: record.workflow,
    inputs: record.inputs,
    outputs: record.outputs,
    tools: record.tools.map((tool) => ({ name: tool.name, why: tool.why })),
  };
}

export function parseActivity(value: unknown): TemplateActivity {
  if (!value || typeof value !== "object") return EMPTY_ACTIVITY;
  const record = value as Partial<TemplateActivity>;
  const runs = Array.isArray(record.runs) ? record.runs.filter(isRun) : [];
  const signals = Array.isArray(record.signals) ? record.signals.filter(isSignal) : [];
  const schedules = Array.isArray(record.schedules) ? record.schedules.filter(isSchedule) : [];
  return { runs, signals, schedules };
}

function isRun(value: unknown): value is TemplateRun {
  if (!value || typeof value !== "object") return false;
  const run = value as Partial<TemplateRun>;
  return typeof run.id === "string" && typeof run.templateId === "string" && typeof run.title === "string"
    && typeof run.prompt === "string" && typeof run.at === "string" && (run.status === "ok" || run.status === "failed") && typeof run.summary === "string";
}

function isSignal(value: unknown): value is TemplateSignal {
  if (!value || typeof value !== "object") return false;
  const signal = value as Partial<TemplateSignal>;
  return typeof signal.templateId === "string" && typeof signal.worksWell === "boolean" && typeof signal.at === "string";
}

function isSchedule(value: unknown): value is TemplateSchedule {
  if (!value || typeof value !== "object") return false;
  const schedule = value as Partial<TemplateSchedule>;
  return typeof schedule.templateId === "string" && typeof schedule.expression === "string" && typeof schedule.timeZone === "string"
    && typeof schedule.enabled === "boolean" && (schedule.armedAt === null || typeof schedule.armedAt === "string");
}
