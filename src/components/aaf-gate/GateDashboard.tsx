import { useEffect, useId, useRef, useState } from "react";
import { Shield, X } from "lucide-react";
import { useModalDialog } from "@/hooks/use-modal-dialog";
import { t } from "@/lib/i18n";
import { api } from "@/state/api";
import { maximumLevels, presetPolicy, validPolicy, type Decision, type Level, type Policy, type Preset, type ToolClass } from "../../../shared/aaf-gate/policy";
import type { GateCommand, GateStatus, GateVerify } from "../../../shared/aaf-gate/wire";
import { Layer } from "../Layer";
import { Select } from "../Select";
import { inputCls } from "../bot-settings/field";

const presetKeys = {
  balanced: "gate.balanced", "read-only": "gate.readOnly", "pilot-1": "gate.pilot", off: "gate.off",
} as const;

const classKeys = {
  read: "gate.read", draft: "gate.draft", internal_write: "gate.internalWrite", unrestricted: "gate.unrestricted",
  status_transition: "gate.statusTransition", send: "gate.send", publish: "gate.publish",
  review_solicitation: "gate.reviewSolicitation", listing_write: "gate.listingWrite", price_change: "gate.priceChange",
  ad_spend: "gate.adSpend", purchase: "gate.purchase", delete_internal: "gate.deleteInternal", delete_external: "gate.deleteExternal",
} as const;

const outcomeKeys = {
  allow: "gate.allowed", deny: "gate.denied", needs_approval: "gate.approval",
  updated: "gate.updated", stopped: "gate.stopped", resumed: "gate.resumed",
} as const;

const reasonKeys: Record<string, keyof typeof import("@/locales/en.json")> = {
  gate_stopped: "gate.stopped", gate_off: "gate.off", action_class_unknown: "gate.unknownTool",
  budget_unconfigured: "gate.noLimit", budget_exceeded: "gate.limitReached", approval_required: "gate.approval",
  level_L0: "gate.classBlocked", level_L1: "gate.classBlocked", level_L2: "gate.classBlocked",
};

const panel = "grid min-w-0 content-start gap-3 rounded-xl border border-hairline bg-card p-4";
const field = "grid gap-1 text-[13px] text-ink-secondary";
const button = "ui-button";
const toolClasses = Object.keys(maximumLevels) as ToolClass[];

function outcome(value: string) {
  return Object.hasOwn(outcomeKeys, value) ? t(outcomeKeys[value as keyof typeof outcomeKeys]) : value;
}

function reason(value?: string) {
  return value && value !== "ok" ? t(reasonKeys[value] ?? "gate.failed") : "";
}

