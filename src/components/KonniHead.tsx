import { konniHeadForBot, konniHeadSrc, type KonniHeadShape } from "@/lib/konni-head";

/** One of Konrad's head avatars. The helper uses the cream default; every other bot keeps a stable variant of its id. React 19's static renderer prepends a preload link for an eager img, so this one stays lazy. */
export function KonniHead({ id, defaultBot = false, shape = "squircle", size, label, chosenUrl, color, className = "" }: {
  id?: string;
  defaultBot?: boolean;
  shape?: KonniHeadShape;
  size: number;
  label?: string;
  chosenUrl?: string | null;
  color?: string;
  className?: string;
}) {
  const variant = defaultBot || chosenUrl?.includes("default_avatar") ? "default" : konniHeadForBot(id);
  return (
    <img
      src={konniHeadSrc({ id, defaultBot, shape, px: size, chosen: chosenUrl })}
      alt=""
      width={`${size}px`}
      height={`${size}px`}
      loading="lazy"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-konni-head={variant}
      data-konni-shape={shape}
      className={`konnibot-portrait inline-block shrink-0 object-cover ${className}`}
      style={{ width: size, height: size, borderRadius: shape === "round" ? "50%" : "22%", ...(color ? { color: `var(--identity-${color})` } : {}) }}
    />
  );
}
