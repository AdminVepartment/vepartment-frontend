"use client";

import { cn } from "@/lib/utils";
import {
  IconPencil, IconMessageSquare, IconFileText,
  IconCalendar, IconGauge, IconSettings,
} from "@/components/icons";
import type { ComponentType } from "react";

// ── Types ──────────────────────────────────────────────────────────────────

type TabKey = "studio" | "chat" | "assets" | "calendar" | "dashboard" | "configure";

interface DomainIconRailProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  domainColor: string;
}

// ── Tab definitions ────────────────────────────────────────────────────────

const TABS: { key: TabKey; label: string; icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }> }[] = [
  { key: "studio",    label: "Studio",  icon: IconPencil },
  { key: "chat",      label: "Chat",    icon: IconMessageSquare },
  { key: "assets",    label: "Assets",  icon: IconFileText },
  { key: "calendar",  label: "Calendar", icon: IconCalendar },
  { key: "dashboard", label: "Health",  icon: IconGauge },
];

const CONFIGURE_TAB = { key: "configure" as TabKey, label: "Config", icon: IconSettings };

// ── Component ──────────────────────────────────────────────────────────────

export function DomainIconRail({ activeTab, onTabChange, domainColor }: DomainIconRailProps) {
  return (
    <>
      {/* Desktop: vertical rail */}
      <nav className="hidden md:flex flex-col w-14 shrink-0 bg-surface border-r border-border h-full">
        <div className="flex flex-col gap-0.5 pt-1">
          {TABS.map(tab => (
            <RailButton
              key={tab.key}
              tab={tab}
              isActive={activeTab === tab.key}
              domainColor={domainColor}
              onClick={() => onTabChange(tab.key)}
            />
          ))}
        </div>
        <div className="mt-auto pb-2">
          <RailButton
            tab={CONFIGURE_TAB}
            isActive={activeTab === "configure"}
            domainColor={domainColor}
            onClick={() => onTabChange("configure")}
          />
        </div>
      </nav>

      {/* Mobile: fixed bottom bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-border bg-surface flex items-center">
        {[...TABS, CONFIGURE_TAB].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => onTabChange(tab.key)}
              className={cn(
                "flex-1 flex flex-col items-center justify-center gap-0.5 h-full transition-colors",
                isActive ? "text-foreground" : "text-foreground-dim",
              )}
              style={isActive ? { color: domainColor } : undefined}
              title={tab.label}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon size={16} strokeWidth={1.5} />
              <span className="text-[8px] font-mono uppercase tracking-wider">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}

// ── Rail button (desktop) ──────────────────────────────────────────────────

function RailButton({
  tab,
  isActive,
  domainColor,
  onClick,
}: {
  tab: { key: string; label: string; icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }> };
  isActive: boolean;
  domainColor: string;
  onClick: () => void;
}) {
  const Icon = tab.icon;
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative w-full flex flex-col items-center justify-center py-2.5 transition-colors",
        isActive
          ? "bg-surface-raised text-foreground"
          : "text-foreground-dim hover:bg-surface-raised/50 hover:text-foreground",
      )}
      style={isActive ? { borderLeft: `2px solid ${domainColor}`, paddingLeft: 0 } : { borderLeft: "2px solid transparent", paddingLeft: 0 }}
      title={tab.label}
      aria-current={isActive ? "page" : undefined}
    >
      <Icon size={16} strokeWidth={1.5} />
      <span className="text-[8px] font-mono uppercase tracking-wider mt-1">{tab.label}</span>
    </button>
  );
}
