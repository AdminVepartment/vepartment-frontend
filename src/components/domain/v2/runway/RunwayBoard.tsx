"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  IconPlay, IconCheckCircle, IconClock, IconLoader,
  IconAlertCircle, IconBot, IconZap, IconCheckSquare,
  IconCalendar, IconRefresh, IconX, IconArrowRight,
  IconFlag, IconTarget, IconLayers,
} from "@/components/icons";
import type { RunwayTask, RunwayCounts } from "@/hooks/use-runway-tasks";
import type { RunwayStatus } from "@/lib/runway/types";

// ── Status config ────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, {
  label: string;
  color: string;
  icon: typeof IconPlay;
  description: string;
}> = {
  active:    { label: "Active", color: "#22C55E", icon: IconLoader, description: "Tasks currently executing" },
  blocked:   { label: "Blocked", color: "#EF4444", icon: IconAlertCircle, description: "Waiting on dependencies" },
  planned:   { label: "Planned", color: "#3B82F6", icon: IconTarget, description: "Execution plan generated" },
  queued:    { label: "Queued", color: "#F59E0B", icon: IconClock, description: "Awaiting plan generation" },
  complete:  { label: "Complete", color: "#71717A", icon: IconCheckCircle, description: "Successfully finished" },
  completed: { label: "Complete", color: "#71717A", icon: IconCheckCircle, description: "Successfully finished" },
  failed:    { label: "Failed", color: "#EF4444", icon: IconX, description: "Needs retry or intervention" },
  cancelled: { label: "Cancelled", color: "#52525B", icon: IconX, description: "Manually cancelled" },
};

// ── RunwayBoard ──────────────────────────────────────────────────────────────

interface RunwayBoardProps {
  domainColor: string;
  tasks: RunwayTask[];
  counts: RunwayCounts;
  loading: boolean;
  generating: boolean;
  onExecute: (taskId: string) => Promise<void>;
  onGenerate: () => Promise<void>;
  onStatusChange: (taskId: string, status: RunwayStatus, reason?: string) => Promise<void>;
}

