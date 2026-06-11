"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { IconShield, IconPlay, IconX, IconTarget, IconLayers, IconAlertCircle } from "@/components/icons";
import type { RunwayTask } from "@/hooks/use-runway-tasks";

interface LaunchGateProps {
  task: RunwayTask;
  hasLevel: number;
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * HAS-aware launch confirmation dialog.
 * - HAS 1-2: Single click confirmation
 * - HAS 3-4: Shows execution plan, requires explicit confirm
 * - HAS 5: Shows plan + requires typing "LAUNCH" to confirm
 */
export function LaunchGate({ task, hasLevel, open, onConfirm, onCancel }: LaunchGateProps) {
  const [confirmText, setConfirmText] = useState("");

  if (!open) return null;

  const plan = task.execution_plan;
  const needsTypedConfirm = hasLevel >= 5;
  const canConfirm = needsTypedConfirm ? confirmText.toUpperCase() === "LAUNCH" : true;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80">
      <div className="w-full max-w-[480px] mx-4 border border-border bg-surface">
        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-border">
          <IconShield size={16} strokeWidth={1.5} className="text-primary" />
          <div>
            <h3 className="text-[14px] font-medium text-foreground">Launch Gate</h3>
            <p className="text-[10px] font-mono text-foreground-dim">
              HAS Level {hasLevel} — {hasLevel <= 2 ? "Supervised" : hasLevel <= 4 ? "Human confirms" : "Manual execution"}
            </p>
          </div>
          <button onClick={onCancel} className="ml-auto p-1 text-foreground-dim hover:text-foreground transition-colors">
            <IconX size={14} strokeWidth={1.5} />
          </button>
        </div>

        {/* Task summary */}
        <div className="px-6 py-4 border-b border-border-subtle">
          <p className="text-[13px] font-medium text-foreground mb-1">{task.title}</p>
          {task.assigned_layer && (
            <div className="flex items-center gap-2 mt-2">
              <IconLayers size={10} strokeWidth={1.5} className="text-foreground-dim" />
              <span className="text-[10px] font-mono text-foreground-dim">{task.assigned_layer} layer</span>
            </div>
          )}
          {task.lineage && task.lineage.source_concepts.length > 0 && (
            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
              <span className="text-[9px] font-mono text-foreground-dim uppercase">From:</span>
              {task.lineage.source_concepts.map((c) => (
                <span key={c} className="text-[9px] font-mono px-1.5 py-0.5 border border-border-subtle text-foreground-dim">
                  {c}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Execution plan (HAS 3+) */}
        {hasLevel >= 3 && plan?.steps && plan.steps.length > 0 && (
          <div className="px-6 py-4 border-b border-border-subtle max-h-[200px] overflow-y-auto">
            <p className="text-[10px] font-mono text-foreground-dim uppercase tracking-wider mb-2">Execution Plan</p>
            {plan.objective && (
              <p className="text-[12px] text-foreground-muted mb-3">{plan.objective}</p>
            )}
            <div className="space-y-1.5">
              {plan.steps.map((step) => (
                <div key={step.order} className="flex items-start gap-2">
                  <span className="text-[10px] font-mono text-foreground-dim shrink-0 w-4 text-right">{step.order}.</span>
                  <div className="flex-1">
                    <span className="text-[11px] text-foreground-muted">{step.action}</span>
                    <span className="text-[9px] font-mono text-foreground-dim ml-2">[{step.tool_or_agent}]</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Monitoring config */}
        {plan?.monitoring?.metrics_to_track && plan.monitoring.metrics_to_track.length > 0 && (
          <div className="px-6 py-3 border-b border-border-subtle">
            <p className="text-[10px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Editorial will monitor</p>
            <div className="flex items-center gap-1.5 flex-wrap">
              {plan.monitoring.metrics_to_track.map((m, i) => (
                <span key={i} className="text-[9px] font-mono px-1.5 py-0.5 border border-border-subtle text-foreground-dim">
                  {m.keyword} &ge;{m.threshold}%
                </span>
              ))}
            </div>
          </div>
        )}

        {/* HAS 5: typed confirmation */}
        {needsTypedConfirm && (
          <div className="px-6 py-4 border-b border-border-subtle">
            <div className="flex items-center gap-2 mb-2">
              <IconAlertCircle size={12} strokeWidth={1.5} className="text-warning" />
              <p className="text-[11px] text-foreground-muted">
                Type <span className="font-mono font-medium text-foreground">LAUNCH</span> to confirm execution
              </p>
            </div>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Type LAUNCH"
              className="w-full px-3 py-2 bg-background border border-border text-[12px] font-mono text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-primary"
            />
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-3 px-6 py-4">
          <button
            onClick={onCancel}
            className="flex items-center gap-1.5 px-4 py-2 text-[11px] font-mono font-medium border border-border text-foreground-dim transition-colors hover:bg-surface-raised"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!canConfirm}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2 text-[11px] font-mono font-medium border transition-colors",
              canConfirm
                ? "border-primary/40 text-primary hover:bg-primary/10"
                : "border-border text-foreground-dim opacity-50 cursor-not-allowed",
            )}
          >
            <IconPlay size={12} strokeWidth={1.5} />
            {hasLevel <= 2 ? "Launch" : "Confirm Launch"}
          </button>
        </div>
      </div>
    </div>
  );
}
