"use client";

import { cn } from "@/lib/utils";
import { IconSettings, IconActivity } from "@/components/icons";

export type RightPanelView = "generate" | "configure" | "health";

interface DomainRightRailProps {
  activeView: RightPanelView;
  onViewChange: (view: RightPanelView) => void;
}

const RAIL_ITEMS: Array<{ id: RightPanelView; icon: typeof IconSettings; label: string }> = [
  { id: "configure", icon: IconSettings, label: "Configure" },
  { id: "health", icon: IconActivity, label: "Health" },
];

export function DomainRightRail({ activeView, onViewChange }: DomainRightRailProps) {
  return (
    <div className="hidden lg:flex flex-col items-center w-10 shrink-0 border-l border-border bg-background py-3 gap-1">
      {RAIL_ITEMS.map(({ id, icon: Icon, label }) => {
        const isActive = activeView === id;
        return (
          <button
            key={id}
            onClick={() => onViewChange(isActive ? "generate" : id)}
            className={cn(
              "w-8 h-8 grid place-items-center transition-colors",
              isActive
                ? "bg-primary/10 text-primary border border-primary/30"
                : "text-foreground-dim hover:text-foreground hover:bg-surface border border-transparent",
            )}
            title={isActive ? "Back to Generate" : label}
          >
            <Icon size={14} strokeWidth={1.5} />
          </button>
        );
      })}
    </div>
  );
}