export function GateDashboard({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const title = useId();
  useModalDialog(ref, onClose);
  const [principal, setPrincipal] = useState("*");
  const [snapshot, setSnapshot] = useState<GateStatus | null>(null);
  const [draft, setDraft] = useState<Policy | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [filter, setFilter] = useState("");
  const [verified, setVerified] = useState<GateVerify | null>(null);
  const [tool, setTool] = useState("");
  const [args, setArgs] = useState("{}");
  const [unattended, setUnattended] = useState(false);
  const [simulation, setSimulation] = useState<Decision | null>(null);
  const path = `/api/aaf-gate?bot=${encodeURIComponent(principal)}`;

  useEffect(() => {
    const controller = new AbortController();
    const load = (background: boolean) => {
      if (background && document.hidden) return;
      const request = window.ogb?.aafGate?.request(principal)
        ?? api<GateStatus>(path, { signal: controller.signal, background, timeoutMs: 8000 });
      void request.then((data) => {
        if (!controller.signal.aborted) setSnapshot(data);
      }).catch(() => {
        if (!controller.signal.aborted && !background) setError(t("gate.failed"));
      });
    };
    load(false);
    const interval = window.setInterval(() => load(true), 3000);
    return () => { controller.abort(); window.clearInterval(interval); };
  }, [path, principal, refresh]);

  const policy = draft ?? snapshot?.policy;
  const locked = !snapshot || busy;
  async function send(command: GateCommand) {
    setBusy(true);
    setError("");
    try {
      if (command.operation === "verify") setVerified(null);
      if (command.operation === "simulate") setSimulation(null);
      const data = await (window.ogb?.aafGate?.request(principal, command)
        ?? api<Decision | GateVerify>(path, { method: "POST", body: JSON.stringify(command), timeoutMs: 8000 }));
      if (command.operation === "verify") setVerified(data as GateVerify);
      else if (command.operation === "simulate") setSimulation(data as Decision);
      else {
        if (command.operation === "policy") setDraft(null);
        setSnapshot(null);
        setRefresh((value) => value + 1);
      }
    } catch {
      setError(t("gate.failed"));
    } finally {
      setBusy(false);
    }
  }

  return <Layer modal>
    <div className="fixed inset-0 z-50 grid place-items-center ui-scrim p-2 sm:p-6">
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={title} className="flex h-full max-h-[850px] w-full max-w-[1050px] flex-col overflow-hidden rounded-xl border border-hairline bg-panel shadow-xl">
        <header className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
          <h1 id={title} className="flex items-center gap-2 text-[17px] font-semibold text-ink"><Shield size={20} aria-hidden />{t("gate.title")}</h1>
          <button type="button" className="ui-icon-button" onClick={onClose} aria-label={t("gate.close")}><X size={18} /></button>
        </header>
        <div className="grid gap-4 overflow-auto p-4 md:grid-cols-2">
          {error && <div role="alert" className="flex flex-wrap items-center gap-2 text-danger md:col-span-2">{error}
            <button type="button" className={button} onClick={() => { setError(""); setRefresh((value) => value + 1); }}>{t("gate.refresh")}</button>
          </div>}
          {!snapshot && !error && <p role="status">{t("gate.loading")}</p>}
          <div className="grid min-w-0 content-start gap-4">
            <section className={panel} aria-label={t("gate.killSwitch")}>
              <h2 className="font-semibold">{t("gate.killSwitch")}</h2>
              <label className={field}>{t("gate.bot")}
                <Select value={principal} disabled={busy} onChange={(event) => {
                  setPrincipal(event.target.value); setSimulation(null); setSnapshot(null); setError("");
                }}>
                  <option value="*">{t("gate.allBots")}</option>
                  {snapshot?.bots.map((bot) => <option key={bot.id} value={bot.id}>{bot.name}</option>)}
                </Select>
              </label>
              <button type="button" role="switch" aria-label={t("gate.pauseCalls")} aria-checked={snapshot?.stopped ?? false}
                className="ui-button ui-button-lg justify-self-start"
                disabled={locked || (principal !== "*" && snapshot?.globallyStopped)}
                onClick={() => void send({ operation: "stop", stopped: !snapshot?.stopped })}>
                {snapshot?.stopped ? t("gate.resumeCalls") : t("gate.pauseCalls")}
              </button>
              {principal !== "*" && snapshot?.globallyStopped && <p className="text-[13px] text-ink-secondary">{t("gate.everyBotStopped")}</p>}
              {principal !== "*" && snapshot?.meters.map((meter) => <div key={meter.toolClass} className="grid gap-1 text-[13px]">
                <span>{t(classKeys[meter.toolClass])} · {t("gate.usage", { used: meter.used, max: meter.maxCalls, seconds: meter.windowSeconds })}</span>
                <meter className="w-full" aria-label={t(classKeys[meter.toolClass])} max={Math.max(1, meter.maxCalls)} value={meter.maxCalls === 0 ? 1 : Math.min(meter.used, meter.maxCalls)} />
              </div>)}
            </section>
            <section className={panel} aria-label={t("gate.audit")}>
              <h2 className="font-semibold">{t("gate.audit")}</h2>
              <div className="flex flex-wrap items-center gap-2">
                <Select aria-label={t("gate.filter")} value={filter} onChange={(event) => setFilter(event.target.value)}>
                  <option value="">{t("gate.allEvents")}</option>
                  {Object.entries(outcomeKeys).map(([key, label]) => <option key={key} value={key}>{t(label)}</option>)}
                </Select>
                <button type="button" className={button} disabled={locked} onClick={() => void send({ operation: "verify" })}>{t("gate.verify")}</button>
              </div>
              {verified && <p role="status">{verified.ok ? t("gate.integrityOk", { count: verified.count }) : t("gate.integrityFailed", { sequence: verified.firstBreak ?? 0 })}</p>}
              <ul className="grid max-h-64 gap-2 overflow-auto text-[13px]">
                {snapshot?.events.filter((event) => !filter || event.outcome === filter).map((event) =>
                  <li key={event.sequence} className="grid gap-0.5 border-b border-hairline pb-2">
                    <span className="break-all font-medium">{event.tool ? <bdi>{event.tool}</bdi> : outcome(event.outcome)}</span>
                    <span className="break-words text-ink-secondary">{[new Date(event.at).toLocaleTimeString(), snapshot.bots.find((bot) => bot.id === event.principal)?.name ?? (event.principal === "*" ? t("gate.allBots") : event.principal), event.tool && outcome(event.outcome), reason(event.reason)].filter(Boolean).join(" · ")}</span>
                  </li>)}
              </ul>
              {snapshot && !snapshot.events.some((event) => !filter || event.outcome === filter) && <p className="text-[13px] text-ink-secondary">{t("gate.noEvents")}</p>}
            </section>
          </div>
          <div className="grid min-w-0 content-start gap-4">
            <section className={panel} aria-label={t("gate.policy")}>
              <h2 className="font-semibold">{t("gate.policy")}</h2>
              {policy && <>
                <label className={field}>{t("gate.preset")}
                  <Select value={policy.preset} disabled={locked} onChange={(event) => setDraft(presetPolicy(event.target.value as Preset))}>
                    {Object.entries(presetKeys).map(([key, label]) => <option key={key} value={key}>{t(label)}</option>)}
                  </Select>
                </label>
                {policy.preset === "balanced" && <label className="flex items-center gap-2 text-[13px]">
                  <input type="checkbox" checked={policy.allowUnattendedInternalWrites === true} disabled={locked}
                    onChange={(event) => setDraft({ ...policy, allowUnattendedInternalWrites: event.target.checked })} />
                  {t("gate.allowUnattendedWrites")}
                </label>}
                <div className="grid max-h-64 gap-2 overflow-auto">
                  {policy.preset !== "off" && toolClasses.map((name) => {
                    const level = policy.levels[name] ?? 0;
                    const limit = policy.limits[name] ?? { windowSeconds: 3600, maxCalls: 0 };
                    const changeLimit = (key: "maxCalls" | "windowSeconds", value: number) =>
                      setDraft({ ...policy, limits: { ...policy.limits, [name]: { ...limit, [key]: value } } });
                    return <fieldset key={name} disabled={locked} className="grid grid-cols-3 gap-2 rounded-lg border border-hairline px-2 pb-2">
                      <legend className="text-[13px] font-medium">{t(classKeys[name])}</legend>
                      <label className={field}>{t("gate.access")}
                        <Select size="sm" value={level >= 3 ? level : 0} onChange={(event) => {
                          setDraft({ ...policy, levels: { ...policy.levels, [name]: Number(event.target.value) as Level }, limits: { ...policy.limits, [name]: limit } });
                        }}>
                          <option value={0}>{t("gate.denied")}</option>
                          {maximumLevels[name] >= 3 && <option value={3}>{t("gate.approval")}</option>}
                          {maximumLevels[name] >= 4 && <option value={4}>{t("gate.allowed")}</option>}
                        </Select>
                      </label>
                      <label className={field}>{t("gate.callLimit")}<input className={inputCls} type="number" min={0} max={100000} value={limit.maxCalls} onChange={(event) => changeLimit("maxCalls", Number(event.target.value))} /></label>
                      <label className={field}>{t("gate.window")}<input className={inputCls} type="number" min={60} max={86400} value={limit.windowSeconds} onChange={(event) => changeLimit("windowSeconds", Number(event.target.value))} /></label>
                    </fieldset>;
                  })}
                </div>
                <button type="button" className={button} disabled={locked || !draft || !validPolicy(draft)} onClick={() => { if (draft) void send({ operation: "policy", policy: draft }); }}>{t("gate.savePolicy")}</button>
              </>}
            </section>
            <section className={panel} aria-label={t("gate.simulation")}>
              <h2 className="font-semibold">{t("gate.simulation")}</h2>
              <form className="grid gap-2" onSubmit={(event) => {
                event.preventDefault();
                try { void send({ operation: "simulate", tool, args: JSON.parse(args), unattended }); }
                catch { setSimulation(null); setError(t("gate.invalidJson")); }
              }}>
                <label className={field}>{t("gate.tool")}<input dir="auto" className={inputCls} value={tool} maxLength={256} onChange={(event) => setTool(event.target.value)} required /></label>
                <label className={field}>{t("gate.arguments")}<textarea dir="auto" className={inputCls} rows={3} value={args} onChange={(event) => setArgs(event.target.value)} /></label>
                <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={unattended} onChange={(event) => setUnattended(event.target.checked)} />{t("gate.unattended")}</label>
                <button type="submit" className={button} disabled={locked || !tool.trim()}>{t("gate.simulate")}</button>
              </form>
              {simulation && <p role="status" className="text-[13px]">{[outcome(simulation.outcome), simulation.toolClass && t(classKeys[simulation.toolClass]), reason(simulation.reason)].filter(Boolean).join(" · ")}</p>}
            </section>
          </div>
        </div>
      </div>
    </div>
  </Layer>;
}
