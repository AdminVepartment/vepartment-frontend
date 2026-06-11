"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import {
  IconCheckCircle, IconClock, IconLoader, IconTarget,
  IconZap, IconLayers, IconSend, IconSettings2,
  IconRefresh, IconAlertCircle, IconFlag,
  IconWorkflow, IconRepeat2, IconArrowRight,
  IconPlug, IconMessageSquare, IconBot,
} from "@/components/icons";
import type { RunwayTask, RunwayCounts } from "@/hooks/use-runway-tasks";

// ── Task type icons ──────────────────────────────────────────────────────────

const TASK_TYPE_CONFIG = [
  { id: "campaign", label: "Campaign", icon: IconFlag, description: "Multi-channel initiatives" },
  { id: "process", label: "Process", icon: IconWorkflow, description: "Recurring workflows" },
  { id: "transaction", label: "Transaction", icon: IconArrowRight, description: "Discrete actions" },
  { id: "integration", label: "Integration", icon: IconPlug, description: "System connections" },
  { id: "communication", label: "Communication", icon: IconSend, description: "Stakeholder updates" },
  { id: "automation", label: "Automation", icon: IconRepeat2, description: "Autonomous workflows" },
];

// ── Props ────────────────────────────────────────────────────────────────────

interface RunwaySidebarProps {
  domainColor: string;
  domainName: string;
  tasks: RunwayTask[];
  counts: RunwayCounts;
  loading: boolean;
  generating: boolean;
  approvedConcepts: Array<{ id: string; label: string }>;
  onGenerate: () => void;
  onSelectTask: (taskId: string) => void;
  onSuggest: (prompt: string) => void;
}

export function RunwaySidebar({
  domainColor,
  domainName,
  tasks,
  counts,
  loading,
  generating,
  approvedConcepts,
  onGenerate,
  onSelectTask,
  onSuggest,
}: RunwaySidebarProps) {
  const doneCount = (counts.complete ?? 0) + (counts.completed ?? 0);
  const statusColor = (s: string) =>
    s === "active" ? "#22C55E" : s === "planned" ? "#3B82F6"
    : s === "queued" ? "#F59E0B" : s === "failed" ? "#EF4444"
    : s === "blocked" ? "#EF4444" : "#71717A";

  return (
    <aside className="hidden lg:flex flex-col w-[260px] shrink-0 border-r border-border bg-background overflow-hidden">
      {/* ── Header ── */}
      <div className="px-5 pt-5 pb-4 border-b border-border shrink-0">
        <div className="text-os-title-sm text-foreground-muted mb-2">RUNWAY</div>
        <p className="text-[11px] text-foreground-dim">
          Execute from approved knowledge
        </p>
        {counts.total > 0 && (
          <div className="flex items-center gap-3 mt-3">
            <div className="flex-1 h-1.5 bg-border">
              <div
                className="h-full transition-all duration-700"
                style={{ width: `${counts.total > 0 ? Math.round((doneCount / counts.total) * 100) : 0}%`, backgroundColor: domainColor }}
              />
            </div>
            <span className="text-[10px] font-mono text-foreground-dim tabular-nums">
              {doneCount}/{counts.total}
            </span>
          </div>
        )}
      </div>

      {/* ── Scope: task types ── */}
      <div className="px-4 py-3 border-b border-border shrink-0">
        <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-widest mb-2">Scope</div>
        <div className="flex flex-wrap gap-1">
          {TASK_TYPE_CONFIG.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onSuggest(`I want to create a ${label.toLowerCase()} for ${domainName}`)}
              className="flex items-center gap-1 px-2 py-1 text-[9px] font-mono text-foreground-dim border border-border-subtle hover:border-border hover:text-foreground transition-colors"
              title={`Create a ${label.toLowerCase()}`}
            >
              <Icon size={9} strokeWidth={1.5} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Approved knowledge ── */}
      <div className="px-4 py-3 border-b border-border shrink-0 max-h-[200px] overflow-y-auto">
        <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-widest mb-2">
          Approved Knowledge
        </div>
        {approvedConcepts.length === 0 ? (
          <p className="text-[10px] text-foreground-dim">
            No approved concepts yet. Approve concepts in Studio first.
          </p>
        ) : (
          <div className="space-y-1">
            {approvedConcepts.map((concept) => (
              <button
                key={concept.id}
                onClick={() => onSuggest(`Execute based on the approved "${concept.label}" concept`)}
                className="w-full flex items-center gap-2 px-2 py-1.5 text-left hover:bg-surface transition-colors group"
              >
                <IconCheckCircle size={10} strokeWidth={1.5} className="text-success shrink-0" />
                <span className="text-[10px] text-foreground-muted group-hover:text-foreground truncate">
                  {concept.label}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Execution history ── */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-4 py-3">
          <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-widest mb-2">
            Execution History
          </div>
          {loading ? (
            <div className="flex items-center gap-2 py-4 justify-center">
              <IconLoader size={12} strokeWidth={1.5} className="text-foreground-dim animate-spin" />
              <span className="text-[10px] text-foreground-dim">Loading...</span>
            </div>
          ) : tasks.length === 0 ? (
            <p className="text-[10px] text-foreground-dim py-2">
              No execution units yet. Chat to create your first task.
            </p>
          ) : (
            <div className="space-y-0.5">
              {tasks.map((task) => (
                <button
                  key={task.id}
                  onClick={() => onSelectTask(task.id)}
                  className="w-full flex items-start gap-2 px-2 py-2 text-left hover:bg-surface transition-colors group border-b border-border-subtle"
                >
                  <div
                    className={cn("w-[5px] h-[5px] shrink-0 mt-1.5", task.status === "active" && "animate-pulse")}
                    style={{ backgroundColor: statusColor(task.status) }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] text-foreground-muted group-hover:text-foreground truncate">
                      {task.title}
                    </p>
                    <p className="text-[9px] font-mono text-foreground-dim mt-0.5">
                      {task.status}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Footer: generate button ── */}
      <div className="px-4 py-3 border-t border-border shrink-0">
        <button
          onClick={onGenerate}
          disabled={generating || approvedConcepts.length === 0}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-[10px] font-mono font-medium border transition-colors hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ borderColor: `${domainColor}40`, color: domainColor }}
        >
          {generating ? (
            <IconLoader size={10} strokeWidth={1.5} className="animate-spin" />
          ) : (
            <IconZap size={10} strokeWidth={1.5} />
          )}
          {generating ? "Generating..." : "Auto-Generate Units"}
        </button>
      </div>
    </aside>
  );
}
