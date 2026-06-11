"use client";

import { cn } from "@/lib/utils";

interface Milestone {
  date: string;
  label: string;
}

interface TimelineBarProps {
  title: string;
  startDate: string;
  endDate: string;
  milestones: Milestone[];
  className?: string;
}

export function TimelineBar({ title, startDate, endDate, milestones, className }: TimelineBarProps) {
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();
  const now = Date.now();
  const total = end - start;

  if (total <= 0) return null;

  const progress = Math.max(0, Math.min(100, ((now - start) / total) * 100));
  const isPast = now > end;
  const isFuture = now < start;

  return (
    <div className={cn("border border-border bg-surface p-3", className)}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-body-sm text-foreground">{title}</span>
        <span className="text-label-sm text-foreground-dim">
          {startDate} — {endDate}
        </span>
      </div>

      {/* Bar */}
      <div className="relative h-5 border border-border bg-background">
        {/* Progress fill */}
        {!isFuture && (
          <div
            className={cn(
              "absolute inset-y-0 left-0",
              isPast ? "bg-primary/10" : "bg-primary/15",
            )}
            style={{ width: `${progress}%` }}
          />
        )}

        {/* Now marker */}
        {!isPast && !isFuture && (
          <div
            className="absolute top-0 bottom-0 w-px bg-primary"
            style={{ left: `${progress}%` }}
          />
        )}

        {/* Milestones */}
        {milestones.map((m, i) => {
          const mTime = new Date(m.date).getTime();
          const pos = ((mTime - start) / total) * 100;
          if (pos < 0 || pos > 100) return null;

          return (
            <div
              key={i}
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1"
              style={{ left: `${pos}%` }}
              title={`${m.label} (${m.date})`}
            >
              <div className={cn(
                "w-2 h-2 rotate-45 border",
                mTime < now
                  ? "bg-primary border-primary"
                  : "bg-surface border-foreground-dim",
              )} />
            </div>
          );
        })}
      </div>

      {/* Milestone labels */}
      {milestones.length > 0 && (
        <div className="flex flex-wrap gap-3 mt-1.5">
          {milestones.map((m, i) => (
            <span key={i} className="text-label-sm text-foreground-dim">
              {m.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
