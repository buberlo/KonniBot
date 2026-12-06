import { useState } from "react";
import { t } from "@/lib/i18n";
import { api, type ConfigStatus } from "@/state/store";
import { useStoreDispatch } from "@/state/store-select";
import { rememberProviderChoice } from "@/lib/template-provider";

/** First-run and Settings share this choice. Full agent app stays the default. */
export function ProviderChoice({ onChosen }: { onChosen?: () => void }) {
  const dispatch = useStoreDispatch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const choose = async (provider: boolean) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const config: ConfigStatus = await api("/api/config", { method: "PATCH", body: JSON.stringify({ features: { templateProvider: provider } }) });
      dispatch({ type: "configStatus", config });
      rememberProviderChoice();
      onChosen?.();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("settings.features.error"));
    } finally {
      setBusy(false);
    }
  };
  return <section data-provider-choice="" className="rounded-xl border border-hairline/40 bg-card px-4 py-4 text-left">
    <h2 className="text-[15px] font-semibold text-ink">{t("provider.choiceTitle")}</h2>
    <p className="mt-1 text-[13px] text-ink-secondary">{t("provider.choiceBody")}</p>
    <p className="mt-2 text-[13px] text-ink-tertiary">{t("provider.standalone")}</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" className="ui-button ui-button-primary" disabled={busy} onClick={() => void choose(false)}>{t("provider.full")}</button>
      <button type="button" className="ui-button" disabled={busy} onClick={() => void choose(true)}>{t("provider.only")}</button>
    </div>
    <p className="mt-2 text-[12px] text-ink-tertiary">{t("provider.fullLine")} {t("provider.onlyLine")}</p>
    {error && <p role="alert" className="mt-2 text-[13px] text-danger">{error}</p>}
  </section>;
}
