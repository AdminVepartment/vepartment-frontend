"use client";

import { cn } from "@/lib/utils";
import { IconLoader, IconTrendingDown, IconTrendingUp, IconMinus, IconAlertTriangle, IconCheckCircle, IconShield } from "@/components/icons";
import { RadarChart } from "@/components/ui/radar-chart";
import { Progress } from "@/components/ui/progress";
import { useHealthData } from "@/hooks/use-health-data";

// ── Color helpers ───────────────────────────────────────────────────────────

function scoreColor(score: number): string {
  if (score >= 70) return "text-success";
  if (score >= 40) return "text-warning";
  return "text-error";
}

function scoreBorderColor(score: number): string {
  if (score >= 70) return "border-success/30";
  if (score >= 40) return "border-warning/30";
  return "border-error/30";
}

function scoreBgColor(score: number): string {
  if (score >= 70) return "bg-success/5";
  if (score >= 40) return "bg-warning/5";
  return "bg-error/5";
}

// ── Concept colors for radar ────────────────────────────────────────────────

const CONCEPT_COLORS = [
  "#00E676", "#00C8FF", "#F59E0B", "#EF4444", "#8B5CF6",
  "#06B6D4", "#22C55E", "#EC4899", "#F97316", "#6366F1",
];

// ── Component ───────────────────────────────────────────────────────────────

interface HealthPanelProps {
  domainSlug: string;
  domainId: string;
}

