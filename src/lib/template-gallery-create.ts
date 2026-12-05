import { templatePackage, type GalleryBotDraft } from "../../shared/template-gallery-package.ts";
import { api, type Bot } from "@/state/store";
import { BotCreationDraft, EMPTY_BOT_DEFAULTS } from "./bot-creation-draft";
import { createConfiguredBot } from "./create-configured-bot";
import { freeName } from "./new-bot";

interface ImportedPreset { id: string; key: string; name: string }

/** Import one template as a preset, then create one bot from it. Apps stay unconnected. */
export async function createGalleryBot(draft: GalleryBotDraft, bots: readonly Pick<Bot, "name">[], request: typeof api = api): Promise<{ bot: Bot; warnings: string[]; paused?: true }> {
  const document = templatePackage({ ...draft, name: freeName(draft.name, bots) });
  const imported = await request<{ presets?: ImportedPreset[] }>("/api/teams/import?mode=add", {
    method: "POST",
    body: JSON.stringify(document),
  });
  const preset = imported.presets?.find((item) => item.key === draft.id) ?? imported.presets?.[0];
  if (!preset) throw new Error("The template did not become a preset.");
  const creation = new BotCreationDraft({ ...EMPTY_BOT_DEFAULTS, profile: { name: document.package.presets?.[0]?.bot.name ?? draft.name, title: draft.title, description: draft.description, soul: document.package.presets?.[0]?.bot.soul ?? "" } }, () => {}, request);
  creation.choosePreset({ id: preset.id, skills: [], notes: ["MEMORY.md"] });
  return createConfiguredBot(creation, request);
}
