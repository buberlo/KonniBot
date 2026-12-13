import { useState, type FormEvent } from "react";
import { offlineEditionLicense, readEditionActivation, saveEditionActivation } from "@/lib/edition-license";
import { t } from "@/lib/i18n";
import { SETTINGS_INPUT, SettingRow, SettingsField, SettingsGroup, SettingsRows, SettingsTag } from "../../SettingsPrimitives";

export function EditionSection() {
  const [activation, setActivation] = useState(() => {
    try { return readEditionActivation(window.localStorage); } catch { return null; }
  });
  const [key, setKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<"edition.invalid" | "edition.storageError" | null>(null);

  async function activate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const result = await offlineEditionLicense.activate(key);
      if (!result) {
        setError("edition.invalid");
        return;
      }
      saveEditionActivation(window.localStorage, result);
      setActivation(result);
      setKey("");
    } catch {
      setError("edition.storageError");
    } finally {
      setSaving(false);
    }
  }

  function clearActivation() {
    try {
      saveEditionActivation(window.localStorage, null);
      setActivation(null);
      setError(null);
    } catch {
      setError("edition.storageError");
    }
  }

  return (
    <SettingsGroup label={t("edition.title")} block="edition">
      <SettingsRows>
        <SettingRow title={t("edition.core")} subtitle={t("edition.coreDetail")}><SettingsTag>{t("edition.current")}</SettingsTag></SettingRow>
        <SettingRow title={t("edition.pro")} subtitle={t("edition.proDetail")}>{null}</SettingRow>
        <SettingRow title={t("edition.team")} subtitle={t("edition.teamDetail")}>{null}</SettingRow>
      </SettingsRows>
      <form className="space-y-2 px-3 py-3" onSubmit={(event) => void activate(event)}>
        <SettingsField label={t("edition.key")} hint={t("edition.hint")}>
          <input className={SETTINGS_INPUT} type="password" dir="ltr" autoComplete="off" spellCheck={false}
            value={key} maxLength={64} onChange={(event) => { setKey(event.currentTarget.value); setError(null); }} />
        </SettingsField>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="ui-button" disabled={saving || !key.trim()}>{t("edition.activate")}</button>
          {activation && <button type="button" className="ui-button ui-button-ghost" disabled={saving} onClick={clearActivation}>{t("edition.clear")}</button>}
        </div>
        <p className="text-[13px] text-ink-secondary" role="status">
          {error ? t(error) : activation ? t("edition.saved", { edition: t(activation.edition === "pro" ? "edition.pro" : "edition.team") }) : ""}
        </p>
      </form>
    </SettingsGroup>
  );
}
