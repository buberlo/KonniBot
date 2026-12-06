import { useEffect, useId, useState } from "react";
import { t } from "@/lib/i18n";
import type { LocaleKey } from "@/locales";
import { cn } from "@/lib/cn";
import { hasActiveConnection } from "@/lib/connector-status";
import { preloadConnectedApps } from "@/lib/connected-apps";
import { needsConnection } from "../../../shared/template-gallery-rank.ts";
import { estimateRun } from "../../../shared/template-effort.ts";
import { planSteps, riskSentence, templateBadges, type BadgeDifficulty, type BadgeSetup } from "../../../shared/template-gallery-plan.ts";
import { connectionMatch } from "../../../shared/template-gallery-show.ts";
import type { GalleryIndexEntry, GalleryRisk } from "../../../shared/template-gallery.ts";
import { KonniHead } from "../KonniHead";
import { inputCls } from "../bot-settings/field";

export const RISK_KEY: Record<GalleryRisk, LocaleKey> = {
  low: "gallery.risk.low", medium: "gallery.risk.medium", high: "gallery.risk.high",
};

const COST_KEY = { none: "gallery.cost.none", low: "gallery.cost.low", metered: "gallery.cost.metered" } as const satisfies Record<string, LocaleKey>;

const DIFFICULTY_KEY: Record<BadgeDifficulty, LocaleKey> = {
  easy: "gallery.badgeEasy", care: "gallery.badgeCare", careful: "gallery.badgeCareful",
};
const SETUP_KEY: Record<BadgeSetup, LocaleKey> = {
  ready: "gallery.badgeReady", minute: "gallery.badgeMinute", minutes: "gallery.badgeMinutes",
};

export function riskClass(risk: GalleryRisk): string {
  if (risk === "high") return "border-danger/30 bg-danger/10 text-danger";
  if (risk === "medium") return "border-warning/30 bg-warning/10 text-warning";
  return "border-success/30 bg-success/10 text-success";
}

export function useConnectedKeys(): string[] {
  const [keys, setKeys] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    void preloadConnectedApps().then((inventory) => {
      if (!live) return;
      setKeys(Object.entries(inventory.services).filter(([, status]) => hasActiveConnection(status)).map(([key]) => key));
    }).catch(() => { if (live) setKeys([]); });
    return () => { live = false; };
  }, []);
  return keys;
}

export function BadgePills({ entry, popular, recommended }: { entry: Pick<GalleryIndexEntry, "risk" | "toolNames">; popular?: boolean; recommended?: boolean }) {
  const badges = templateBadges(entry, { popular, recommended });
  const bits = [t(DIFFICULTY_KEY[badges.difficulty]), t(SETUP_KEY[badges.setup])];
  if (badges.recommended) bits.push(t("gallery.badgeRecommended"));
  else if (badges.popular) bits.push(t("gallery.badgePopular"));
  return <span data-gallery-badges="" className="text-[11px] text-ink-tertiary">{bits.join(" · ")}</span>;
}

export function RunEstimate({ risk, toolCount, workflow }: Parameters<typeof estimateRun>[0]) {
  const effort = estimateRun({ risk, toolCount, workflow });
  return <p className="mt-1 text-[12px] text-ink-secondary" data-gallery-effort="">{t("gallery.effort", { minutes: effort.minutes, cost: t(COST_KEY[effort.cost]) })}</p>;
}

