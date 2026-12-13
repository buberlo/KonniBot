import { useEffect, useState, type ComponentType } from "react";
import { api, type Bot } from "@/state/store";
import { useStoreDispatch } from "@/state/store-select";
import { useAdvancedMode } from "@/lib/interface-mode";
import { t } from "@/lib/i18n";
import { BotAvatar } from "./Avatar";
import { RenameTitle } from "./RenameTitle";
import { providerChoiceAsked } from "@/lib/template-provider";
import { IntentAsk } from "./template-gallery/IntentAsk";
import { ProviderChoice } from "./template-gallery/ProviderChoice";
import { Shield } from "lucide-react";
import { GateDashboard } from "./lazy-screens";
import { GalleryStart } from "./template-gallery/GalleryStart";

/** A chat with no messages yet: the bot, its name (renamable in Advanced) and what it is for. */
export function EmptyChat({ bot }: { bot: Bot }) {
  const dispatch = useStoreDispatch();
  const advanced = useAdvancedMode();
  const [gate, setGate] = useState(false);
  const [gallery, setGallery] = useState<{ id: string; plan: boolean } | null>(null);
  const [asked, setAsked] = useState(() => providerChoiceAsked());
  const [Gallery, setGalleryView] = useState<ComponentType<{ initialId: string; planFirst: boolean; onClose: () => void }> | null>(null);
  useEffect(() => {
    if (!gallery || Gallery) return;
    let current = true;
    void import("./template-gallery/TemplateGallery").then((mod) => { if (current) setGalleryView(() => mod.TemplateGallery); });
    return () => { current = false; };
  }, [gallery, Gallery]);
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
        {bot.defaultBot && <p className="mb-2 text-[13px] text-ink-secondary">{t("product.pillars")}</p>}
        {!asked && <ProviderChoice onChosen={() => setAsked(true)} />}
        <IntentAsk onUse={(id) => setGallery({ id, plan: true })} onOpen={(id) => setGallery({ id, plan: false })} />
        <GalleryStart />
        {!window.ogb?.remoteClient?.active && <button type="button" className="ui-button mt-2" onClick={() => setGate(true)} title={t("gate.home")}><Shield size={16} aria-hidden />{t("gate.title")}</button>}
      </div>
      {gate && <GateDashboard onClose={() => setGate(false)} />}
      {gallery && Gallery && <Gallery initialId={gallery.id} planFirst={gallery.plan} onClose={() => setGallery(null)} />}
    </div>
  );
}
