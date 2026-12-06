import {
  EMPTY_ACTIVITY, forgetSignal, latestPrompt, parseActivity, rememberRun, rememberSchedule, rememberSignal, runsFor, scheduleDue, signalFor,
  type TemplateActivity, type TemplateRun, type TemplateSchedule, type TemplateSignal,
} from "../../shared/template-activity.ts";

const KEY = "konnibot.gallery.activity";

function read(): TemplateActivity {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? parseActivity(JSON.parse(raw)) : EMPTY_ACTIVITY;
  } catch {
    return EMPTY_ACTIVITY;
  }
}

function write(activity: TemplateActivity): TemplateActivity {
  try { localStorage.setItem(KEY, JSON.stringify(activity)); } catch { /* a private window can refuse storage */ }
  return activity;
}

export function loadActivity(): TemplateActivity {
  return read();
}

export function recordTemplateRun(run: Omit<TemplateRun, "id" | "at"> & { id?: string; at?: string }): TemplateActivity {
  const next: TemplateRun = { ...run, id: run.id ?? newId("run"), at: run.at ?? new Date().toISOString() };
  return write(rememberRun(read(), next));
}

export function recordTemplateSignal(templateId: string, worksWell: boolean | null): TemplateActivity {
  const current = read();
  if (worksWell === null) return write(forgetSignal(current, templateId));
  const signal: TemplateSignal = { templateId, worksWell, at: new Date().toISOString() };
  return write(rememberSignal(current, signal));
}

export function recordTemplateSchedule(schedule: TemplateSchedule | null, templateId: string): TemplateActivity {
  const current = read();
  if (!schedule) return write({ ...current, schedules: current.schedules.filter((item) => item.templateId !== templateId) });
  return write(rememberSchedule(current, schedule));
}

export function armSchedule(templateId: string, at = new Date().toISOString()): TemplateActivity {
  const current = read();
  const schedule = current.schedules.find((item) => item.templateId === templateId);
  if (!schedule) return current;
  return write(rememberSchedule(current, { ...schedule, armedAt: at }));
}

export function dueTemplateIds(now = Date.now()): string[] {
  return read().schedules.filter((schedule) => scheduleDue(schedule, now)).map((schedule) => schedule.templateId);
}

export { latestPrompt, runsFor, signalFor };

function newId(prefix: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return `${prefix}-${[...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}