export function HealthPanel({ domainSlug, domainId }: HealthPanelProps) {
  const { data, loading } = useHealthData(domainSlug, domainId);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 gap-2 text-foreground-dim">
        <IconLoader size={14} className="animate-spin" />
        <span className="text-label-sm font-mono">Loading health data...</span>
      </div>
    );
  }

  if (!data) return null;

  const { overallScore, conceptScores, driftAlerts, summaries, goals } = data;
  const hasData = conceptScores.length > 0;

  return (
    <div className="space-y-4 p-4">
      {/* ── Health Score + Radar ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Overall Score */}
        <div className={cn("border p-6 flex flex-col items-center justify-center", scoreBorderColor(overallScore), scoreBgColor(overallScore))}>
          <span className="text-os-title-sm text-foreground-dim mb-2">DOMAIN HEALTH</span>
          <span className={cn("text-[48px] font-mono font-bold leading-none", scoreColor(overallScore))}>
            {hasData ? overallScore : "—"}
          </span>
          <span className="text-label-sm text-foreground-dim mt-1">/ 100</span>
          {!hasData && (
            <span className="text-body-sm text-foreground-muted mt-3">No metric data yet. Run monitoring to generate scores.</span>
          )}
        </div>

        {/* Concept Radar */}
        <div className="border border-border bg-surface p-4">
          <span className="text-os-title-sm text-foreground-dim">CONCEPT SCORES</span>
          {conceptScores.length >= 3 ? (
            <RadarChart
              dimensions={conceptScores.map((c, i) => ({
                label: c.concept_id.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase()),
                value: c.score,
                color: CONCEPT_COLORS[i % CONCEPT_COLORS.length],
              }))}
              size={260}
            />
          ) : (
            <div className="flex items-center justify-center h-48 text-body-sm text-foreground-muted">
              {conceptScores.length === 0
                ? "No concept scores available"
                : "Need at least 3 concepts for radar"}
            </div>
          )}
        </div>
      </div>

      {/* ── Goal Progress ────────────────────────────────────────────── */}
      {goals.length > 0 && (
        <div className="border border-border bg-surface p-4">
          <span className="text-os-title-sm text-foreground-dim">GOAL PROGRESS</span>
          <div className="mt-3 space-y-3">
            {goals.map((g, i) => {
              const goal = g as Record<string, unknown>;
              const target = (goal.target_value as number) ?? 100;
              const current = (goal.current_value as number) ?? 0;
              const pct = target > 0 ? Math.round((current / target) * 100) : 0;
              const unit = (goal.unit as string) ?? "";
              const deadline = goal.deadline as string | null;

              return (
                <div key={i} className="border border-border p-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-body-sm text-foreground">{(goal.goal_name as string) ?? (goal.title as string)}</span>
                    <div className="flex items-center gap-2">
                      {deadline && <span className="text-label-sm text-foreground-dim">{deadline}</span>}
                      <span className={cn("text-data-sm font-mono", scoreColor(pct))}>{pct}%</span>
                    </div>
                  </div>
                  <Progress value={pct} className="h-1.5" />
                  <div className="flex justify-between mt-1">
                    <span className="text-label-sm text-foreground-dim">
                      {current}{unit === "percent" ? "%" : ` ${unit}`}
                    </span>
                    <span className="text-label-sm text-foreground-dim">
                      target: {target}{unit === "percent" ? "%" : ` ${unit}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Drift Alerts ─────────────────────────────────────────────── */}
      {driftAlerts.length > 0 && (
        <div className="border border-warning/30 bg-warning/5 p-4">
          <div className="flex items-center gap-2 mb-3">
            <IconAlertTriangle size={14} className="text-warning" />
            <span className="text-os-title-sm text-warning">DRIFT ALERTS</span>
          </div>
          <div className="space-y-2">
            {driftAlerts.map((alert, i) => (
              <div key={i} className="flex items-center justify-between border border-border p-2 bg-surface">
                <span className="text-body-sm text-foreground">
                  {alert.concept_id.replace(/-/g, " ")}
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-data-sm text-foreground-muted">{alert.previous}</span>
                  <IconTrendingDown size={12} className="text-error" />
                  <span className="text-data-sm text-error">{alert.current}</span>
                  <span className="text-label-sm text-error">({alert.delta > 0 ? "+" : ""}{alert.delta})</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Compliance Grid ──────────────────────────────────────────── */}
      {conceptScores.length > 0 && (
        <div className="border border-border bg-surface p-4">
          <div className="flex items-center gap-2 mb-3">
            <IconShield size={14} className="text-foreground-dim" />
            <span className="text-os-title-sm text-foreground-dim">COMPLIANCE STATUS</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-px border border-border bg-border">
            {conceptScores.map((c, i) => (
              <div key={i} className={cn("p-2 bg-surface flex items-center gap-2")}>
                {c.score >= 70 ? (
                  <IconCheckCircle size={12} className="text-success shrink-0" />
                ) : c.score >= 40 ? (
                  <IconMinus size={12} className="text-warning shrink-0" />
                ) : (
                  <IconAlertTriangle size={12} className="text-error shrink-0" />
                )}
                <span className="text-label-sm text-foreground-muted truncate">
                  {c.concept_id.replace(/-/g, " ")}
                </span>
                <span className={cn("text-data-sm ml-auto", scoreColor(c.score))}>{c.score}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Monitoring Summaries ──────────────────────────────────────── */}
      {summaries.length > 0 && (
        <div className="border border-border bg-surface p-4">
          <span className="text-os-title-sm text-foreground-dim">RECENT MONITORING SUMMARIES</span>
          <div className="mt-3 space-y-2">
            {summaries.map((s, i) => (
              <div key={i} className="flex items-center justify-between border border-border p-2">
                <div className="flex items-center gap-3">
                  <span className="text-data-sm font-mono text-foreground-muted">{s.period}</span>
                  <span className="text-body-sm text-foreground">{s.title}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={cn("text-data-sm font-mono", scoreColor(s.overall_score))}>{s.overall_score}</span>
                  {Array.isArray(s.alerts) && s.alerts.length > 0 && (
                    <span className="text-[8px] font-mono px-1.5 py-px border border-warning/40 text-warning">
                      {s.alerts.length} alert{s.alerts.length !== 1 ? "s" : ""}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Empty State ──────────────────────────────────────────────── */}
      {!hasData && goals.length === 0 && summaries.length === 0 && (
        <div className="border border-border bg-surface p-8 flex flex-col items-center justify-center">
          <IconTrendingUp size={24} className="text-foreground-dim mb-3" />
          <p className="text-[13px] text-foreground-muted mb-1">No health data yet</p>
          <p className="text-[11px] text-foreground-dim max-w-xs text-center leading-relaxed">
            Health scores are generated automatically as you approve concepts and run tasks. Start by completing your brief and generating content in Studio.
          </p>
        </div>
      )}
    </div>
  );
}
