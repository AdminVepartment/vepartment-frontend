"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { IconLoader, IconTrendingUp, IconTrendingDown, IconMinus, IconAlertTriangle } from "@/components/icons";
import type { ConceptNode } from "@/lib/builder/keyword-graph";

// ── MONITOR Phase Renderer ───────────────────────────────────────────────────
// Read-only dashboard. Scores, trends, alerts. Auto-populated by agents.

interface MonitorRendererProps {
  concept: ConceptNode;
  domainSlug: string;
}

interface ConceptMetric {
  score: number;
  confidence: number;
  period: string;
  source: string;
}

function scoreColor(score: number): string {
  if (score >= 70) return "text-success";
  if (score >= 40) return "text-warning";
  return "text-error";
}

function scoreBg(score: number): string {
  if (score >= 70) return "border-success/20 bg-success/[0.02]";
  if (score >= 40) return "border-warning/20 bg-warning/[0.02]";
  return "border-error/20 bg-error/[0.02]";
}

export function MonitorRenderer({ concept, domainSlug }: MonitorRendererProps) {
  const [metric, setMetric] = useState<ConceptMetric | null>(null);
  const [trend, setTrend] = useState<Array<{ period: string; avg_score: number }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/metrics?domain=${domainSlug}&concept=${concept.id}`);
        if (res.ok) {
          const data = await res.json();
          const latest = data.latest?.[concept.id];
          if (latest) setMetric(latest);
          const trendData = data.trends?.[concept.id];
          if (Array.isArray(trendData)) setTrend(trendData.slice(0, 8));
        }
      } catch { /* */ }
      setLoading(false);
    }
    load();
  }, [domainSlug, concept.id]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-8 justify-center text-foreground-dim">
        <IconLoader size={14} className="animate-spin" />
        <span className="text-label-sm font-mono">Loading metrics...</span>
      </div>
    );
  }

  if (!metric) {
    return (
      <div className="space-y-4">
        <div className="border border-dashed border-border p-8 text-center">
          <IconTrendingUp size={20} className="text-foreground-dim mx-auto mb-2" />
          <p className="text-body-sm text-foreground-muted">No metrics available for {concept.label}.</p>
          <p className="text-label-sm text-foreground-dim mt-1">Metrics are auto-generated when monitoring agents run. Use Chat to trigger a health check.</p>
        </div>

        {/* Keywords being monitored */}
        <div className="border border-border bg-surface p-4">
          <p className="text-os-title-sm text-foreground-dim mb-2">KEYWORDS MONITORED</p>
          <div className="flex flex-wrap gap-1">
            {concept.keywords.map(kw => (
              <span key={kw} className="text-[9px] font-mono px-2 py-0.5 border border-border text-foreground-dim">{kw}</span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Trend direction
  let direction: "up" | "down" | "flat" = "flat";
  if (trend.length >= 2) {
    const delta = trend[0].avg_score - trend[1].avg_score;
    if (delta > 3) direction = "up";
    else if (delta < -3) direction = "down";
  }

  return (
    <div className="space-y-4">

      {/* Score card */}
      <div className={cn("border p-4 sm:p-6 flex items-center gap-3 sm:gap-6", scoreBg(metric.score))}>
        <div className="text-center">
          <span className={cn("text-[36px] font-mono font-bold leading-none", scoreColor(metric.score))}>
            {metric.score}
          </span>
          <span className="text-label-sm text-foreground-dim block mt-1">/100</span>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            {direction === "up" && <IconTrendingUp size={14} className="text-success" />}
            {direction === "down" && <IconTrendingDown size={14} className="text-error" />}
            {direction === "flat" && <IconMinus size={14} className="text-foreground-dim" />}
            <span className="text-body-sm text-foreground">
              {direction === "up" ? "Improving" : direction === "down" ? "Declining" : "Stable"}
            </span>
          </div>
          <p className="text-label-sm text-foreground-dim mt-1">
            Period: {metric.period} · Source: {metric.source} · Confidence: {Math.round(metric.confidence * 100)}%
          </p>
        </div>
      </div>

      {/* Drift alert */}
      {direction === "down" && trend.length >= 2 && (
        <div className="border border-warning/30 bg-warning/5 p-3 flex items-center gap-2">
          <IconAlertTriangle size={12} className="text-warning" />
          <p className="text-body-sm text-foreground-muted">
            Score dropped from {trend[1].avg_score} to {trend[0].avg_score} since last period.
          </p>
        </div>
      )}

      {/* Trend */}
      {trend.length > 1 && (
        <div className="border border-border bg-surface p-4">
          <p className="text-os-title-sm text-foreground-dim mb-3">TREND</p>
          <div className="flex items-end gap-1 h-20">
            {trend.slice().reverse().map((t, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className={cn("w-full", scoreColor(t.avg_score).replace("text-", "bg-"))}
                  style={{ height: `${Math.max(4, t.avg_score * 0.7)}%` }}
                />
                <span className="text-[7px] font-mono text-foreground-dim">{t.period.replace(/^\d{4}-/, "")}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Keywords monitored */}
      <div className="border border-border bg-surface p-4">
        <p className="text-os-title-sm text-foreground-dim mb-2">KEYWORDS MONITORED</p>
        <div className="flex flex-wrap gap-1">
          {concept.keywords.map(kw => (
            <span key={kw} className="text-[9px] font-mono px-2 py-0.5 border border-border text-foreground-dim">{kw}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
