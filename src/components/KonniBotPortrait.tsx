export function KonniBotPortrait({ size, label, animated = true, className = "" }: {
  size: number;
  label?: string;
  animated?: boolean;
  className?: string;
}) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-animated={animated}
      className={`konnibot-portrait inline-block shrink-0 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
