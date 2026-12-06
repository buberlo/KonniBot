import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "./mascot-clock";
import { konniFace, konniFrameSrc, konniPoseForState, konniTalking, type KonniPose } from "./konni-poses";

export function KonniBotPortrait({ size, label, animated = true, pose, state, className = "" }: {
  size: number;
  label?: string;
  animated?: boolean;
  pose?: KonniPose;
  state?: string;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const resolved = pose ?? konniPoseForState(state);
  const moving = animated && !reduced;
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!moving) return;
    const id = window.setInterval(() => setNow(performance.now()), 40);
    return () => window.clearInterval(id);
  }, [moving]);
  const frame = konniFace(now, resolved, konniTalking(state), !moving);
  return (
    <img
      src={konniFrameSrc(resolved, frame)}
      alt=""
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-pose={resolved}
      data-frame={frame}
      data-animated={moving}
      className={`konnibot-portrait inline-block shrink-0 object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