export function PlanCard(props: {
  id: string;
  title: string;
  purpose: string;
  risk: GalleryRisk;
  security: string;
  workflow: string;
  tools: readonly { name: string; why: string; access: string; catalogId?: string }[];
  prompt: string;
  setPrompt: (value: string) => void;
  busy: boolean;
  exportOnly?: boolean;
  onRun: () => void;
  onNeedsSetup: () => void;
  onEdit: () => void;
  onConnect: () => void;
  onExport?: () => void;
}) {
  const titleId = useId();
  const connected = useConnectedKeys();
  const steps = planSteps(props.workflow);
  const missing = props.tools.some((tool) => needsConnection(tool.name) && !connectionMatch(tool.catalogId ?? tool.name, connected));
  return <section aria-labelledby={titleId} data-gallery-plan={props.id} className="space-y-4">
    <div className="flex items-center gap-3">
      <KonniHead id={props.id} size={56} label={props.title} />
      <div className="min-w-0">
        <h3 id={titleId} className="text-[20px] font-semibold tracking-[-0.01em] text-ink">{props.title}</h3>
        <p className="mt-1 text-[13px] text-ink-secondary">{props.purpose}</p>
        <RunEstimate risk={props.risk} toolCount={props.tools.length} workflow={props.workflow} />
      </div>
    </div>
    {steps.length > 0 && <div>
      <h4 className="text-[15px] font-semibold text-ink">{t("gallery.planSteps")}</h4>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px] text-ink-secondary">
        {steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
    </div>}
    <ul className="space-y-2">
      {props.tools.map((tool) => {
        const linked = !needsConnection(tool.name) || connectionMatch(tool.catalogId ?? tool.name, connected);
        return <li key={tool.name} className="rounded-lg border border-hairline/40 px-3 py-2">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[13px] font-medium text-ink">{tool.name}</span>
            {linked ? <span className="text-[12px] text-success">{needsConnection(tool.name) ? t("gallery.setupConnected") : t("gallery.badgeReady")}</span> : <button type="button" className="shrink-0 text-[12px] text-accent-text hover:underline" onClick={props.onConnect}>{t("gallery.setupConnect")}</button>}
          </div>
          {tool.why && <p className="mt-1 text-[12px] text-ink-secondary">{tool.why}</p>}
          {tool.access && <p className="mt-1 text-[12px] text-ink-tertiary">{t("gallery.setupAccess")}: {tool.access}</p>}
        </li>;
      })}
    </ul>
    <p className="text-[13px] text-ink-secondary"><span className={cn("mr-2 rounded-full border px-2 py-0.5 text-[12px]", riskClass(props.risk))}>{t(RISK_KEY[props.risk])}</span>{t("gallery.planRisk")}: {riskSentence(props.security) || t(RISK_KEY[props.risk])}</p>
    <label className="block text-[13px] text-ink-secondary">{t("gallery.planPrompt")}
      <textarea dir="auto" className={cn(inputCls, "mt-1.5 min-h-20")} value={props.prompt} onChange={(event) => props.setPrompt(event.target.value)} />
    </label>
    <div className="flex flex-wrap gap-2">
      {props.onExport && <button type="button" data-gallery-export="" className={props.exportOnly ? "ui-button ui-button-primary" : "ui-button"} onClick={props.onExport}>{t("provider.export")}</button>}
      <button type="button" data-gallery-run="" disabled={props.busy} className={props.exportOnly ? "ui-button" : "ui-button ui-button-primary"} onClick={() => missing ? props.onNeedsSetup() : props.onRun()}>{props.busy ? t("gallery.creating") : t("gallery.planRun")}</button>
      <button type="button" className="ui-button" onClick={props.onEdit}>{t("gallery.remix")}</button>
    </div>
  </section>;
}

export function SetupWizard(props: {
  id: string;
  tools: readonly { name: string; why: string; access: string }[];
  fallback: { id: string; title: string } | null;
  busy: boolean;
  onConnect: () => void;
  onFallback: () => void;
  onRun: () => void;
}) {
  const missing = props.tools.filter((tool) => needsConnection(tool.name));
  const [step, setStep] = useState(0);
  const current = missing[Math.min(step, Math.max(missing.length - 1, 0))];
  if (!current) return null;
  const last = step >= missing.length - 1;
  return <section data-gallery-wizard="" className="space-y-4">
    <div className="flex items-center gap-3">
      <KonniHead id={props.id} size={48} />
      <div>
        <h3 className="text-[17px] font-semibold text-ink">{t("gallery.wizardTitle")}</h3>
        <p className="mt-1 text-[13px] text-ink-secondary">{t("gallery.wizardBody")}</p>
      </div>
    </div>
    <div className="rounded-xl border border-hairline/40 px-3 py-3">
      <p className="text-[12px] text-ink-tertiary">{t("gallery.wizardStep", { n: String(step + 1), total: String(missing.length) })}</p>
      <p className="mt-1 text-[14px] font-medium text-ink">{current.name}</p>
      {current.why && <p className="mt-1 text-[13px] text-ink-secondary">{current.why}</p>}
      {current.access && <p className="mt-1 text-[12px] text-ink-tertiary">{t("gallery.setupAccess")}: {current.access}</p>}
    </div>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="ui-button ui-button-primary" onClick={props.onConnect}>{t("gallery.setupConnect")}</button>
      {!last && <button type="button" className="ui-button" onClick={() => setStep((value) => value + 1)}>{t("gallery.wizardNext")}</button>}
    </div>
    {props.fallback && <button type="button" data-gallery-fallback={props.fallback.id} className="flex w-full items-center gap-3 rounded-xl border border-hairline/40 px-3 py-3 text-left hover:bg-ink/[0.04]" onClick={props.onFallback}>
      <KonniHead id={props.fallback.id} shape="round" size={36} />
      <span>
        <span className="block text-[14px] font-medium text-ink">{t("gallery.wizardFallback")}</span>
        <span className="mt-0.5 block text-[13px] text-ink-secondary">{props.fallback.title}</span>
      </span>
    </button>}
    <button type="button" className="text-[13px] text-ink-tertiary hover:text-ink" disabled={props.busy} onClick={props.onRun}>{t("gallery.wizardSkip")}</button>
  </section>;
}
