import { konniPoseSrc, type KonniPose } from "./konni-poses";

export function KonniBotPortrait({ size, label, animated = true, pose = "rest", className = "" }: {
  size: number;
  label?: string;
  animated?: boolean;
  pose?: KonniPose;
  className?: string;
}) {
  return (
    <img
      src={konniPoseSrc(pose, animated)}
      alt=""
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-pose={pose}
      data-animated={animated}
      className={`konnibot-portrait inline-block shrink-0 object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
