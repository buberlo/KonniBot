import { t } from "@/lib/i18n";
import { IntentAsk } from "./IntentAsk";

/** A sentence about the job, and the closest templates, inside New bot. */
export function TemplateTaskSuggest({ onOpen }: { onOpen: (query: string, id?: string, plan?: boolean) => void }) {
  return <div>
    <IntentAsk onUse={(id) => onOpen("", id, true)} onOpen={(id) => onOpen("", id)} />
    <button type="button" className="mt-2 text-[13px] text-accent-text hover:underline" onClick={() => onOpen("")}>{t("newBot.browseGallery")}</button>
  </div>;
}
