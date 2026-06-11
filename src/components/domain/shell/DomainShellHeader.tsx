"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { IconSearch, IconPlay, IconPlus, IconUpload, IconArrowUpRight } from "@/components/icons";
import { UsageBadge } from "@/components/dashboard/usage-badge";
import type { ComponentType, CSSProperties } from "react";

type AnyIcon = ComponentType<{ size?: number; strokeWidth?: number | string; className?: string; style?: CSSProperties }>;

interface DomainShellHeaderProps {
  domainName: string;
  domainSlug: string;
  domainColor: string;
  domainStatus: string;
  presetCode?: string;
  DomainIcon: AnyIcon;
  deptSlug: string;
  deptName?: string;
  activeTab: string;
}

export function DomainShellHeader({
  domainName, domainSlug, domainColor, domainStatus,
  presetCode, DomainIcon, deptSlug, deptName, activeTab,
}: DomainShellHeaderProps) {
  return (
    <>
      {/* Breadcrumb bar */}
      <header className="flex items-center gap-4 h-12 px-6 border-b border-border shrink-0 bg-background">
        <div className="flex items-center gap-2 text-[11px] font-mono whitespace-nowrap">
          <Link href={`/dashboard/${deptSlug}`} className="text-foreground-muted hover:text-foreground transition-colors">
            {deptName ?? deptSlug}
          </Link>
          <span className="text-foreground-dim">/</span>
          <span className="text-foreground">{domainSlug}</span>
        </div>
        <div className="flex-1" />
        <UsageBadge />
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 border border-border text-[11px] font-mono text-foreground-dim w-[220px]">
          <IconSearch size={12} strokeWidth={1.5} />
          <span className="flex-1">search…</span>
          <kbd className="px-1.5 py-px border border-border text-[10px] font-mono text-foreground-muted bg-background">⌘K</kbd>
        </div>
      </header>

      {/* Domain header */}
      <div className="px-6 sm:px-8 pt-5 sm:pt-7 pb-4 sm:pb-5 border-b border-border-subtle shrink-0">
        <div className="flex items-center gap-4">
          <div
            className="w-9 h-9 border grid place-items-center shrink-0"
            style={{ borderColor: `${domainColor}50`, color: domainColor, backgroundColor: `${domainColor}08` }}
          >
            <DomainIcon size={16} strokeWidth={1.5} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[20px] font-medium text-foreground">{domainName}</div>
            <div className="flex items-center gap-3 mt-1 text-foreground-dim whitespace-nowrap flex-wrap">
              <span className="text-[11px] font-mono">{presetCode ?? domainSlug.toUpperCase()}</span>
              <span className="w-[3px] h-[3px] bg-foreground-dim shrink-0" />
              <span className="text-[11px] font-mono">L2 · agent leads</span>
              <span className="w-[3px] h-[3px] bg-foreground-dim shrink-0" />
              <span className="text-[11px] font-mono flex items-center gap-1.5 text-foreground-muted">
                <span
                  className="w-[5px] h-[5px] shrink-0"
                  style={{ backgroundColor: domainStatus === "active" ? "#22C55E" : "#71717A" }}
                />
                {domainStatus}
              </span>
            </div>
          </div>

          {/* Contextual action buttons */}
          {activeTab === "studio" && (
            <button className="hidden sm:flex items-center gap-1.5 h-7 px-2.5 border border-border text-foreground-dim hover:text-foreground hover:border-foreground-muted transition-colors text-[11px] font-medium shrink-0">
              <IconPlay size={10} />
              Generate
            </button>
          )}
          {activeTab === "assets" && (
            <button className="hidden sm:flex items-center gap-1.5 h-7 px-2.5 border border-border text-foreground-dim hover:text-foreground hover:border-foreground-muted transition-colors text-[11px] font-medium shrink-0">
              <IconUpload size={10} />
              Import
            </button>
          )}

          <Link
            href={`/dashboard/${deptSlug}`}
            className="flex items-center justify-center w-7 h-7 border border-border text-foreground-dim hover:text-foreground hover:border-foreground-muted transition-colors shrink-0"
            title={deptName ?? "Back to department"}
          >
            <IconArrowUpRight size={10} />
          </Link>
        </div>
      </div>
    </>
  );
}
