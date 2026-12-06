import { useState } from "react";
import { t } from "@/lib/i18n";
import { runSample, SAMPLE_TEMPLATE_ID, sampleTemplate } from "../../../shared/template-sample.ts";
import { recordTemplateRun } from "@/lib/template-activity-store";
import { inputCls } from "../bot-settings/field";

/** One successful template run before any sign-in: a brief written on this computer. */
export function SampleRun({ compact = false }: { compact?: boolean }) {
  const [prompt, setPrompt] = useState("");
  const [summary, setSummary] = useState("");
  const run = () => {
    const result = runSample(prompt);
    recordTemplateRun({ templateId: SAMPLE_TEMPLATE_ID, title: sampleTemplate().title, prompt: prompt.trim(), status: "ok", summary: result.summary });
    setSummary(result.summary);
  };
  return <section data-sample-run="" className={compact ? "rounded-xl border border-hairline/40 px-3 py-3" : "mt-6 w-full max-w-[420px] rounded-xl border border-hairline/40 px-4 py-3 text-left"}>
    <h2 className="text-[14px] font-medium text-ink">{t("onboarding.sample.title")}</h2>
    <p className="mt-1 text-[13px] leading-5 text-ink-secondary">{t("onboarding.sample.body")}</p>
    <label className="mt-3 block text-[13px] text-ink-secondary" htmlFor="konni-sample-prompt">{t("onboarding.sample.prompt")}
      <input id="konni-sample-prompt" className={`${inputCls} mt-1.5`} value={prompt} placeholder={t("onboarding.sample.placeholder")} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); run(); } }} />
    </label>
    <button type="button" className="ui-button ui-button-primary mt-3" onClick={run}>{summary ? t("onboarding.sample.again") : t("onboarding.sample.run")}</button>
    {summary && <p role="status" data-sample-result="" className="mt-3 whitespace-pre-wrap text-[13px] leading-5 text-ink">{summary}</p>}
  </section>;
}
