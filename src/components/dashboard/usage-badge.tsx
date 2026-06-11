"use client";

import { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { IconActivity } from "@/components/icons";

interface QuotaData {
  plan: string;
  label: string;
  has_own_key: boolean;
  period: string;
  used: number;
  limit: number;
  remaining: number;
  pct: number;
  request_count: number;
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}k`;
  return String(n);
}

export function UsageBadge() {
  const [data, setData] = useState<QuotaData | null>(null);
  const [expanded, setExpanded] = useState(false);

  const fetch_ = useCallback(async () => {
    try {
      const res = await fetch("/api/usage/quota");
      if (res.ok) setData(await res.json());
    } catch { /* silent */ }
  }, []);

  useEffect(() => { fetch_(); }, [fetch_]);

  // Re-fetch every 60s
  useEffect(() => {
    const id = setInterval(fetch_, 60_000);
    return () => clearInterval(id);
  }, [fetch_]);

  // Show skeleton while loading, then real data
  if (!data) {
    return (
      <div className="flex items-center gap-1.5 h-7 px-2 border border-border text-[10px] font-mono text-foreground-dim">
        <IconActivity size={11} strokeWidth={1.5} />
        <span>—</span>
        <div className="w-8 h-1 bg-surface-raised" />
      </div>
    );
  }

  const isWarning = data.pct >= 75;
  const isDanger = data.pct >= 90;
  const barColor = isDanger
    ? "bg-error"
    : isWarning
      ? "bg-warning"
      : "bg-primary";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setExpanded(v => !v)}
        className={cn(
          "flex items-center gap-1.5 h-7 px-2 border text-[10px] font-mono transition-colors",
          isDanger
            ? "border-error/40 text-error hover:bg-error/10"
            : isWarning
              ? "border-warning/40 text-warning hover:bg-warning/10"
              : "border-border text-foreground-dim hover:text-foreground hover:border-foreground-muted",
        )}
        title={`${formatTokens(data.used)} / ${formatTokens(data.limit)} tokens used`}
      >
        <IconActivity size={11} strokeWidth={1.5} />
        <span>{data.pct}%</span>
        {/* Mini bar */}
        <div className="w-8 h-1 bg-surface-raised overflow-hidden">
          <div className={cn("h-full transition-all", barColor)} style={{ width: `${Math.min(data.pct, 100)}%` }} />
        </div>
      </button>

      {expanded && (
        <div className="absolute right-0 top-full mt-1 w-56 border border-border bg-surface z-50 p-3 space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between">
            <span className="text-os-title-sm text-foreground-muted">TOKEN USAGE</span>
            <span className={cn(
              "text-[9px] font-mono px-1.5 py-0.5 border",
              data.plan === "free" ? "border-border text-foreground-dim" : "border-primary/40 text-primary",
            )}>
              {data.label.toUpperCase()}
            </span>
          </div>

          {/* Progress bar */}
          <div>
            <div className="flex items-baseline justify-between mb-1">
              <span className="text-data-md text-foreground">{formatTokens(data.used)}</span>
              <span className="text-label-sm text-foreground-dim">/ {formatTokens(data.limit)}</span>
            </div>
            <div className="w-full h-1.5 bg-surface-raised">
              <div
                className={cn("h-full transition-all", barColor)}
                style={{ width: `${Math.min(data.pct, 100)}%` }}
              />
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-2 text-label-sm">
            <div>
              <div className="text-foreground-dim">Remaining</div>
              <div className="text-data-sm text-foreground">{formatTokens(data.remaining)}</div>
            </div>
            <div>
              <div className="text-foreground-dim">Requests</div>
              <div className="text-data-sm text-foreground">{data.request_count}</div>
            </div>
          </div>

          {/* Period */}
          <div className="text-label-sm text-foreground-dim border-t border-border-subtle pt-2">
            Period: {data.period} · Resets monthly
          </div>

          {/* Warning */}
          {isDanger && (
            <div className="text-[10px] font-mono text-error border border-error/20 bg-error/5 px-2 py-1.5">
              Token limit nearly reached. {data.has_own_key ? "Resets next month." : "Add your API key for 100x limit."}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
