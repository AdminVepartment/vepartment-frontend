"use client";

import { useState } from "react";
import Link from "next/link";
import {
  IconSparkles, IconHome, IconLayers, IconWorkflow, IconBot, IconFileText,
  IconFilter, IconX, IconArrowLeft,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { useActivity } from "@/lib/activity-store";
import { useDashboard } from "../dashboard-context";
import type { ComponentType } from "react";

type AnyIcon = ComponentType<{ size?: number; className?: string }>;

const ICON_MAP: Record<string, AnyIcon> = {
  account:    IconSparkles,
  workspace:  IconHome,
  department: IconLayers,
  domain:     IconWorkflow,
  agent:      IconBot,
  default:    IconFileText,
};

type FilterType = "all" | "account" | "workspace" | "department" | "domain" | "agent";

export default function ActivityPage() {
  const { entries } = useActivity();
  const { departments } = useDashboard();
  const [filter, setFilter] = useState<FilterType>("all");
  const [deptFilter, setDeptFilter] = useState<string>("all");

  const filtered = entries
    .filter(e => filter === "all" || e.icon === filter)
    .filter(e => deptFilter === "all" || e.dept === deptFilter);

  const uniqueDepts = [...new Set(entries.map(e => e.dept).filter(Boolean))];

  return (
    <div className="flex bg-background text-foreground w-full h-screen overflow-hidden">
      <DashboardSidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Activity" }]} />

        <main className="flex-1 overflow-auto bg-background">
          <div className="max-w-[800px] mx-auto px-4 py-6 lg:px-10 lg:py-8">

            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-module-lg font-medium text-foreground">Recent Activity</h1>
                <p className="text-label-sm text-foreground-dim font-mono mt-1">{entries.length} events total · {filtered.length} shown</p>
              </div>
            </div>

            {/* Filters */}
            <div className="flex items-center gap-2 mb-6 flex-wrap">
              <IconFilter size={11} className="text-foreground-dim shrink-0" />

              {/* Type filter */}
              {(["all", "department", "domain", "agent", "workspace", "account"] as FilterType[]).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn(
                    "h-7 px-2.5 text-[9px] font-mono uppercase tracking-[0.08em] border transition-colors",
                    filter === f
                      ? "border-foreground/20 bg-surface-raised text-foreground"
                      : "border-transparent text-foreground-dim hover:text-foreground"
                  )}
                >
                  {f === "all" ? "All" : f}
                </button>
              ))}

              {/* Department filter */}
              {uniqueDepts.length > 1 && (
                <>
                  <div className="w-px h-4 bg-border mx-1" />
                  {["all", ...uniqueDepts].map(d => {
                    const deptMatch = departments.find(dep => dep.name === d);
                    const deptColor = deptMatch ? `hsl(var(--dept-${deptMatch.slug}-main))` : undefined;
                    return (
                      <button
                        key={d}
                        onClick={() => setDeptFilter(d)}
                        className={cn(
                          "h-7 px-2.5 text-[9px] font-mono uppercase tracking-[0.08em] border transition-colors flex items-center gap-1",
                          deptFilter === d
                            ? "border-foreground/20 bg-surface-raised text-foreground"
                            : "border-transparent text-foreground-dim hover:text-foreground"
                        )}
                      >
                        {d !== "all" && deptColor && <div className="w-1.5 h-1.5" style={{ backgroundColor: deptColor }} />}
                        {d === "all" ? "All depts" : d}
                      </button>
                    );
                  })}
                </>
              )}

              {(filter !== "all" || deptFilter !== "all") && (
                <button
                  onClick={() => { setFilter("all"); setDeptFilter("all"); }}
                  className="flex items-center gap-1 h-7 px-2 text-foreground-dim hover:text-foreground transition-colors"
                >
                  <IconX size={9} />
                  <span className="text-[9px] font-mono">Clear</span>
                </button>
              )}
            </div>

            {/* Activity list */}
            {filtered.length === 0 ? (
              <div className="flex items-center justify-center px-4 py-16 bg-surface border border-border-subtle">
                <span className="text-label-sm text-foreground-dim font-mono">No activity matching filters</span>
              </div>
            ) : (
              <div className="border border-border bg-surface divide-y divide-border-subtle">
                {filtered.map((entry) => {
                  const EntryIcon = ICON_MAP[entry.icon] ?? ICON_MAP.default;
                  const deptMatch = departments.find(d => d.name === entry.dept);
                  const deptColor = deptMatch ? `hsl(var(--dept-${deptMatch.slug}-main))` : undefined;
                  const deptHref = deptMatch ? `/dashboard/${deptMatch.slug}` : null;

                  return (
                    <div key={entry.id} className="flex items-start gap-3 px-5 py-4 hover:bg-surface-raised/50 transition-colors">
                      <div className="w-7 h-7 flex items-center justify-center border border-border-subtle shrink-0 mt-0.5">
                        <EntryIcon size={13} className="text-foreground-dim" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-body-sm text-foreground leading-snug">{entry.title}</p>
                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                          {entry.dept && entry.dept !== "System" && deptHref ? (
                            <Link
                              href={deptHref}
                              className="flex items-center gap-1 px-1.5 py-0.5 border text-[8px] font-mono uppercase tracking-[0.06em] hover:border-foreground-muted transition-colors"
                              style={{ borderColor: deptColor ? `${deptColor}40` : undefined, color: deptColor }}
                            >
                              <div className="w-1.5 h-1.5" style={{ backgroundColor: deptColor }} />
                              {entry.dept}
                            </Link>
                          ) : entry.dept ? (
                            <span className="text-[8px] font-mono uppercase tracking-[0.06em] text-foreground-dim px-1.5 py-0.5 border border-border-subtle">{entry.dept}</span>
                          ) : null}
                          <span className="text-[8px] font-mono uppercase tracking-[0.06em] text-foreground-dim px-1.5 py-0.5 border border-border-subtle">{entry.icon}</span>
                          {entry.context && (
                            <span className="text-label-sm text-foreground-dim">{entry.context}</span>
                          )}
                        </div>
                      </div>
                      <span className="text-label-sm text-foreground-dim font-mono shrink-0 mt-0.5">{entry.time}</span>
                    </div>
                  );
                })}
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}
