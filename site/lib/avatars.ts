/** Twelve colored squircle heads, plus the plain default. A template id always maps to the same one. */
export const SQUIRCLE_AVATARS = [
  "/brand/avatars/avatar_neutral_A_coral.webp",
  "/brand/avatars/avatar_neutral_B_forest.webp",
  "/brand/avatars/avatar_happy_A_amber.webp",
  "/brand/avatars/avatar_happy_B_rust.webp",
  "/brand/avatars/avatar_happy_formal_A_violet.webp",
  "/brand/avatars/avatar_happy_formal_B_ocean.webp",
  "/brand/avatars/avatar_cool_A_sky.webp",
  "/brand/avatars/avatar_cool_B_indigo.webp",
  "/brand/avatars/avatar_thinking_A_lime.webp",
  "/brand/avatars/avatar_thinking_B_slate.webp",
  "/brand/avatars/avatar_surprised_A_teal.webp",
  "/brand/avatars/avatar_surprised_B_plum.webp",
] as const;

export const DEFAULT_AVATAR = "/brand/avatars/default.webp";

export function avatarFor(id: string): string {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return SQUIRCLE_AVATARS[(hash >>> 0) % SQUIRCLE_AVATARS.length] ?? DEFAULT_AVATAR;
}
