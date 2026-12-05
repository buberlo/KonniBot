import { avatarFor } from "@/lib/avatars";

export function Avatar({ id, size = 72 }: { id: string; size?: number }) {
  return (
    <img
      src={avatarFor(id)}
      alt=""
      width={size}
      height={size}
      className="shrink-0"
      style={{ width: size, height: size }}
    />
  );
}

export function TeamFaces({ ids, size = 56 }: { ids: readonly string[]; size?: number }) {
  if (!ids.length) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-hidden="true">
      {ids.map((id) => (
        <li key={id}><Avatar id={id} size={size} /></li>
      ))}
    </ul>
  );
}
