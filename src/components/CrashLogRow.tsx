import { downloadSnippetFile } from "@/lib/code-block";
import { t } from "@/lib/i18n";
import { crashLogText, readCrashes } from "@/lib/local-log";
import { SettingRow } from "./SettingsPrimitives";

export function CrashLogRow() {
  const notes = readCrashes();
  return <SettingRow
    title={t("settings.crashLog.title")}
    subtitle={t(notes.length ? "settings.crashLog.description" : "settings.crashLog.empty")}
  >
    <button type="button" className="ui-button" disabled={!notes.length}
      onClick={() => downloadSnippetFile("konnibot-crash-log.txt", crashLogText(readCrashes()))}>
      {t("settings.crashLog.download")}
    </button>
  </SettingRow>;
}
