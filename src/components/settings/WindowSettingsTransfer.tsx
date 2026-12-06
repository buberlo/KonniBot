import { useRef, useState } from "react";

import { downloadSnippetFile } from "@/lib/code-block";
import { t } from "@/lib/i18n";
import { exportWindowSettings, importWindowSettings } from "@/lib/window-prefs";
import { SettingRow, SettingsGroup, SettingsRows } from "../SettingsPrimitives";

export function WindowSettingsTransfer() {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<"imported" | "importFailed" | "exportFailed" | null>(null);

  async function exportSettings() {
    setBusy(true);
    setResult(null);
    try {
      downloadSnippetFile("konnibot-settings.json", await exportWindowSettings());
    } catch {
      setResult("exportFailed");
    } finally {
      setBusy(false);
    }
  }

  async function importSettings(file: File) {
    setBusy(true);
    setResult(null);
    try {
      importWindowSettings(await file.text());
      setResult("imported");
    } catch {
      setResult("importFailed");
    } finally {
      setBusy(false);
    }
  }

  return <SettingsGroup label={t("settings.transfer.title")} description={t("settings.transfer.description")}>
    <SettingsRows>
      <SettingRow title={t("settings.transfer.export")} message={result === "exportFailed" &&
        <p role="alert" className="text-danger">{t("settings.transfer.exportFailed")}</p>}>
        <button type="button" className="ui-button" disabled={busy} aria-label={t("settings.transfer.export")}
          onClick={() => void exportSettings()}>{t("settings.transfer.exportButton")}</button>
      </SettingRow>
      <SettingRow title={t("settings.transfer.import")} message={
        result === "importFailed" ? <p role="alert" className="text-danger">{t("settings.transfer.importFailed")}</p> :
        result === "imported" ? <p role="status" className="text-ink-secondary">{t("settings.transfer.imported")}</p> : null
      }>
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void importSettings(file);
        }} />
        <button type="button" className="ui-button" disabled={busy} aria-label={t("settings.transfer.import")}
          onClick={() => input.current?.click()}>{t("settings.transfer.importButton")}</button>
      </SettingRow>
    </SettingsRows>
  </SettingsGroup>;
}
