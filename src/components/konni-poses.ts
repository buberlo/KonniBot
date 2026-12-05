export const KONNI_POSES = ["neutral", "happy", "thinking", "surprised", "cool", "funny", "happy_formal", "calm"] as const;
export type KonniPose = (typeof KONNI_POSES)[number];

export const KONNI_FRAMES = ["eyes_open__mouth_closed", "eyes_closed__mouth_closed", "eyes_open__mouth_open", "eyes_closed__mouth_open"] as const;
export type KonniFrame = (typeof KONNI_FRAMES)[number];

const NO_BLINK = new Set<KonniPose>(["cool", "funny"]);
const TALKING = new Set(["working", "thinking", "writing", "sending", "speaking", "searching"]);

/** WebP frames served from public/konnibot. Funny and calm stay on disk and are not chosen for a normal state. */
export function konniFrameSrc(pose: KonniPose, frame: KonniFrame): string {
  return `/konnibot/frames/${pose}__${frame}.webp`;
}

export function konniPoseForState(state: string | undefined): KonniPose {
  switch (state) {
    case "thinking":
    case "working":
    case "searching":
    case "listening":
    case "writing":
      return "thinking";
    case "happy":
    case "excited":
    case "celebrate":
    case "laughing":
    case "proud":
    case "success":
      return "happy";
    case "surprised":
    case "alerting":
    case "scared":
    case "error":
      return "surprised";
    case "welcome":
    case "onboarding":
      return "happy_formal";
    case "cool":
      return "cool";
    default:
      return "neutral";
  }
}

export function konniTalking(state: string | undefined): boolean {
  return Boolean(state && TALKING.has(state));
}

function mix(index: number): number {
  return Math.abs(Math.imul(index, 1103515245) + 12345);
}

/** A 120ms blink every 3–6s. Every fourth blink is a double. Sunglasses poses never blink. */
export function konniBlink(now: number, pose: KonniPose): boolean {
  if (NO_BLINK.has(pose)) return false;
  const window = 4500;
  const slot = Math.floor(now / window);
  const into = now - slot * window;
  const at = mix(slot) % 1500;
  const hit = (start: number) => into >= start && into < start + 120;
  return hit(at) || (mix(slot) % 4 === 0 && hit(at + 180));
}

/** Mouth flaps, then rests, while a reply is streaming. */
export function konniMouthOpen(now: number): boolean {
  const phase = Math.floor(now / 140) % 10;
  return phase === 0 || phase === 2 || phase === 4;
}

export function konniFace(now: number, pose: KonniPose, talking: boolean, reduced: boolean): KonniFrame {
  if (reduced) return "eyes_open__mouth_closed";
  const blink = konniBlink(now, pose);
  const mouth = talking && konniMouthOpen(now);
  if (blink && mouth) return "eyes_closed__mouth_open";
  if (blink) return "eyes_closed__mouth_closed";
  if (mouth) return "eyes_open__mouth_open";
  return "eyes_open__mouth_closed";
}
