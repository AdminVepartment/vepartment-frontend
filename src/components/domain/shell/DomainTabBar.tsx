"use client";

import { cn } from "@/lib/utils";
import { IconFileText, IconLayoutList } from "@/components/icons";

export type DomainTab = "studio" | "runway" | "editorial" | "tasks" | "assets" | "calendar" | "dashboard" | "health" | "activity" | "configure";
export type TaskMode = "doc" | "list";
export type HealthSub = "pipeline" | "stack" | "loom";

const TABS: { key: DomainTab; label: string }[] = [
  { key: "studio",    label: "Studio" },
  { key: "tasks",     label: "Tasks" },
  { key: "assets",    label: "Assets" },
  { key: "calendar",  label: "Calendar" },
  { key: "dashboard", label: "Dashboard" },
  { key: "health",    label: "Health" },
  { key: "activity",  label: "Activity" },
  { key: "configure", label: "Configure" },
];

interface DomainTabBarProps {
  activeTab: DomainTab;
  onTabChange: (tab: DomainTab) => void;
  taskMode?: TaskMode;
  onTaskModeChange?: (mode: TaskMode) => void;
  healthSub?: HealthSub;
  onHealthSubChange?: (sub: HealthSub) => void;
}

export function DomainTabBar({
  activeTab, onTabChange,
  taskMode, onTaskModeChange,
  healthSub, onHealthSubChange,
}: DomainTabBarProps) {
  return (
    <div className="flex border-b border-border pl-6 shrink-0 overflow-x-auto scrollbar-none">
      {TABS.map(t => (
        <button
          key={t.key}
          onClick={() => onTabChange(t.key)}
          className={cn(
            "relative px-4 py-3 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0",
            activeTab === t.key ? "text-foreground" : "text-foreground-dim hover:text-foreground-muted",
          )}
        >
          {t.label}
          {activeTab === t.key && (
            <span className="absolute left-4 right-4 bottom-[-1px] h-0.5 bg-foreground" />
          )}
        </button>
      ))}
      <div className="flex-1" />

      {/* Task mode toggle */}
      {activeTab === "tasks" && onTaskModeChange && (
        <div className="flex items-center border border-border mr-4 my-auto shrink-0">
          <button
            onClick={() => onTaskModeChange("doc")}
            className={cn(
              "px-2.5 py-1 text-[11px] font-medium transition-colors flex items-center gap-1.5",
              taskMode === "doc" ? "bg-surface text-foreground" : "text-foreground-dim hover:text-foreground-muted",
            )}
          >
            <IconFileText size={11} strokeWidth={1.5} />
            Doc
          </button>
          <button
            onClick={() => onTaskModeChange("list")}
            className={cn(
              "px-2.5 py-1 text-[11px] font-medium transition-colors border-l border-border flex items-center gap-1.5",
              taskMode === "list" ? "bg-surface text-foreground" : "text-foreground-dim hover:text-foreground-muted",
            )}
          >
            <IconLayoutList size={11} strokeWidth={1.5} />
            List
          </button>
        </div>
      )}

      {/* Health subtab toggle */}
      {activeTab === "health" && onHealthSubChange && (
        <div className="flex items-center border border-border mr-4 my-auto shrink-0">
          {(["pipeline", "stack", "loom"] as HealthSub[]).map((s, i) => (
            <button
              key={s}
              onClick={() => onHealthSubChange(s)}
              className={cn(
                "px-2.5 py-1 text-[11px] font-medium transition-colors capitalize",
                i > 0 && "border-l border-border",
                healthSub === s ? "bg-surface text-foreground" : "text-foreground-dim hover:text-foreground-muted",
              )}
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
