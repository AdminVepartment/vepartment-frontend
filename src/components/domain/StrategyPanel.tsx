"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { IconLoader, IconTarget, IconCalendar, IconList, IconLightbulb, IconChevronDown, IconChevronRight, IconAlertTriangle, IconCheck, IconArchive } from "@/components/icons";
import { Progress } from "@/components/ui/progress";
import { TimelineBar } from "@/components/ui/timeline-bar";
import { useStrategyData, type PlanArtifact } from "@/hooks/use-strategy-data";

// ── Helpers ─────────────────────────────────────────────────────────────────

function priorityColor(priority: string): string {
  if (priority === "critical") return "border-error/40 text-error";
  if (priority === "high") return "border-warning/40 text-warning";
  return "border-border text-foreground-dim";
}

function progressColor(pct: number): string {
  if (pct >= 80) return "text-success";
  if (pct >= 50) return "text-warning";
  return "text-error";
}

// ── Component ───────────────────────────────────────────────────────────────

interface StrategyPanelProps {
  domainId: string;
}

export function StrategyPanel({ domainId }: StrategyPanelProps) {
  const { data, loading, refresh } = useStrategyData(domainId);
  const [expandedPlan, setExpandedPlan] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 gap-2 text-foreground-dim">
        <IconLoader size={14} className="animate-spin" />
        <span className="text-label-sm font-mono">Loading strategy data...</span>
      </div>
    );
  }

  if (!data) return null;

  const { goals, plans, schedules, proposals } = data;
  const isEmpty = goals.length === 0 && plans.length === 0 && schedules.length === 0 && proposals.length === 0;

  async function handleArchiveProposal(id: string) {
    await fetch("/api/artifacts", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    refresh();
  }

  return (
    <div className="space-y-4 p-4">
      {/* ── Active Goals ─────────────────────────────────────────────── */}
      {goals.length > 0 && (
        <div className="border border-border bg-surface p-4">
          <div className="flex items-center gap-2 mb-3">
            <IconTarget size={14} className="text-primary" />
            <span className="text-os-title-sm text-foreground-dim">ACTIVE GOALS</span>
            <span className="text-label-sm text-foreground-dim ml-auto">{goals.length}</span>
          </div>
          <div className="space-y-2">
            {goals.map((g) => {
              const target = g.target_value ?? 100;
              const current = g.current_value ?? 0;
              const pct = target > 0 ? Math.round((current / target) * 100) : 0;

              return (
                <div key={g.id} className={cn("border p-3", priorityColor(g.priority))}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-body-sm text-foreground">{g.goal_name || g.title}</span>
                      <span className="text-[8px] font-mono px-1.5 py-px border border-border text-foreground-dim">
                        {g.concept_id}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {g.deadline && (
                        <span className="text-label-sm text-foreground-dim">{g.deadline}</span>
                      )}
                      <span className={cn("text-data-sm font-mono font-bold", progressColor(pct))}>
                        {pct}%
                      </span>
                    </div>
                  </div>
                  <Progress value={pct} className="h-1" />
                  <div className="flex justify-between mt-1">
                    <span className="text-label-sm text-foreground-dim">
                      {g.metric_name}: {current}{g.unit === "percent" ? "%" : ` ${g.unit}`}
                    </span>
                    <span className="text-label-sm text-foreground-dim">
                      target: {target}{g.unit === "percent" ? "%" : ` ${g.unit}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Plans ────────────────────────────────────────────────────── */}
      {plans.length > 0 && (
        <div className="border border-border bg-surface p-4">
          <div className="flex items-center gap-2 mb-3">
            <IconList size={14} className="text-primary" />
            <span className="text-os-title-sm text-foreground-dim">PLANS</span>
            <span className="text-label-sm text-foreground-dim ml-auto">{plans.length}</span>
          </div>
          <div className="space-y-2">
            {plans.map((p: PlanArtifact) => {
              const isExpanded = expandedPlan === p.id;

              return (
                <div key={p.id} className="border border-border">
                  <button
                    className="w-full flex items-center justify-between p-3 hover:bg-surface-raised transition-colors"
                    onClick={() => setExpandedPlan(isExpanded ? null : p.id)}
                  >
                    <div className="flex items-center gap-2">
                      {isExpanded ? <IconChevronDown size={12} /> : <IconChevronRight size={12} />}
                      <span className="text-body-sm text-foreground">{p.goal || p.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-data-sm font-mono text-foreground-muted">
                        {p.steps.length} steps
                      </span>
                      <span className={cn(
                        "text-[8px] font-mono px-1.5 py-px border",
                        p.confidence >= 0.7 ? "border-success/40 text-success" : "border-warning/40 text-warning",
                      )}>
                        {Math.round(p.confidence * 100)}% confidence
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-border p-3 space-y-2">
                      {p.steps.map((step, i) => (
                        <div key={i} className="flex items-start gap-3 pl-2">
                          <span className="text-data-sm font-mono text-foreground-dim shrink-0 w-5">{step.step}.</span>
                          <div className="flex-1">
                            <span className="text-body-sm text-foreground">{step.action}</span>
                            {step.tool && (
                              <span className="text-label-sm text-foreground-dim ml-2">via {step.tool}</span>
                            )}
                          </div>
                        </div>
                      ))}

                      {p.risks.length > 0 && (
                        <div className="border-t border-border pt-2 mt-2">
                          <span className="text-os-title-sm text-warning flex items-center gap-1">
                            <IconAlertTriangle size={10} /> RISKS
                          </span>
                          {p.risks.map((risk, i) => (
                            <span key={i} className="text-body-sm text-foreground-muted block mt-1">- {risk}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Schedules ────────────────────────────────────────────────── */}
      {schedules.length > 0 && (
        <div className="border border-border bg-surface p-4">
          <div className="flex items-center gap-2 mb-3">
            <IconCalendar size={14} className="text-primary" />
            <span className="text-os-title-sm text-foreground-dim">SCHEDULES</span>
            <span className="text-label-sm text-foreground-dim ml-auto">{schedules.length}</span>
          </div>
          <div className="space-y-2">
            {schedules.map((s) => (
              <TimelineBar
                key={s.id}
                title={s.title}
                startDate={s.start_date}
                endDate={s.end_date}
                milestones={s.milestones ?? []}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── Innovation Proposals ──────────────────────────────────────── */}
      {proposals.length > 0 && (
        <div className="border border-border bg-surface p-4">
          <div className="flex items-center gap-2 mb-3">
            <IconLightbulb size={14} className="text-primary" />
            <span className="text-os-title-sm text-foreground-dim">INNOVATION PROPOSALS</span>
            <span className="text-label-sm text-foreground-dim ml-auto">{proposals.length}</span>
          </div>
          <div className="space-y-2">
            {proposals.map((p) => (
              <div key={p.id} className={cn("border p-3", priorityColor(p.priority))}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-body-sm text-foreground">{p.title}</span>
                    <span className="text-[8px] font-mono px-1.5 py-px border border-border text-foreground-dim">
                      {p.proposal_type}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      className="text-[8px] font-mono px-1.5 py-px border border-success/40 text-success hover:bg-success/10 transition-colors"
                      onClick={() => {
                        fetch("/api/artifacts", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: p.id, status: "active" }),
                        }).then(() => refresh());
                      }}
                    >
                      <IconCheck size={8} className="inline mr-0.5" />APPROVE
                    </button>
                    <button
                      className="text-[8px] font-mono px-1.5 py-px border border-border text-foreground-dim hover:bg-surface-raised transition-colors"
                      onClick={() => handleArchiveProposal(p.id)}
                    >
                      <IconArchive size={8} className="inline mr-0.5" />ARCHIVE
                    </button>
                  </div>
                </div>
                <span className="text-body-sm text-foreground-muted">{p.description}</span>
                {p.rationale && (
                  <span className="text-label-sm text-foreground-dim block mt-1">{p.rationale}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Empty State ──────────────────────────────────────────────── */}
      {isEmpty && (
        <div className="border border-border bg-surface p-8 flex flex-col items-center justify-center">
          <IconTarget size={24} className="text-foreground-dim mb-3" />
          <p className="text-[13px] text-foreground-muted mb-1">No strategy data yet</p>
          <p className="text-[11px] text-foreground-dim max-w-xs text-center leading-relaxed">
            Strategy plans, goals, and schedules are created as you work with the domain. Ask Ori to build a strategy plan or set KPIs to get started.
          </p>
        </div>
      )}
    </div>
  );
}
