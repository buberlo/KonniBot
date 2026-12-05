import { useState } from "react";
import { api, type Bot } from "@/state/store";
import { sameItems, useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { useAdvancedMode } from "@/lib/interface-mode";
import { t } from "@/lib/i18n";
import { announceNewBot } from "@/lib/new-bot";
import { useShowThreads } from "@/lib/thread-preferences";
import { createGalleryBot, galleryDraft } from "@/lib/template-gallery-create";
import { loadGalleryDetail } from "@/lib/template-gallery-client";
import { instructionsFor } from "../../shared/template-gallery-package.ts";
import { BotAvatar } from "./Avatar";
import { RenameTitle } from "./RenameTitle";
import { IntentAsk } from "./template-gallery/IntentAsk";
import { GalleryStart } from "./template-gallery/GalleryStart";
import { TemplateGallery } from "./template-gallery/TemplateGallery";

/** A chat with no messages yet: the bot, its name (renamable in Advanced) and what it is for. */
export function EmptyChat({ bot }: { bot: Bot }) {
  const dispatch = useStoreDispatch();
  const bots = useStoreSelector((state) => state.bots, sameItems);
  const advanced = useAdvancedMode();
  const showThreads = useShowThreads();
  const [gallery, setGallery] = useState<string | null>(null);
  const [error, setError] = useState("");
  const useNow = async (id: string) => {
    setError("");
    try {
      const detail = await loadGalleryDetail(id);
      const created = await createGalleryBot(galleryDraft(detail, { name: detail.title, description: detail.purpose, instructions: instructionsFor(detail), tools: detail.tools }), bots);
      announceNewBot(dispatch, created.bot, created.warnings, { showThreads, source: "preset", paused: created.paused });
      dispatch({ type: "select", id: created.bot.id });
    } catch (cause) {
      setError(t("gallery.error", { error: cause instanceof Error ? cause.message : String(cause) }));
    }
  };
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
      <BotAvatar bot={bot} state="idle" size={64} motion="none" motionKey={0} />
      {!advanced ? <div className="text-[17px] font-semibold text-ink">{bot.name}</div> : <RenameTitle
        value={bot.name}
        onCommit={(name) => {
          if (window.ogb?.remoteClient?.active) {
            void api(`/api/bots/${bot.id}/profile`, { method: "PATCH", body: JSON.stringify({ name }) })
              .then(({ bot: updated }) => dispatch({ type: "botPatched", bot: updated }))
              .catch((cause) => dispatch({ type: "error", message: cause instanceof Error ? cause.message : String(cause) }));
          } else {
            dispatch({ type: "updateBot", botId: bot.id, patch: { name } });
          }
        }}
        className="text-[17px] font-semibold text-ink"
        inputClassName="rounded bg-inset px-1.5 py-0.5 text-center text-[17px] font-semibold"
      />}
      <div className="max-w-[360px] text-[14px] text-ink-secondary">
        {bot.description || t("chat.emptyPrompt")}
      </div>
      <div className="w-full max-w-[520px] text-left">
        <IntentAsk onUse={(id) => void useNow(id)} onOpen={setGallery} />
        {error && <p role="alert" className="mt-2 text-[13px] text-danger">{error}</p>}
        <GalleryStart />
      </div>
      {gallery && <TemplateGallery initialId={gallery} onClose={() => setGallery(null)} />}
    </div>
  );
}
