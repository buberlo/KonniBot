export const KONNI_HEADS = [
  "neutral_A_coral",
  "neutral_B_forest",
  "happy_A_amber",
  "happy_B_rust",
  "thinking_A_lime",
  "thinking_B_slate",
  "surprised_A_teal",
  "surprised_B_plum",
  "cool_A_sky",
  "cool_B_indigo",
  "happy_formal_A_violet",
  "happy_formal_B_ocean",
] as const;

export type KonniHeadId = (typeof KONNI_HEADS)[number];
export type KonniHeadShape = "squircle" | "round";

const POSE: Record<KonniHeadId, string> = {
  neutral_A_coral: "neutral",
  neutral_B_forest: "neutral",
  happy_A_amber: "happy",
  happy_B_rust: "happy",
  thinking_A_lime: "thinking",
  thinking_B_slate: "thinking",
  surprised_A_teal: "surprised",
  surprised_B_plum: "surprised",
  cool_A_sky: "cool",
  cool_B_indigo: "cool",
  happy_formal_A_violet: "happy_formal",
  happy_formal_B_ocean: "happy_formal",
};

export function konniHeadPose(id: KonniHeadId): string {
  return POSE[id];
}

export function konniHeadIndex(id: string): number {
  let hash = 0;
  for (const char of id) hash = Math.imul(hash, 31) + char.charCodeAt(0);
  return Math.abs(hash) % KONNI_HEADS.length;
}

export function konniHeadForBot(id: string | undefined): KonniHeadId {
  return KONNI_HEADS[konniHeadIndex(id || "bot")]!;
}

export function konniHeadShape(crop: string | undefined): KonniHeadShape {
  return crop === "circle" ? "round" : "squircle";
}

function pixelSize(px: number): 128 | 512 {
  return px <= 64 ? 128 : 512;
}

export function konniHeadSrc(options: { id?: string; defaultBot?: boolean; shape: KonniHeadShape; px: number; chosen?: string | null }): string {
  const size = pixelSize(options.px);
  const chosen = options.chosen?.startsWith("/konnibot/avatars/") ? options.chosen : undefined;
  if (chosen) {
    return chosen
      .replace("/squircle/", `/${options.shape}/`)
      .replace("/round/", `/${options.shape}/`)
      .replace("default_avatar_squircle_", `default_avatar_${options.shape}_`)
      .replace("default_avatar_round_", `default_avatar_${options.shape}_`)
      .replace(/_(128|512)\.(webp|png)$/, `_${size}.webp`);
  }
  if (options.defaultBot) return `/konnibot/avatars/default_avatar_${options.shape}_${size}.webp`;
  return `/konnibot/avatars/${options.shape}/avatar_${konniHeadForBot(options.id)}_${size}.webp`;
}

export function konniHeadUrl(id: KonniHeadId | "default", shape: KonniHeadShape = "squircle"): string {
  if (id === "default") return `/konnibot/avatars/default_avatar_${shape}_512.webp`;
  return `/konnibot/avatars/${shape}/avatar_${id}_512.webp`;
}
