import { Library, Shield } from "lucide-react";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";

export function SidebarProductActions({ icons, openGallery, openGate }: {
  icons: boolean;
  openGallery?: () => void;
  openGate?: () => void;
}) {
  const actions = [
    { key: "sidebar.templateGallery", Icon: Library, open: openGallery },
    { key: "gate.title", Icon: Shield, open: openGate },
  ] as const;

  return actions.map(({ key, Icon, open }) => {
    if (!open) return null;
    const label = t(key);
    return (
      <button key={key} type="button" className={cn("ui-button ui-button-ghost mx-2", icons ? "justify-center" : "justify-start")}
        onClick={open} aria-label={label} title={label}>
        <Icon size={16} aria-hidden />{!icons && label}
      </button>
    );
  });
}
