import { useState } from "react";
import { t } from "@/lib/i18n";
import { api, type ConfigStatus } from "@/state/store";
import { useStoreDispatch } from "@/state/store-select";
import { rememberProviderChoice } from "@/lib/template-provider";
import { KonniHead } from "../KonniHead";
import { TemplateGallery } from "./TemplateGallery";

/** The whole window when KonniBot is only handing templates to other apps. */
export function TemplateProviderHome() {
  const dispatch = useStoreDispatch();
  const [error, setError] = useState("");
  const useFull = async () => {
    setError("");
    try {
      const config: ConfigStatus = await api("/api/config", { method: "PATCH", body: JSON.stringify({ features: { templateProvider: false } }) });
      dispatch({ type: "configStatus", config });
      rememberProviderChoice();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("settings.features.error"));
    }
  };
  return <div data-template-provider="" className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-app">
    <header className="flex shrink-0 items-center gap-3 border-b border-hairline/40 px-5 py-3">
      <KonniHead defaultBot size={40} label="KonniBot" />
      <div className="min-w-0 flex-1">
        <h1 className="text-[17px] font-semibold text-ink">KonniBot</h1>
        <p className="text-[12px] text-ink-tertiary">{t("provider.standalone")}</p>
      </div>
      <button type="button" className="ui-button" onClick={() => dispatch({ type: "toggleAppSettings", open: true, section: "features" })}>{t("settings.title")}</button>
      <button type="button" className="ui-button" onClick={() => void useFull()}>{t("provider.useFull")}</button>
    </header>
    {error && <p role="alert" className="px-5 pt-3 text-[13px] text-danger">{error}</p>}
    <TemplateGallery page exportOnly onClose={() => {}} />
  </div>;
}
