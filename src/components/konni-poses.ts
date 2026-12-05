import restStill from "@/assets/konnibot/portrait.webp";
import restAnimated from "@/assets/konnibot/portrait-animated.webp";

/** Still and optional animated WebP for one expression. Add a file under src/assets/konnibot and a line here. */
export interface KonniPoseArt {
  still: string;
  animated?: string;
}

export const KONNI_POSES = {
  rest: { still: restStill, animated: restAnimated },
} as const satisfies Record<string, KonniPoseArt>;

export type KonniPose = keyof typeof KONNI_POSES;

export function konniPoseSrc(pose: string | undefined, animated: boolean): string {
  const art = (pose && pose in KONNI_POSES ? KONNI_POSES[pose as KonniPose] : KONNI_POSES.rest);
  const reduced = prefersReducedMotion();
  return animated && !reduced && art.animated ? art.animated : art.still;
}

function prefersReducedMotion(): boolean {
  try {
    if (typeof document !== "undefined" && document.documentElement.dataset.reducedMotion === "true") return true;
    return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  } catch {
    return false;
  }
}
