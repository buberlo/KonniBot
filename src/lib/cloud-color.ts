/** Cloud tile colours, with no other imports so a menu can read them while the rail is still loading. */
export const CLOUD_COLORS = ["blue", "teal", "purple", "orange", "red", "yellow"] as const;
export type CloudColorName = (typeof CLOUD_COLORS)[number];

export function cloudColor(value: unknown): CloudColorName | null {
  return (CLOUD_COLORS as readonly unknown[]).includes(value) ? value as CloudColorName : null;
}
