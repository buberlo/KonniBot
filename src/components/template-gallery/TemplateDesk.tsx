import { useState } from "react";
import { t } from "@/lib/i18n";
import { copyText } from "@/lib/copy-text";
import { inputCls } from "../bot-settings/field";
import { lintTemplate } from "../../../shared/template-quality.ts";
import { nextRunAt, scheduleDue, scheduleProblem, shareDocument, shareFileName, shareLink, type TemplateActivity, type TemplateSchedule } from "../../../shared/template-activity.ts";
import type { GalleryDetail } from "../../../shared/template-gallery.ts";

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** Quality, local runs, a works-well vote, a file or link to share, and a repeat. */
export function TemplateDesk(props: {
  detail: Pick<GalleryDetail, "id" | "title" | "purpose" | "workflow" | "inputs" | "outputs" | "tools" | "systemPrompt" | "security" | "risk" | "examples">;
  activity: TemplateActivity;
  onSignal: (worksWell: boolean | null) => void;
  onSchedule: (schedule: TemplateSchedule | null) => void;
  onRerun: (prompt: string) => void;
  onArm: () => void;
}) {
  const issues = lintTemplate(props.detail);
  const runs = props.activity.runs.filter((run) => run.templateId === props.detail.id);
  const signal = props.activity.signals.find((item) => item.templateId === props.detail.id) ?? null;
  const schedule = props.activity.schedules.find((item) => item.templateId === props.detail.id) ?? null;
  const [expression, setExpression] = useState(schedule?.expression ?? "0 9 * * 1");
  const [scheduleError, setScheduleError] = useState("");
  const [copied, setCopied] = useState(false);
  const due = schedule ? scheduleDue(schedule, Date.now()) : false;
  const upcoming = schedule ? nextRunAt(schedule, Date.now()) : null;
  const saveSchedule = () => {
    const problem = scheduleProblem(expression);
    if (problem) { setScheduleError(t("gallery.scheduleInvalid")); return; }
    setScheduleError("");
    props.onSchedule({ templateId: props.detail.id, expression: expression.trim().replace(/\s+/g, " "), timeZone: "UTC", enabled: true, armedAt: new Date().toISOString() });
  };
  return <section data-template-desk="" className="space-y-4 rounded-xl border border-hairline/40 px-3 py-3">
    <div>
      <h4 className="text-[13px] font-medium text-ink">{t("gallery.qualityTitle")}</h4>
      {issues.length === 0 ? <p className="mt-1 text-[13px] text-ink-secondary">{t("gallery.qualityClear")}</p> : <ul className="mt-2 space-y-1">
        {issues.map((issue) => <li key={`${issue.code}-${issue.path}`} className="text-[13px] text-ink-secondary" data-quality-issue={issue.code}>{issue.message}</li>)}
      </ul>}
    </div>
    <div className="flex flex-wrap gap-2" role="group" aria-label={t("gallery.worksWell")}>
      <button type="button" className="ui-button" aria-pressed={signal?.worksWell === true} onClick={() => props.onSignal(signal?.worksWell === true ? null : true)}>{t("gallery.worksWell")}</button>
      <button type="button" className="ui-button" aria-pressed={signal?.worksWell === false} onClick={() => props.onSignal(signal?.worksWell === false ? null : false)}>{t("gallery.worksPoorly")}</button>
    </div>
    <div>
      <h4 className="text-[13px] font-medium text-ink">{t("gallery.runsTitle")}</h4>
      {runs.length === 0 ? <p className="mt-1 text-[13px] text-ink-tertiary">{t("gallery.runsEmpty")}</p> : <ul className="mt-2 space-y-2">
        {runs.slice(0, 5).map((run) => <li key={run.id} className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-secondary">
          <span>{run.title}{run.status === "failed" && <span className="ml-2 text-danger">{t("gallery.setupFailed")}</span>}</span>
          <button type="button" className="ui-button" onClick={() => props.onRerun(run.prompt)}>{t("gallery.rerun")}</button>
        </li>)}
      </ul>}
    </div>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="ui-button" onClick={() => download(shareFileName(props.detail.id), JSON.stringify(shareDocument(props.detail), null, 2))}>{t("gallery.shareFile")}</button>
      <button type="button" className="ui-button" onClick={() => { void copyText(shareLink(props.detail.id)).then((result) => setCopied(result === "copied")); }}>{copied ? t("gallery.shareCopied") : t("gallery.shareLink")}</button>
    </div>
    <div>
      <h4 id={`schedule-label-${props.detail.id}`} className="text-[13px] font-medium text-ink">{t("gallery.scheduleTitle")}</h4>
      <input id={`schedule-${props.detail.id}`} aria-labelledby={`schedule-label-${props.detail.id}`} className={`${inputCls} mt-1.5`} value={expression} aria-invalid={scheduleError ? true : undefined} onChange={(event) => setExpression(event.target.value)} />
      {scheduleError && <p role="alert" className="mt-1 text-[13px] text-danger">{scheduleError}</p>}
      {upcoming !== null && <p className="mt-1 text-[12px] text-ink-tertiary">{t("gallery.scheduleNext", { when: new Date(upcoming).toISOString().slice(0, 16).replace("T", " ") })}</p>}
      {due && <p role="status" className="mt-1 text-[13px] text-ink">{t("gallery.scheduleDue")}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className="ui-button" onClick={saveSchedule}>{t("gallery.scheduleSave")}</button>
        {schedule && <button type="button" className="ui-button" onClick={() => props.onSchedule(null)}>{t("gallery.scheduleOff")}</button>}
        {due && <button type="button" className="ui-button ui-button-primary" onClick={props.onArm}>{t("gallery.rerun")}</button>}
      </div>
    </div>
  </section>;
}
