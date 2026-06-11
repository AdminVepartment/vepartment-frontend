"use client";

import { cn } from "@/lib/utils";
import { IconSparkles, IconWorkflow, IconGauge } from "@/components/icons";

export type MainView = "studio" | "runway" | "editorial";

interface DomainLeftRailProps {
  activeView: MainView;
  onViewChange: (view: MainView) => void;
}

const RAIL_ITEMS: Array<{ id: MainView; icon: typeof IconSparkles; label: string; shortLabel: string }> = [
  { id: "studio", icon: IconSparkles, label: "Studio", shortLabel: "STD" },
  { id: "runway", icon: IconWorkflow, label: "Runway", shortLabel: "RWY" },
  { id: "editorial", icon: IconGauge, label: "Editorial", shortLabel: "EDT" },
];

export function DomainLeftRail({ activeView, onViewChange }: DomainLeftRailProps) {
  return (
    <div className="hidden lg:flex flex-col items-center w-10 shrink-0 border-r border-border bg-background py-3 gap-1">
      {RAIL_ITEMS.map(({ id, icon: Icon, label, shortLabel }) => {
        const isActive = activeView === id;
        return (
          <button
            key={id}
            onClick={() => onViewChange(id)}
            className={cn(
              "w-8 h-8 grid place-items-center transition-colors relative group",
              isActive
                ? "bg-primary/10 text-primary border border-primary/30"
                : "text-foreground-dim hover:text-foreground hover:bg-surface border border-transparent",
            )}
            title={label}
          >
            <Icon size={14} strokeWidth={1.5} />
            {/* Label tooltip */}
            <span className="absolute left-full ml-2 px-2 py-1 bg-surface border border-border text-[9px] font-mono text-foreground whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
