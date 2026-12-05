import { t } from "@/lib/i18n";
import { announceNewBot } from "@/lib/new-bot";
import { useShowThreads } from "@/lib/thread-preferences";
import { createGalleryBot, galleryDraft } from "@/lib/template-gallery-create";
import { loadGalleryDetail } from "@/lib/template-gallery-client";
import { instructionsFor } from "../../../shared/template-gallery-package.ts";
import { sameItems, useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { IntentAsk } from "./IntentAsk";

/** A sentence about the job, and the closest templates, inside New bot. */
export function TemplateTaskSuggest({ onOpen, onDone }: { onOpen: (query: string, id?: string) => void; onDone: () => void }) {
  const dispatch = useStoreDispatch();
  const bots = useStoreSelector((state) => state.bots, sameItems);
  const showThreads = useShowThreads();
  const useNow = async (id: string) => {
    const detail = await loadGalleryDetail(id);
    const created = await createGalleryBot(galleryDraft(detail, { name: detail.title, description: detail.purpose, instructions: instructionsFor(detail), tools: detail.tools }), bots);
    announceNewBot(dispatch, created.bot, created.warnings, { showThreads, source: "preset", paused: created.paused });
    dispatch({ type: "select", id: created.bot.id });
    onDone();
  };
  return <div>
    <IntentAsk onUse={(id) => void useNow(id)} onOpen={(id) => onOpen("", id)} />
    <button type="button" className="mt-2 text-[13px] text-accent-text hover:underline" onClick={() => onOpen("")}>{t("newBot.browseGallery")}</button>
  </div>;
}