export function RunwayBoard({
  domainColor,
  tasks,
  counts,
  loading,
  generating,
  onExecute,
  onGenerate,
  onStatusChange,
}: RunwayBoardProps) {
  const [expandedTask, setExpandedTask] = useState<string | null>(null);

  // Group tasks into sections by status
  const statusOrder = ["active", "blocked", "planned", "queued", "complete", "completed", "failed", "cancelled"];
  const sections = statusOrder
    .map((status) => ({
      status,
      config: STATUS_CONFIG[status],
      items: tasks.filter((t) => t.status === status),
    }))
    .filter((s) => s.items.length > 0);

  // Merge "completed" into "complete" display
  const mergedSections = sections.reduce<typeof sections>((acc, section) => {
    if (section.status === "completed") {
      const existing = acc.find((s) => s.status === "complete");
      if (existing) {
        existing.items = [...existing.items, ...section.items];
      } else {
        acc.push({ ...section, status: "complete", config: STATUS_CONFIG["complete"] });
      }
    } else {
      acc.push(section);
    }
    return acc;
  }, []);

  const doneCount = (counts.complete ?? 0) + (counts.completed ?? 0);

  // Empty state
  if (!loading && tasks.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background-deep">
        <div className="text-center px-8 max-w-[360px]">
          <IconCheckSquare size={24} strokeWidth={1.5} className="text-foreground-dim mx-auto mb-3" />
          <p className="text-[14px] text-foreground-muted mb-1">No execution units yet</p>
          <p className="text-[11px] text-foreground-dim mb-4">
            Approve concepts in Studio to create task triggers, then generate execution units from the knowledge graph.
          </p>
          <button
            onClick={() => onGenerate()}
            disabled={generating}
            className="flex items-center justify-center gap-2 mx-auto px-4 py-2 text-[11px] font-mono font-medium border transition-colors hover:bg-surface disabled:opacity-50"
            style={{ borderColor: `${domainColor}40`, color: domainColor }}
          >
            {generating ? (
              <IconLoader size={12} strokeWidth={1.5} className="animate-spin" />
            ) : (
              <IconZap size={12} strokeWidth={1.5} />
            )}
            {generating ? "Generating..." : "Generate from Knowledge"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-background-deep">
      <div className="max-w-[760px] mx-auto px-6 sm:px-10 py-8">
        {/* ── Summary bar ──────────────────────────────────────────── */}
        <div className="flex items-center gap-4 mb-8">
          <div className="flex items-center gap-3 flex-1">
            <div className="flex-1 h-2 bg-border">
              <div
                className="h-full transition-all duration-700"
                style={{
                  width: counts.total > 0 ? `${Math.round((doneCount / counts.total) * 100)}%` : "0%",
                  backgroundColor: domainColor,
                }}
              />
            </div>
            <span className="text-[12px] font-mono text-foreground tabular-nums font-medium">
              {doneCount}/{counts.total}
            </span>
          </div>
          <button
            onClick={() => onGenerate()}
            disabled={generating}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono font-medium border transition-colors hover:bg-surface disabled:opacity-50"
            style={{ borderColor: `${domainColor}40`, color: domainColor }}
          >
            {generating ? (
              <IconLoader size={10} strokeWidth={1.5} className="animate-spin" />
            ) : (
              <IconZap size={10} strokeWidth={1.5} />
            )}
            {generating ? "Generating..." : "Generate"}
          </button>
        </div>

        {/* ── Status sections ──────────────────────────────────────── */}
        {mergedSections.map((section, si) => {
          const cfg = section.config;
          return (
            <section key={section.status} className={cn(si > 0 && "mt-10")}>
              {/* Section divider */}
              {si > 0 && (
                <div className="flex items-center gap-4 mb-6">
                  <div className="flex-1 h-px" style={{ backgroundColor: `${cfg.color}30` }} />
                  <div className="flex items-center gap-2.5 px-3 py-1.5 border" style={{ borderColor: `${cfg.color}30` }}>
                    <div className="w-2 h-2" style={{ backgroundColor: cfg.color }} />
                    <span className="text-[9px] font-mono uppercase tracking-widest" style={{ color: cfg.color }}>
                      {cfg.label}
                    </span>
                  </div>
                  <div className="flex-1 h-px" style={{ backgroundColor: `${cfg.color}30` }} />
                </div>
              )}

              {/* Section header */}
              <div className="flex items-start gap-4 mb-5 px-4 py-3.5 border border-border" style={{ backgroundColor: `${cfg.color}05` }}>
                <div
                  className="w-9 h-9 grid place-items-center text-[12px] font-mono font-bold shrink-0"
                  style={{ backgroundColor: `${cfg.color}15`, border: `2px solid ${cfg.color}`, color: cfg.color }}
                >
                  {section.items.length}
                </div>
                <div className="flex-1 min-w-0 pt-0.5">
                  <h2 className="text-[18px] font-medium text-foreground">{cfg.label}</h2>
                  <p className="text-[12px] text-foreground-muted mt-0.5">{cfg.description}</p>
                </div>
              </div>

              {/* Task cards */}
              <div className="ml-12 space-y-3">
                {section.items.map((task) => (
                  <RunwayTaskCard
                    key={task.id}
                    task={task}
                    sectionColor={cfg.color}
                    domainColor={domainColor}
                    expanded={expandedTask === task.id}
                    onToggleExpand={() => setExpandedTask(expandedTask === task.id ? null : task.id)}
                    onExecute={() => onExecute(task.id)}
                    onRetry={() => onStatusChange(task.id, "queued")}
                    onCancel={() => onStatusChange(task.id, "cancelled")}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

// ── RunwayTaskCard ───────────────────────────────────────────────────────────

function RunwayTaskCard({
  task,
  sectionColor,
  domainColor,
  expanded,
  onToggleExpand,
  onExecute,
  onRetry,
  onCancel,
}: {
  task: RunwayTask;
  sectionColor: string;
  domainColor: string;
  expanded: boolean;
  onToggleExpand: () => void;
  onExecute: () => void;
  onRetry: () => void;
  onCancel: () => void;
}) {
  const timeAgo = (d: string | null) => {
    if (!d) return "";
    const ms = Date.now() - new Date(d).getTime();
    const min = Math.floor(ms / 60000);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    return `${Math.floor(hr / 24)}d ago`;
  };

  const shortId = task.kid?.split("-").slice(-1)[0]?.toUpperCase() ?? task.id.slice(-6);
  const statusCfg = STATUS_CONFIG[task.status] ?? STATUS_CONFIG["queued"];
  const StatusIcon = statusCfg.icon;
  const canExecute = task.status === "planned" || task.status === "queued" || task.status === "draft";
  const canRetry = task.status === "failed";
  const canCancel = task.status !== "complete" && task.status !== "completed" && task.status !== "cancelled";
  const hasLineage = task.lineage && task.lineage.source_concepts.length > 0;
  const hasPlan = task.execution_plan?.steps && task.execution_plan.steps.length > 0;

  return (
    <div className="border border-border bg-surface hover:bg-surface-raised transition-colors cursor-pointer" onClick={onToggleExpand}>
      <div className="h-[3px]" style={{ backgroundColor: sectionColor, opacity: task.status === "active" ? 0.8 : 0.3 }} />
      <div className="px-5 py-4">
        <div className="flex items-start gap-3">
          <div className={cn("shrink-0 mt-0.5", task.status === "active" && "animate-spin")}>
            <StatusIcon size={12} strokeWidth={1.5} style={{ color: statusCfg.color }} />
          </div>
          <div className="flex-1 min-w-0">
            {/* Header row */}
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono text-foreground-dim">{shortId}</span>
              {task.assigned_layer && (
                <span className="text-[9px] font-mono text-foreground-dim px-1.5 py-0.5 border border-border-subtle">
                  {task.assigned_layer}
                </span>
              )}
              {task.priority <= 2 && (
                <IconFlag size={10} strokeWidth={1.5} className="text-warning" />
              )}
              <span className="text-[10px] font-mono text-foreground-dim ml-auto">
                {timeAgo(task.started_at ?? task.created_at)}
              </span>
            </div>

            {/* Title */}
            <p className="text-[14px] font-medium text-foreground">{task.title}</p>

            {/* Knowledge lineage */}
            {hasLineage && (
              <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                <IconLayers size={10} strokeWidth={1.5} className="text-foreground-dim" />
                {task.lineage!.source_concepts.slice(0, 3).map((concept) => (
                  <span key={concept} className="text-[9px] font-mono px-1.5 py-0.5 border border-border-subtle text-foreground-dim">
                    {concept}
                  </span>
                ))}
                {task.lineage!.source_concepts.length > 3 && (
                  <span className="text-[9px] font-mono text-foreground-dim">
                    +{task.lineage!.source_concepts.length - 3}
                  </span>
                )}
              </div>
            )}

            {/* Agent */}
            {task.assigned_agent && (
              <div className="flex items-center gap-1.5 mt-2">
                <IconBot size={10} strokeWidth={1.5} className="text-foreground-dim" />
                <span className="text-[10px] font-mono text-foreground-dim">{task.assigned_agent}</span>
              </div>
            )}

            {/* Progress bar for active */}
            {task.status === "active" && (
              <div className="flex items-center gap-3 mt-3">
                <div className="flex-1 h-1.5 bg-border">
                  <div className="h-full animate-pulse" style={{ width: "60%", backgroundColor: sectionColor }} />
                </div>
                <span className="text-[10px] font-mono text-foreground-muted">Running...</span>
              </div>
            )}

            {/* Failure reason */}
            {task.status === "failed" && task.failure_reason && (
              <p className="text-[11px] text-error mt-2 font-mono">
                {task.failure_reason}
              </p>
            )}

            {/* Blocked reason */}
            {task.status === "blocked" && task.blocked_reason && (
              <p className="text-[11px] text-warning mt-2 font-mono">
                {task.blocked_reason}
              </p>
            )}

            {/* Expanded: execution plan details */}
            {expanded && hasPlan && (
              <div className="mt-4 pt-3 border-t border-border-subtle">
                <p className="text-[10px] font-mono text-foreground-dim uppercase tracking-wider mb-2">Execution Plan</p>
                {task.execution_plan!.objective && (
                  <p className="text-[12px] text-foreground-muted mb-3">{task.execution_plan!.objective}</p>
                )}
                <div className="space-y-1.5">
                  {task.execution_plan!.steps.map((step) => (
                    <div key={step.order} className="flex items-start gap-2">
                      <span className="text-[10px] font-mono text-foreground-dim shrink-0 w-4 text-right">{step.order}.</span>
                      <span className="text-[11px] text-foreground-muted">{step.action}</span>
                    </div>
                  ))}
                </div>
                {task.execution_plan!.channels.length > 0 && (
                  <div className="flex items-center gap-1.5 mt-3">
                    <span className="text-[9px] font-mono text-foreground-dim uppercase">Channels:</span>
                    {task.execution_plan!.channels.map((ch, i) => (
                      <span key={i} className="text-[9px] font-mono px-1.5 py-0.5 border border-border-subtle text-foreground-dim">
                        {ch.platform}
                      </span>
                    ))}
                  </div>
                )}
                {task.execution_plan!.monitoring.metrics_to_track.length > 0 && (
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="text-[9px] font-mono text-foreground-dim uppercase">Monitoring:</span>
                    {task.execution_plan!.monitoring.metrics_to_track.slice(0, 3).map((m, i) => (
                      <span key={i} className="text-[9px] font-mono px-1.5 py-0.5 border border-border-subtle text-foreground-dim">
                        {m.keyword} &ge;{m.threshold}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Action buttons */}
            <div className="flex items-center gap-2 mt-3">
              {canExecute && (
                <button
                  onClick={(e) => { e.stopPropagation(); onExecute(); }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono font-medium border transition-colors hover:bg-surface-raised"
                  style={{ borderColor: `${domainColor}40`, color: domainColor }}
                >
                  <IconPlay size={10} strokeWidth={1.5} />
                  Execute
                </button>
              )}
              {canRetry && (
                <button
                  onClick={(e) => { e.stopPropagation(); onRetry(); }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono font-medium border border-warning/40 text-warning transition-colors hover:bg-surface-raised"
                >
                  <IconRefresh size={10} strokeWidth={1.5} />
                  Retry
                </button>
              )}
              {canCancel && expanded && (
                <button
                  onClick={(e) => { e.stopPropagation(); onCancel(); }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono font-medium border border-border text-foreground-dim transition-colors hover:bg-surface-raised"
                >
                  <IconX size={10} strokeWidth={1.5} />
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
